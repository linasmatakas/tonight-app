import { Router } from 'express';
import { getStore } from '../db';
import { StoredActivity } from '../types';
import {
  ALL_FILTER,
  ActivityApiErrorCode,
  CityCategory,
  FeedSortOrder,
  ScopeFilter,
  PlanScope,
  TimeSlot,
  ActivityVibe,
  AvatarColor,
  LocationKind,
  type User,
} from '#shared/types';
import { toActivityCategory } from '#shared/schemas/common';
import { activitiesContracts } from '#shared/schemas/activities';
import { decodeActivityCursor } from '../utils/activityCursor';
import { getUserTonightDate, isActivityExpired, getTimeUntilLocalCutoff } from '#shared/utils/tonightCycle';
import { parseMapBoundsParam } from '#shared/utils/geo';
import { stringToDate } from '#shared/utils/date';
import { bindContractRoute } from '../middleware/contractMiddleware';
import { queryActivitiesMap } from '../services/activitySpatialService';
import { isVenueWithinCityRadius } from '../utils/cityToken';

export const activityRouter = Router();

// Helper: format activity for client responses without leaking private userId and preserving optional properties
function formatActivityResponse(
  act: StoredActivity,
  plusOneUserIds: readonly number[],
  authorUser: User | undefined,
  currentUserId: number | undefined,
  referenceDate: Date,
) {
  const hasPlusOned = currentUserId !== undefined ? plusOneUserIds.includes(currentUserId) : false;
  const isAuthor = currentUserId !== undefined ? act.userId === currentUserId : false;

  const wasAliasUsed = act.usedAlias !== false;
  let authorDisplay = act.anonymousAuthor?.alias || 'Anonymous Owl';
  if (!wasAliasUsed && authorUser) {
    authorDisplay = authorUser.displayName || authorUser.email.split('@')[0];
  }

  const isExpired = isActivityExpired(stringToDate(act.date, true), referenceDate);

  return {
    id: act.id,
    title: act.title,
    category: act.category,
    ...(act.venueOrPlace !== undefined ? { venueOrPlace: act.venueOrPlace } : {}),
    ...(act.venueAddress !== undefined ? { venueAddress: act.venueAddress } : {}),
    ...(act.locationKind !== undefined ? { locationKind: act.locationKind } : {}),
    ...(act.lat !== undefined ? { lat: act.lat } : {}),
    ...(act.lng !== undefined ? { lng: act.lng } : {}),
    ...(act.city !== undefined ? { city: act.city } : {}),
    ...(act.region !== undefined ? { region: act.region } : {}),
    ...(act.country !== undefined ? { country: act.country } : {}),
    ...(act.scope !== undefined ? { scope: act.scope } : {}),
    ...(act.timeSlot !== undefined ? { timeSlot: act.timeSlot } : {}),
    ...(act.vibe !== undefined ? { vibe: act.vibe } : {}),
    plusOnesCount: act.plusOnesCount,
    hasPlusOned,
    isAuthor,
    usedAlias: wasAliasUsed,
    anonymousAuthor: {
      alias: authorDisplay,
      avatarColor: (authorUser && authorUser.avatarColor) || act.anonymousAuthor?.avatarColor || AvatarColor.VIOLET,
    },
    createdAt: act.createdAt,
    date: act.date,
    isExpired,
  };
}

// Get Activities with scope (city | region | worldwide | home) & category & sort filters
bindContractRoute(
  activityRouter,
  activitiesContracts.getActivities,
  async (_req, res, { query: queryParams, user }) => {
    const currentUserId = user?.id;

    const scope = queryParams.scope || ScopeFilter.WORLDWIDE;
    const city = queryParams.city || '';
    const category = queryParams.category || ALL_FILTER;
    const sort = queryParams.sort || FeedSortOrder.TRENDING;
    const q = queryParams.q?.toLowerCase() ?? '';
    const includePast = queryParams.includePast === true || queryParams.includePast === 'true';
    const unpinnedOnly = queryParams.unpinned === true || queryParams.unpinned === 'true';
    const userTonightDate = queryParams.userDate || queryParams.userTonightDate || getUserTonightDate();
    const referenceDate = stringToDate(userTonightDate, true);

    let decodedCursor;
    if (queryParams.cursor !== undefined) {
      const decoded = decodeActivityCursor(queryParams.cursor, sort);
      if (!decoded.ok) {
        res.status(400).json({ error: decoded.error });
        return;
      }
      decodedCursor = decoded.data;
    }

    const parsedBounds = unpinnedOnly ? parseMapBoundsParam(queryParams.bounds) : undefined;
    const {
      activities: pageItems,
      totalCount,
      hasMore,
      nextCursor,
      plusOnes,
      usersById,
    } = await getStore().activities.queryFeed({
      scope,
      city,
      category,
      timeWindow: queryParams.timeWindow,
      normalizedQuery: q,
      includePast,
      unpinnedOnly,
      bounds: parsedBounds,
      sort,
      cursor: decodedCursor,
      limit: queryParams.limit,
      userTonightDate,
      currentUserId,
    });

    // Anonymize & enrich response:
    // Never expose author's private email or user ID.
    const responseData = pageItems.map((act) =>
      formatActivityResponse(
        act,
        plusOnes[String(act.id)] ?? [],
        usersById.get(act.userId),
        currentUserId,
        referenceDate,
      ),
    );

    const cutoffInfo = getTimeUntilLocalCutoff();

    res.json({
      activities: responseData,
      totalCount,
      hasMore,
      ...(nextCursor !== undefined ? { nextCursor } : {}),
      activeTonightDate: userTonightDate,
      cutoffHoursRemaining: cutoffInfo.hours,
    });
  },
);

// Get spatial hex grid or capped pins for the active map viewport
bindContractRoute(
  activityRouter,
  activitiesContracts.getActivitiesMap,
  async (_req, res, { query: queryParams, user }) => {
    const scope = queryParams.scope || ScopeFilter.WORLDWIDE;
    const includePast = queryParams.includePast === true || queryParams.includePast === 'true';
    const userDate = queryParams.userDate || queryParams.userTonightDate || getUserTonightDate();
    const bounds = {
      north: queryParams.north,
      south: queryParams.south,
      east: queryParams.east,
      west: queryParams.west,
    };

    const { activities, plusOnes } = await getStore().activities.queryMapCandidates({
      bounds,
      zoom: queryParams.zoom,
      scope,
      city: queryParams.city,
      category: queryParams.category,
      timeWindow: queryParams.timeWindow,
      normalizedQuery: queryParams.q?.toLowerCase() ?? '',
      includePast,
      userDate,
      currentUserId: user?.id,
    });

    const result = queryActivitiesMap(
      {
        activities,
        plusOnes,
      },
      {
        bounds,
        zoom: queryParams.zoom,
        scope,
        city: queryParams.city,
        category: queryParams.category,
        timeWindow: queryParams.timeWindow,
        q: queryParams.q,
        includePast,
        userDate,
        currentUserId: user?.id,
      },
    );

    res.json(result);
  },
);

// Get user's personal 3 activities for tonight
bindContractRoute(
  activityRouter,
  activitiesContracts.getMyTonightActivities,
  async (_req, res, { query: queryParams, user }) => {
    const userTonightDate = queryParams.userDate || queryParams.userTonightDate || getUserTonightDate();
    const referenceDate = stringToDate(userTonightDate, true);
    const slotEntries = await getStore().activities.getUserTonightSlots(user.id, userTonightDate);
    const activities = slotEntries.map(({ slot, activity, plusOneUserIds, authorUser }) => ({
      ...formatActivityResponse(activity, plusOneUserIds, authorUser, user.id, referenceDate),
      hasPlusOned: true,
      slot,
    }));

    res.json({
      activities,
      count: activities.length,
      remaining: Math.max(0, 3 - activities.length),
      maxDaily: 3,
    });
  },
);

// Move or swap a locked-in activity between tonight slots
bindContractRoute(
  activityRouter,
  activitiesContracts.moveTonightSlot,
  async (_req, res, { body: parsedBody, user }) => {
    const userTonightDate = parsedBody.userDate || getUserTonightDate();
    const referenceDate = stringToDate(userTonightDate, true);
    const { fromSlot, toSlot } = parsedBody;
    const slotEntries = await getStore().activities.moveTonightSlot(user.id, userTonightDate, fromSlot, toSlot);

    res.json({
      activities: slotEntries.map(({ slot, activity, plusOneUserIds, authorUser }) => ({
        ...formatActivityResponse(activity, plusOneUserIds, authorUser, user.id, referenceDate),
        hasPlusOned: true,
        slot,
      })),
    });
  },
);

// Get a single activity by ID for direct link views
bindContractRoute(activityRouter, activitiesContracts.getActivityById, async (_req, res, { params, user }) => {
  const activityId = Number(params.id);
  if (!Number.isInteger(activityId) || activityId <= 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const detail = await getStore().activities.getDetail(activityId);
  if (!detail) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const referenceDate = stringToDate(getUserTonightDate(), true);
  res.json({
    activity: formatActivityResponse(
      detail.activity,
      detail.plusOneUserIds,
      detail.authorUser,
      user?.id,
      referenceDate,
    ),
  });
});

interface NormalizedActivityPayload {
  title: string;
  category: string;
  scope?: PlanScope;
  venueOrPlace?: string;
  venueAddress?: string;
  locationKind?: LocationKind;
  lat?: number;
  lng?: number;
  timeSlot?: TimeSlot;
  vibe?: ActivityVibe;
  useAlias?: boolean;
}

function normalizeActivityFields(parsedBody: NormalizedActivityPayload, user: User) {
  const {
    title,
    category,
    scope: activityScope = PlanScope.CITY,
    venueOrPlace,
    venueAddress,
    locationKind,
    lat,
    lng,
    timeSlot,
    vibe,
    useAlias,
  } = parsedBody;

  const validatedCategory = toActivityCategory(category, CityCategory.EAT);
  const isHome = activityScope === PlanScope.HOME;

  if (!isHome && lat !== undefined && lng !== undefined && !isVenueWithinCityRadius(user.location, { lat, lng })) {
    return {
      ok: false as const,
      error: `Selected venue is too far from ${user.location.city}. Switch your city first or pick a local spot.`,
    };
  }

  let normalizedLocationKind: LocationKind | undefined;
  if (!isHome) {
    if (lat !== undefined && lng !== undefined) {
      normalizedLocationKind =
        locationKind === LocationKind.CUSTOM_PIN || !venueOrPlace ? LocationKind.CUSTOM_PIN : LocationKind.VENUE;
    } else if (venueOrPlace) {
      normalizedLocationKind = LocationKind.TEXT_ONLY;
    }
  }

  const useAliasForPost = useAlias !== undefined ? Boolean(useAlias) : user.useAlias !== false;
  const authorDisplayName = user.displayName || user.email.split('@')[0];
  const postAlias = user.anonymousAlias || 'Anonymous Night Owl';

  return {
    ok: true as const,
    fields: {
      title,
      category: validatedCategory,
      venueOrPlace,
      venueAddress: isHome ? undefined : venueAddress,
      locationKind: normalizedLocationKind,
      lat: isHome ? undefined : lat,
      lng: isHome ? undefined : lng,
      city: isHome ? undefined : user.location.city,
      region: isHome ? undefined : user.location.region,
      country: isHome ? undefined : user.location.country || undefined,
      scope: activityScope,
      timeSlot: timeSlot && timeSlot !== TimeSlot.ANYTIME ? timeSlot : undefined,
      vibe: vibe as ActivityVibe | undefined,
      usedAlias: useAliasForPost,
      anonymousAuthor: {
        alias: useAliasForPost ? postAlias : authorDisplayName,
        avatarColor: user.avatarColor || AvatarColor.VIOLET,
      },
    },
  };
}

// Create an activity (ENFORCES 3 ACTIVITIES PER DAY PER USER & LINKS TRENDING IDEAS)
bindContractRoute(activityRouter, activitiesContracts.addActivity, async (_req, res, { body: parsedBody, user }) => {
  const userTonightDate = parsedBody.date || getUserTonightDate();
  const today = userTonightDate;
  const referenceDate = stringToDate(userTonightDate, true);

  const normalized = normalizeActivityFields(parsedBody, user);
  if (!normalized.ok) {
    return res.status(400).json({ error: normalized.error });
  }

  const outcome = await getStore().activities.addOrJoin({
    user,
    userTonightDate,
    preferredSlot: parsedBody.slot,
    input: {
      ...normalized.fields,
      userId: user.id,
      createdAt: new Date(),
      date: today,
    },
  });

  if (outcome.kind === 'limit_reached') {
    return res.status(400).json({
      error:
        'Daily limit reached: You can only lock in up to 3 activities for tonight! Remove one of your current plans to make room.',
      code: ActivityApiErrorCode.LIMIT_REACHED,
      maxDaily: 3,
    });
  }

  const formatted = formatActivityResponse(
    outcome.activity,
    outcome.plusOneUserIds,
    outcome.authorUser,
    user.id,
    referenceDate,
  );

  if (outcome.kind === 'already_joined') {
    return res.status(200).json({
      activity: {
        ...formatted,
        hasPlusOned: true,
        slot: outcome.slot,
      },
      message: 'This activity is already locked in your tonight itinerary!',
      currentCount: outcome.currentCount,
      remaining: Math.max(0, 3 - outcome.currentCount),
    });
  }

  if (outcome.kind === 'joined') {
    return res.status(200).json({
      activity: {
        ...formatted,
        hasPlusOned: true,
        slot: outcome.slot,
      },
      message: 'Joined plan! +1 added to your tonight itinerary.',
      currentCount: outcome.currentCount,
      remaining: Math.max(0, 3 - outcome.currentCount),
    });
  }

  res.status(201).json({
    activity: {
      ...formatted,
      hasPlusOned: true,
      isAuthor: true,
      slot: outcome.slot,
    },
    currentCount: outcome.currentCount,
    remaining: Math.max(0, 3 - outcome.currentCount),
  });
});

// Edit a solo-authored tonight plan (locked once another user joins)
bindContractRoute(
  activityRouter,
  activitiesContracts.updateActivity,
  async (_req, res, { params: { id }, body: parsedBody, user }) => {
    const activityId = parseInt(id, 10);
    if (!Number.isInteger(activityId) || activityId <= 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    const normalized = normalizeActivityFields(parsedBody, user);
    if (!normalized.ok) {
      return res.status(400).json({ error: normalized.error });
    }

    const serverReferenceDate = stringToDate(getUserTonightDate(), true);
    const clientReferenceDate = parsedBody.userDate ? stringToDate(parsedBody.userDate) : undefined;
    const maxClientDateDriftMs = 2 * 24 * 60 * 60 * 1000;
    const isClientDateWithinDrift =
      clientReferenceDate !== undefined &&
      Math.abs(clientReferenceDate.getTime() - serverReferenceDate.getTime()) <= maxClientDateDriftMs;
    const referenceDate = isClientDateWithinDrift ? clientReferenceDate : serverReferenceDate;
    const outcome = await getStore().activities.updateActivity({
      activityId,
      user,
      input: normalized.fields,
      referenceDate,
    });

    if (outcome.kind === 'not_found') {
      return res.status(404).json({ error: 'Activity not found' });
    }
    if (outcome.kind === 'expired') {
      return res.status(400).json({
        error: 'Past plans can no longer be edited.',
        code: ActivityApiErrorCode.ACTIVITY_EXPIRED,
      });
    }
    if (outcome.kind === 'forbidden') {
      return res.status(403).json({ error: 'Only the plan creator can edit this plan.' });
    }
    if (outcome.kind === 'scope_locked') {
      return res.status(400).json({ error: 'Plan scope (At Home vs City) cannot be changed while editing.' });
    }
    if (outcome.kind === 'wrong_city') {
      return res.status(400).json({ error: `Switch back to ${outcome.planCity} to edit this plan.` });
    }
    if (outcome.kind === 'locked') {
      return res.status(409).json({
        error: 'Someone else already joined this plan, so its details are now locked.',
        code: ActivityApiErrorCode.EDIT_LOCKED,
      });
    }

    const formatted = formatActivityResponse(
      outcome.activity,
      outcome.plusOneUserIds,
      outcome.authorUser,
      user.id,
      referenceDate,
    );

    return res.json({
      activity: {
        ...formatted,
        hasPlusOned: true,
        isAuthor: true,
        ...(outcome.slot !== undefined ? { slot: outcome.slot } : {}),
      },
    });
  },
);

// +1 an Idea
bindContractRoute(
  activityRouter,
  activitiesContracts.togglePlusOne,
  async (_req, res, { params: { id }, body: parsedBody, user }) => {
    const activityId = parseInt(id, 10);
    if (!Number.isInteger(activityId) || activityId <= 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    const userTonightDate = parsedBody.userDate || getUserTonightDate();
    const referenceDate = stringToDate(userTonightDate, true);

    const outcome = await getStore().activities.togglePlusOne({
      activityId,
      user,
      userTonightDate,
      referenceDate,
      action: parsedBody.action,
    });

    if (outcome.kind === 'not_found') {
      return res.status(404).json({ error: 'Activity not found' });
    }
    if (outcome.kind === 'expired') {
      return res.status(400).json({
        error: 'This activity has ended and can no longer be joined.',
        code: ActivityApiErrorCode.ACTIVITY_EXPIRED,
      });
    }
    if (outcome.kind === 'limit_reached') {
      return res.status(400).json({
        error: 'All 3 slots for tonight are locked in! Free up a slot in your itinerary if you want to do this too.',
        code: ActivityApiErrorCode.LIMIT_REACHED,
        maxDaily: 3,
      });
    }

    res.json({
      id: outcome.id,
      plusOnesCount: outcome.plusOnesCount,
      hasPlusOned: outcome.hasPlusOned,
      ...(outcome.alreadyJoined ? { alreadyJoined: true } : {}),
      inMyTonight: outcome.hasPlusOned,
      ...(outcome.slot !== undefined ? { slot: outcome.slot } : {}),
      currentCount: outcome.currentCount,
      remaining: Math.max(0, 3 - outcome.currentCount),
    });
  },
);

// Delete or Free Slot
bindContractRoute(activityRouter, activitiesContracts.deleteActivity, async (_req, res, { params: { id }, user }) => {
  const activityId = parseInt(id, 10);
  if (!Number.isInteger(activityId) || activityId <= 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const referenceDate = stringToDate(getUserTonightDate(), true);
  const outcome = await getStore().activities.deleteOrLeave({
    activityId,
    user,
    referenceDate,
  });

  if (outcome.kind === 'not_found') {
    return res.status(404).json({ error: 'Activity not found' });
  }
  if (outcome.kind === 'expired') {
    return res.status(400).json({
      error: 'Past plans can no longer be deleted.',
      code: ActivityApiErrorCode.ACTIVITY_EXPIRED,
    });
  }
  if (outcome.kind === 'forbidden') {
    return res.status(403).json({ error: 'You are not participating in this activity.' });
  }
  if (outcome.kind === 'freed') {
    return res.json({
      freedSlot: true,
      keptForOthers: true,
      remainingCount: outcome.remainingCount,
    });
  }

  return res.json({
    deletedId: outcome.deletedId,
    freedSlot: true,
    keptForOthers: false,
  });
});
