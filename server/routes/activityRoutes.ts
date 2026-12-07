import { Router } from 'express';
import { db, saveDb, getNextActivityId } from '../db';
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
function formatActivityResponse(act: StoredActivity, currentUserId: number | undefined, referenceDate: Date) {
  const userPlusOnes = db.plusOnes[String(act.id)] || [];
  const hasPlusOned = currentUserId !== undefined ? userPlusOnes.includes(currentUserId) : false;
  const isAuthor = currentUserId !== undefined ? act.userId === currentUserId : false;

  const authorUser = db.users.find((u) => u.id === act.userId);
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

// Helper: get all activities the user is participating in tonight (created or +1'd)
export function getUserTodayActivities(userId: number, userDate?: string): StoredActivity[] {
  const activeTonightDate = userDate || getUserTonightDate();
  return db.activities.filter(
    (a) => a.date === activeTonightDate && (a.userId === userId || (db.plusOnes[String(a.id)] || []).includes(userId)),
  );
}

// Get Activities with scope (city | region | worldwide | home) & category & sort filters
bindContractRoute(activityRouter, activitiesContracts.getActivities, (_req, res, { query: queryParams, user }) => {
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

  let filtered = [...db.activities];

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
    const cityCoordsLookup = parsedBounds ? buildCityCoordsLookup(db.activities) : undefined;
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
  const responseData = pageItems.map((act) => formatActivityResponse(act, currentUserId, referenceDate));

  const cutoffInfo = getTimeUntilLocalCutoff();

  res.json({
    activities: responseData,
    totalCount,
    hasMore,
    ...(nextCursor !== undefined ? { nextCursor } : {}),
    activeTonightDate: userTonightDate,
    cutoffHoursRemaining: cutoffInfo.hours,
  });
});

const TONIGHT_SLOTS = [1, 2, 3] as const;

const getSlotKey = (userId: number, userDate: string) => `${userId}:${userDate}`;

function assignUserSlot(
  userId: number,
  userDate: string,
  activityId: number,
  preferredSlot?: number,
): number | undefined {
  const key = getSlotKey(userId, userDate);
  const map = (db.userSlots[key] ??= {});
  const existing = TONIGHT_SLOTS.find((s) => map[String(s)] === activityId);
  if (existing !== undefined) {
    return existing;
  }
  const target =
    preferredSlot !== undefined && !map[String(preferredSlot)]
      ? preferredSlot
      : TONIGHT_SLOTS.find((s) => !map[String(s)]);
  if (target !== undefined) {
    map[String(target)] = activityId;
  }
  return target;
}

function clearUserSlot(userId: number, userDate: string, activityId: number): void {
  const key = getSlotKey(userId, userDate);
  const map = db.userSlots[key];
  if (!map) {
    return;
  }
  for (const s of Object.keys(map)) {
    if (map[s] === activityId) {
      delete map[s];
    }
  }
  if (Object.keys(map).length === 0) {
    delete db.userSlots[key];
  }
}

function clearActivitySlots(userDate: string, activityId: number): void {
  const suffix = `:${userDate}`;
  for (const key of Object.keys(db.userSlots)) {
    if (key.endsWith(suffix)) {
      const userId = Number(key.slice(0, key.indexOf(':')));
      clearUserSlot(userId, userDate, activityId);
    }
  }
}

function getFormattedTonightActivities(userId: number, userDate: string, referenceDate: Date) {
  const map = db.userSlots[getSlotKey(userId, userDate)] ?? {};
  return TONIGHT_SLOTS.flatMap((slot) => {
    const act = db.activities.find((a) => a.id === map[String(slot)] && a.date === userDate);
    if (!act) {
      return [];
    }
    return [{ ...formatActivityResponse(act, userId, referenceDate), hasPlusOned: true, slot }];
  });
}

// Get spatial hex grid or capped pins for the active map viewport
bindContractRoute(activityRouter, activitiesContracts.getActivitiesMap, (_req, res, { query: queryParams, user }) => {
  const scope = queryParams.scope || ScopeFilter.WORLDWIDE;
  const includePast = queryParams.includePast === true || queryParams.includePast === 'true';
  const userDate = queryParams.userDate || queryParams.userTonightDate || getUserTonightDate();

  const result = queryActivitiesMap(
    {
      activities: db.activities,
      plusOnes: db.plusOnes,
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
});

// Get user's personal 3 activities for tonight
bindContractRoute(
  activityRouter,
  activitiesContracts.getMyTonightActivities,
  (_req, res, { query: queryParams, user }) => {
    const userTonightDate = queryParams.userDate || queryParams.userTonightDate || getUserTonightDate();
    const referenceDate = stringToDate(userTonightDate, true);
    const activities = getFormattedTonightActivities(user.id, userTonightDate, referenceDate);

    res.json({
      activities,
      count: activities.length,
      remaining: Math.max(0, 3 - activities.length),
      maxDaily: 3,
    });
  },
);

// Move or swap a locked-in activity between tonight slots
bindContractRoute(activityRouter, activitiesContracts.moveTonightSlot, (_req, res, { body: parsedBody, user }) => {
  const userTonightDate = parsedBody.userDate || getUserTonightDate();
  const referenceDate = stringToDate(userTonightDate, true);
  const { fromSlot, toSlot } = parsedBody;
  const map = db.userSlots[getSlotKey(user.id, userTonightDate)];

  if (map && fromSlot !== toSlot && map[String(fromSlot)] !== undefined) {
    const fromId = map[String(fromSlot)];
    const toId = map[String(toSlot)];
    map[String(toSlot)] = fromId;
    if (toId !== undefined) {
      map[String(fromSlot)] = toId;
    } else {
      delete map[String(fromSlot)];
    }
    saveDb();
  }

  res.json({
    activities: getFormattedTonightActivities(user.id, userTonightDate, referenceDate),
  });
});

// Get a single activity by ID for direct link views
bindContractRoute(activityRouter, activitiesContracts.getActivityById, (_req, res, { params, user }) => {
  const activityId = Number(params.id);
  if (!Number.isInteger(activityId) || activityId <= 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const found = db.activities.find((a) => a.id === activityId);
  if (!found) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const referenceDate = stringToDate(getUserTonightDate(), true);
  res.json({
    activity: formatActivityResponse(found, user?.id, referenceDate),
  });
});

// Create an activity (ENFORCES 3 ACTIVITIES PER DAY PER USER & LINKS TRENDING IDEAS)
bindContractRoute(activityRouter, activitiesContracts.addActivity, (_req, res, { body: parsedBody, user }) => {
  const userTonightDate = parsedBody.date || getUserTonightDate();
  const today = userTonightDate;
  const referenceDate = stringToDate(userTonightDate, true);
  const userActivities = getUserTodayActivities(user.id, userTonightDate);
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
  const normalizedTitle = cleanTitle.toLowerCase();
  const targetCity = city?.trim().toLowerCase();

  // Check if an activity for this idea already exists in the same city for today
  const existingActivity = db.activities.find(
    (a) =>
      a.date === today &&
      (targetCity ? a.city?.toLowerCase() === targetCity : !a.city) &&
      a.title.trim().toLowerCase() === normalizedTitle,
  );

  if (existingActivity) {
    const actIdStr = String(existingActivity.id);
    const userPlusOnes = db.plusOnes[actIdStr] || [];
    const isAlreadyDoing = userPlusOnes.includes(user.id) || existingActivity.userId === user.id;

    if (isAlreadyDoing) {
      const slot = assignUserSlot(user.id, userTonightDate, existingActivity.id);
      const formattedExisting = formatActivityResponse(existingActivity, user.id, referenceDate);
      return res.status(200).json({
        activity: {
          ...formattedExisting,
          hasPlusOned: true,
          slot,
        },
        message: 'This activity is already locked in your tonight itinerary!',
        currentCount: userActivities.length,
        remaining: Math.max(0, 3 - userActivities.length),
      });
    }

    if (userActivities.length >= 3) {
      return res.status(400).json({
        error:
          'Daily limit reached: You can only lock in up to 3 activities for tonight! Free up a slot to do this too.',
        code: 'LIMIT_REACHED',
        maxDaily: 3,
      });
    }

    if (!db.plusOnes[actIdStr]) {
      db.plusOnes[actIdStr] = [];
    }
    if (existingActivity.userId && !db.plusOnes[actIdStr].includes(existingActivity.userId)) {
      db.plusOnes[actIdStr].unshift(existingActivity.userId);
    }
    if (!db.plusOnes[actIdStr].includes(user.id)) {
      db.plusOnes[actIdStr].push(user.id);
    }
    existingActivity.plusOnesCount = db.plusOnes[actIdStr].length;
    const slot = assignUserSlot(user.id, userTonightDate, existingActivity.id, parsedBody.slot);
    saveDb();

    const formattedJoined = formatActivityResponse(existingActivity, user.id, referenceDate);

    return res.status(200).json({
      activity: {
        ...formattedJoined,
        hasPlusOned: true,
        slot,
      },
      message: 'Joined plan! +1 added to your tonight itinerary.',
      currentCount: userActivities.length + 1,
      remaining: Math.max(0, 3 - (userActivities.length + 1)),
    });
  }

  // Check daily 3 plans limit
  if (userActivities.length >= 3) {
    return res.status(400).json({
      error:
        'Daily limit reached: You can only lock in up to 3 activities for tonight! Remove one of your current plans to make room.',
      code: 'LIMIT_REACHED',
      maxDaily: 3,
    });
  }

  const validatedCategory = toActivityCategory(category, CityCategory.DINING);
  const isHome = activityScope === PlanScope.HOME;

  const useAliasForPost = useAlias !== undefined ? Boolean(useAlias) : user.useAlias !== false;
  const authorDisplayName = user.displayName || user.email.split('@')[0];
  const postAlias = user.anonymousAlias || 'Anonymous Night Owl';
  const newId = getNextActivityId();

  const newActivity: StoredActivity = {
    id: newId,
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
    plusOnesCount: 1,
    usedAlias: useAliasForPost,
    anonymousAuthor: {
      alias: useAliasForPost ? postAlias : authorDisplayName,
      avatarColor: user.avatarColor || AvatarColor.VIOLET,
      badgeIcon: category === HomeCategory.MOVIES ? 'Film' : category === CityCategory.DINING ? 'Utensils' : 'Sparkles',
    },
    createdAt: new Date(),
    date: today,
  };

  db.activities.unshift(newActivity);
  db.plusOnes[String(newId)] = [user.id];
  const slot = assignUserSlot(user.id, userTonightDate, newId, parsedBody.slot);
  saveDb();

  const formattedCreated = formatActivityResponse(newActivity, user.id, referenceDate);

  res.status(201).json({
    activity: {
      ...formattedCreated,
      hasPlusOned: true,
      isAuthor: true,
      slot,
    },
    currentCount: userActivities.length + 1,
    remaining: Math.max(0, 3 - (userActivities.length + 1)),
  });
});

// +1 an Idea
bindContractRoute(
  activityRouter,
  activitiesContracts.togglePlusOne,
  (_req, res, { params: { id }, body: parsedBody, user }) => {
    const numericId = parseInt(id, 10);
    const activity = db.activities.find((a) => a.id === numericId || String(a.id) === String(id));
    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    const actIdStr = String(activity.id);
    if (!db.plusOnes[actIdStr]) {
      db.plusOnes[actIdStr] = [];
    }

    // Ensure author is recognized in planners list
    if (activity.userId && !db.plusOnes[actIdStr].includes(activity.userId)) {
      db.plusOnes[actIdStr].unshift(activity.userId);
    }

    const userTonightDate = parsedBody.userDate || getUserTonightDate();
    const referenceDate = stringToDate(userTonightDate, true);

    const isExpired = isActivityExpired(stringToDate(activity.date, true), referenceDate);
    if (isExpired) {
      return res.status(400).json({
        error: 'This activity has ended and can no longer be joined.',
        code: 'ACTIVITY_EXPIRED',
      });
    }

    const userIndex = db.plusOnes[actIdStr].indexOf(user.id);
    const userActivities = getUserTodayActivities(user.id, userTonightDate);
    let hasPlusOned: boolean;
    let assignedSlot: number | undefined;

    if (userIndex >= 0) {
      // Leave plan / remove +1
      const currentPlanners = db.plusOnes[actIdStr].filter((uid) => uid !== user.id);

      if (currentPlanners.length > 0) {
        db.plusOnes[actIdStr] = currentPlanners;
        activity.plusOnesCount = currentPlanners.length;
        clearUserSlot(user.id, activity.date, activity.id);

        if (activity.userId === user.id) {
          const nextAuthorId = currentPlanners[0];
          activity.userId = nextAuthorId;
          const nextAuthorUser = db.users.find((u) => u.id === nextAuthorId);
          if (nextAuthorUser) {
            const useAlias = nextAuthorUser.useAlias !== false;
            activity.usedAlias = useAlias;
            const authorDisplay = useAlias
              ? nextAuthorUser.anonymousAlias || 'Anonymous Night Owl'
              : nextAuthorUser.displayName || nextAuthorUser.email.split('@')[0];
            activity.anonymousAuthor = {
              alias: authorDisplay,
              avatarColor: nextAuthorUser.avatarColor || AvatarColor.VIOLET,
              badgeIcon: activity.anonymousAuthor?.badgeIcon || 'Sparkles',
            };
          }
        }
      } else {
        // Nobody else left: delete activity
        const actIdx = db.activities.findIndex((a) => a.id === activity.id);
        if (actIdx >= 0) {
          db.activities.splice(actIdx, 1);
        }
        delete db.plusOnes[actIdStr];
        clearActivitySlots(activity.date, activity.id);
      }
      hasPlusOned = false;
    } else {
      // Add +1
      if (userActivities.length >= 3) {
        return res.status(400).json({
          error: 'All 3 slots for tonight are locked in! Free up a slot in your itinerary if you want to do this too.',
          code: 'LIMIT_REACHED',
          maxDaily: 3,
        });
      }

      db.plusOnes[actIdStr].push(user.id);
      activity.plusOnesCount = db.plusOnes[actIdStr].length;
      assignedSlot = assignUserSlot(user.id, activity.date, activity.id);
      hasPlusOned = true;
    }

    saveDb();

    const updatedUserActivities = getUserTodayActivities(user.id, userTonightDate);

    res.json({
      id: activity.id,
      plusOnesCount: activity.plusOnesCount,
      hasPlusOned,
      inMyTonight: hasPlusOned,
      ...(assignedSlot !== undefined ? { slot: assignedSlot } : {}),
      currentCount: updatedUserActivities.length,
      remaining: Math.max(0, 3 - updatedUserActivities.length),
    });
  },
);

// Delete or Free Slot
bindContractRoute(activityRouter, activitiesContracts.deleteActivity, (_req, res, { params: { id }, user }) => {
  const numericId = parseInt(id, 10);
  const index = db.activities.findIndex((a) => a.id === numericId || String(a.id) === String(id));
  if (index < 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const activity = db.activities[index];
  const referenceDate = stringToDate(getUserTonightDate(), true);
  if (isActivityExpired(stringToDate(activity.date, true), referenceDate)) {
    return res.status(400).json({
      error: 'Past plans can no longer be deleted.',
      code: 'ACTIVITY_EXPIRED',
    });
  }

  const actIdStr = String(activity.id);

  // Planners list
  const currentPlanners = new Set<number>(db.plusOnes[actIdStr] || []);
  if (activity.userId) {
    currentPlanners.add(activity.userId);
  }

  if (!currentPlanners.has(user.id)) {
    return res.status(403).json({ error: 'You are not participating in this activity.' });
  }

  currentPlanners.delete(user.id);
  const remainingPlanners = Array.from(currentPlanners);

  if (remainingPlanners.length > 0) {
    db.plusOnes[actIdStr] = remainingPlanners;
    activity.plusOnesCount = remainingPlanners.length;

    if (activity.userId === user.id) {
      const nextAuthorId = remainingPlanners[0];
      activity.userId = nextAuthorId;
      const nextAuthorUser = db.users.find((u) => u.id === nextAuthorId);
      if (nextAuthorUser) {
        const useAlias = nextAuthorUser.useAlias !== false;
        activity.usedAlias = useAlias;
        const authorDisplay = useAlias
          ? nextAuthorUser.anonymousAlias || 'Anonymous Night Owl'
          : nextAuthorUser.displayName || nextAuthorUser.email.split('@')[0];
        activity.anonymousAuthor = {
          alias: authorDisplay,
          avatarColor: nextAuthorUser.avatarColor || AvatarColor.VIOLET,
          badgeIcon: activity.anonymousAuthor?.badgeIcon || 'Sparkles',
        };
      }
    }

    clearUserSlot(user.id, activity.date, activity.id);
    saveDb();
    return res.json({
      freedSlot: true,
      keptForOthers: true,
      remainingCount: remainingPlanners.length,
    });
  } else {
    db.activities.splice(index, 1);
    delete db.plusOnes[actIdStr];
    clearActivitySlots(activity.date, activity.id);
    saveDb();
    return res.json({
      deletedId: activity.id,
      freedSlot: true,
      keptForOthers: false,
    });
  }
});
