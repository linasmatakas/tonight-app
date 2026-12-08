import { Router } from 'express';
import { getStore } from '../db';
import { StoredActivity } from '../types';
import {
  ALL_FILTER,
  CityCategory,
  HomeCategory,
  FeedSortOrder,
  ScopeFilter,
  PlanScope,
  TimeSlot,
  ActivityVibe,
  AvatarColor,
  type User,
} from '#shared/types';
import { toActivityCategory } from '#shared/schemas/common';
import { activitiesContracts } from '#shared/schemas/activities';
import {
  compareActivitiesBySort,
  decodeActivityCursor,
  encodeActivityCursor,
  isActivityAfterCursor,
} from '../utils/activityCursor';
import { matchesCommonActivityFilters } from '../utils/activityFilters';
import { getUserTonightDate, isActivityExpired, getTimeUntilLocalCutoff } from '#shared/utils/tonightCycle';
import { hasValidCoordinates, parseMapBoundsParam } from '#shared/utils/geo';
import { stringToDate } from '#shared/utils/date';
import { bindContractRoute } from '../middleware/contractMiddleware';
import {
  buildCityCoordsLookup,
  isUnpinnedActivityInBounds,
  queryActivitiesMap,
} from '../services/activitySpatialService';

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
      badgeIcon: act.anonymousAuthor?.badgeIcon || 'Sparkles',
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
    const q = (queryParams.q || '').trim().toLowerCase();
    const includePast = queryParams.includePast === true || queryParams.includePast === 'true';
    const unpinnedOnly = queryParams.unpinned === true || queryParams.unpinned === 'true';
    const userTonightDate = queryParams.userDate || queryParams.userTonightDate || getUserTonightDate();
    const referenceDate = stringToDate(userTonightDate, true);

    const { activities, plusOnes, usersById } = await getStore().activities.listBundle();
    let filtered = [...activities];

    // 6:00 AM Cutoff Filter:
    // Nightlife activities belong to the evening cycle until 6:00 AM the following morning in user's time.
    // Unless includePast is explicitly requested, filter out expired activities.
    if (!includePast) {
      filtered = filtered.filter((act) => !isActivityExpired(stringToDate(act.date, true), referenceDate));
    }

    // Scope filter: 'home' is strictly separated from city and worldwide
    if (scope === ScopeFilter.HOME) {
      filtered = filtered.filter((act) => act.scope === PlanScope.HOME);
    } else {
      // City, Region, Worldwide: Strict separation - do NOT show private at-home activities
      filtered = filtered.filter((act) => act.scope === PlanScope.CITY);

      if (scope === ScopeFilter.CITY && city) {
        const targetCity = city.trim().toLowerCase();
        filtered = filtered.filter((act) => act.city?.toLowerCase() === targetCity);
      }
    }

    // Category, time window, and free text search filters
    filtered = filtered.filter((act) =>
      matchesCommonActivityFilters(act, { category, normalizedQuery: q, timeWindow: queryParams.timeWindow }),
    );

    // Unpinned-only filter (plans without real coordinates, optionally scoped to active map viewport bounds)
    if (unpinnedOnly) {
      const parsedBounds = parseMapBoundsParam(queryParams.bounds);
      const cityCoordsLookup = parsedBounds ? buildCityCoordsLookup(activities) : undefined;
      filtered = filtered.filter((act) => {
        if (hasValidCoordinates(act)) {
          return false;
        }
        if (parsedBounds && cityCoordsLookup) {
          return isUnpinnedActivityInBounds(act, parsedBounds, cityCoordsLookup, scope);
        }
        return true;
      });
    }

    // Deterministic total sort (strict `id` tiebreaker for gap-free keyset pagination)
    filtered.sort((a, b) => compareActivitiesBySort(a, b, sort));

    const totalCount = filtered.length;

    // Apply keyset cursor when paginating
    let remaining = filtered;
    if (queryParams.cursor !== undefined) {
      const decoded = decodeActivityCursor(queryParams.cursor, sort);
      if (!decoded.ok) {
        res.status(400).json({ error: decoded.error });
        return;
      }
      remaining = filtered.filter((act) => isActivityAfterCursor(act, decoded.data));
    }

    let pageItems = remaining;
    let hasMore = false;
    let nextCursor: string | undefined;

    if (queryParams.limit !== undefined) {
      hasMore = remaining.length > queryParams.limit;
      pageItems = remaining.slice(0, queryParams.limit);
      const lastItem = pageItems[pageItems.length - 1];
      if (hasMore && lastItem) {
        nextCursor = encodeActivityCursor(lastItem, sort);
      }
    }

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

    const { activities, plusOnes } = await getStore().activities.listBundle();

    const result = queryActivitiesMap(
      {
        activities,
        plusOnes,
      },
      {
        bounds: {
          north: queryParams.north,
          south: queryParams.south,
          east: queryParams.east,
          west: queryParams.west,
        },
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

// Create an activity (ENFORCES 3 ACTIVITIES PER DAY PER USER & LINKS TRENDING IDEAS)
bindContractRoute(activityRouter, activitiesContracts.addActivity, async (_req, res, { body: parsedBody, user }) => {
  const userTonightDate = parsedBody.date || getUserTonightDate();
  const today = userTonightDate;
  const referenceDate = stringToDate(userTonightDate, true);
  const {
    title,
    category,
    scope: activityScope = PlanScope.CITY,
    venueOrPlace,
    venueAddress,
    lat,
    lng,
    city,
    region,
    country,
    timeSlot,
    vibe,
    useAlias,
  } = parsedBody;

  const cleanTitle = title.trim();
  const validatedCategory = toActivityCategory(category, CityCategory.DINING);
  const isHome = activityScope === PlanScope.HOME;
  const useAliasForPost = useAlias !== undefined ? Boolean(useAlias) : user.useAlias !== false;
  const authorDisplayName = user.displayName || user.email.split('@')[0];
  const postAlias = user.anonymousAlias || 'Anonymous Night Owl';

  const outcome = await getStore().activities.addOrJoin({
    user,
    userTonightDate,
    preferredSlot: parsedBody.slot,
    input: {
      userId: user.id,
      title: cleanTitle,
      category: validatedCategory,
      venueOrPlace: venueOrPlace?.trim() || undefined,
      venueAddress: isHome ? undefined : venueAddress?.trim() || undefined,
      lat: isHome ? undefined : typeof lat === 'number' ? lat : undefined,
      lng: isHome ? undefined : typeof lng === 'number' ? lng : undefined,
      city: isHome ? undefined : city?.trim() || undefined,
      region: isHome ? undefined : region?.trim() || undefined,
      country: isHome ? undefined : country?.trim() || undefined,
      scope: activityScope,
      timeSlot:
        timeSlot && timeSlot.trim() !== TimeSlot.ANYTIME && timeSlot.trim() !== ''
          ? (timeSlot.trim() as TimeSlot)
          : undefined,
      vibe: vibe as ActivityVibe | undefined,
      usedAlias: useAliasForPost,
      anonymousAuthor: {
        alias: useAliasForPost ? postAlias : authorDisplayName,
        avatarColor: user.avatarColor || AvatarColor.VIOLET,
        badgeIcon:
          category === HomeCategory.MOVIES ? 'Film' : category === CityCategory.DINING ? 'Utensils' : 'Sparkles',
      },
      createdAt: new Date(),
      date: today,
    },
  });

  if (outcome.kind === 'limit_reached') {
    return res.status(400).json({
      error:
        'Daily limit reached: You can only lock in up to 3 activities for tonight! Remove one of your current plans to make room.',
      code: 'LIMIT_REACHED',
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
    });

    if (outcome.kind === 'not_found') {
      return res.status(404).json({ error: 'Activity not found' });
    }
    if (outcome.kind === 'expired') {
      return res.status(400).json({
        error: 'This activity has ended and can no longer be joined.',
        code: 'ACTIVITY_EXPIRED',
      });
    }
    if (outcome.kind === 'limit_reached') {
      return res.status(400).json({
        error: 'All 3 slots for tonight are locked in! Free up a slot in your itinerary if you want to do this too.',
        code: 'LIMIT_REACHED',
        maxDaily: 3,
      });
    }

    res.json({
      id: outcome.id,
      plusOnesCount: outcome.plusOnesCount,
      hasPlusOned: outcome.hasPlusOned,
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
      code: 'ACTIVITY_EXPIRED',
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
