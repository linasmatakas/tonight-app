import { Router, Request, Response } from 'express';
import { db, saveDb, getNextActivityId } from '../db';
import { getAuthenticatedUser } from '../auth';
import { StoredActivity } from '../types';
import {
  CityCategory,
  HomeCategory,
  FeedSortOrder,
  ScopeFilter,
  PlanScope,
  TimeSlot,
  ActivityVibe,
} from '../../src/types';
import { createActivitySchema, toActivityCategory } from '../../src/schemas/validation';
import { getTimeSlotSortOrder } from '../../src/utils/timeSlot';
import {
  getUserTonightDate,
  isActivityExpired,
  getTimeUntilLocalCutoff,
} from '../../src/utils/tonightCycle';

export const activityRouter = Router();

// Helper: format activity for client responses without leaking private userId and preserving optional properties
function formatActivityResponse(
  act: StoredActivity,
  currentUserId: number | undefined,
  userTonightDate: string,
  referenceDate: Date
) {
  const userPlusOnes = db.plusOnes[String(act.id)] || [];
  const hasPlusOned = currentUserId !== undefined ? userPlusOnes.includes(currentUserId) : false;
  const isAuthor = currentUserId !== undefined ? act.userId === currentUserId : false;

  const authorUser = db.users.find((u) => u.id === act.userId);
  const wasAliasUsed = act.usedAlias !== false;
  let authorDisplay = act.anonymousAuthor?.alias || 'Anonymous Owl';
  if (!wasAliasUsed && authorUser) {
    authorDisplay = authorUser.displayName || authorUser.email.split('@')[0];
  }

  return {
    id: act.id,
    title: act.title,
    ...(act.description !== undefined ? { description: act.description } : {}),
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
      avatarColor: (authorUser && authorUser.avatarColor) || act.anonymousAuthor?.avatarColor || 'bg-violet-500',
      badgeIcon: act.anonymousAuthor?.badgeIcon || 'Sparkles',
    },
    createdAt: act.createdAt,
    date: act.date,
    isExpired: act.date ? act.date < userTonightDate : isActivityExpired(act.createdAt, referenceDate),
  };
}

// Helper: get all activities the user is participating in tonight (created or +1'd)
export function getUserTodayActivities(userId: number, userDate?: string): StoredActivity[] {
  const activeTonightDate = userDate || getUserTonightDate();
  return db.activities.filter(
    (a) =>
      (a.date ? a.date === activeTonightDate : getUserTonightDate(new Date(a.createdAt)) === activeTonightDate) &&
      (a.userId === userId || (db.plusOnes[String(a.id)] || []).includes(userId))
  );
}

// Get Activities with scope (city | region | worldwide | home) & category & sort filters
activityRouter.get('/', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  const currentUserId = user ? user.id : undefined;

  const scope = (req.query.scope as string) || 'worldwide';
  const city = (req.query.city as string) || '';
  const region = (req.query.region as string) || '';
  const category = (req.query.category as string) || 'all';
  const sort = (req.query.sort as string) || 'trending';
  const q = ((req.query.q as string) || '').trim().toLowerCase();
  const includePast = req.query.includePast === 'true';
  const userTonightDate = (req.query.userDate as string) || (req.query.userTonightDate as string) || getUserTonightDate();
  const referenceDate = new Date(`${userTonightDate}T12:00:00`);

  let filtered = [...db.activities];

  // 6:00 AM Cutoff Filter:
  // Nightlife activities belong to the evening cycle until 6:00 AM the following morning in user's time.
  // Unless includePast is explicitly requested, filter out expired activities.
  if (!includePast) {
    filtered = filtered.filter((act) =>
      act.date ? act.date === userTonightDate : !isActivityExpired(act.createdAt, referenceDate)
    );
  }

  // Scope filter: 'home' is strictly separated from city and worldwide
  if (scope === ScopeFilter.HOME) {
    filtered = filtered.filter((act) => act.scope === PlanScope.HOME);
  } else {
    // City, Region, Worldwide: Strict separation - do NOT show private at-home activities
    filtered = filtered.filter((act) => act.scope === PlanScope.CITY);

    if (scope === 'city' && city) {
      const targetCity = city.trim().toLowerCase();
      filtered = filtered.filter((act) => act.city?.toLowerCase() === targetCity);
    } else if (scope === 'region' && region) {
      const targetRegion = region.trim().toLowerCase();
      filtered = filtered.filter(
        (act) => (act.region?.toLowerCase() === targetRegion) || (city && act.city?.toLowerCase() === city.toLowerCase())
      );
    }
  }

  // Category filter
  if (category && category !== 'all') {
    if (category === 'relax' || category === 'cozy') {
      filtered = filtered.filter((act) => act.category === 'relax' || act.category === 'cozy');
    } else {
      filtered = filtered.filter((act) => act.category === category);
    }
  }

  // Free text search query
  if (q) {
    filtered = filtered.filter(
      (act) =>
        act.title.toLowerCase().includes(q) ||
        (act.description && act.description.toLowerCase().includes(q)) ||
        (act.venueOrPlace && act.venueOrPlace.toLowerCase().includes(q)) ||
        (act.city && act.city.toLowerCase().includes(q))
    );
  }

  // Sort
  if (sort === FeedSortOrder.TIME_SLOT || sort === 'time_slot') {
    filtered.sort((a, b) => {
      const orderA = getTimeSlotSortOrder(a.timeSlot);
      const orderB = getTimeSlotSortOrder(b.timeSlot);
      if (orderA !== orderB) {return orderA - orderB;}
      return b.plusOnesCount - a.plusOnesCount;
    });
  } else if (sort === 'trending') {
    filtered.sort((a, b) => b.plusOnesCount - a.plusOnesCount);
  } else {
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Anonymize & enrich response:
  // Never expose author's private email or user ID.
  const responseData = filtered.map((act) =>
    formatActivityResponse(act, currentUserId, userTonightDate, referenceDate)
  );

  const cutoffInfo = getTimeUntilLocalCutoff();

  res.json({
    activities: responseData,
    activeTonightDate: userTonightDate,
    cutoffHoursRemaining: cutoffInfo.hours,
  });
});

// Get user's personal 3 activities for tonight
activityRouter.get('/my-tonight', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const userTonightDate = (req.query.userDate as string) || (req.query.userTonightDate as string) || getUserTonightDate();
  const referenceDate = new Date(`${userTonightDate}T12:00:00`);
  const myActivities = getUserTodayActivities(user.id, userTonightDate).map((act) => {
    const formatted = formatActivityResponse(act, user.id, userTonightDate, referenceDate);
    return {
      ...formatted,
      hasPlusOned: true,
    };
  });

  res.json({
    activities: myActivities,
    count: myActivities.length,
    remaining: Math.max(0, 3 - myActivities.length),
    maxDaily: 3,
  });
});

// Create an activity (ENFORCES 3 ACTIVITIES PER DAY PER USER & LINKS TRENDING IDEAS)
activityRouter.post('/', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Please log in to add what you are doing tonight.' });
  }

  if (user.isGuest) {
    return res.status(403).json({
      error: 'Registration required: To prevent spamming and commercial advertising, only registered accounts can create tonight plans.',
      code: 'REGISTRATION_REQUIRED',
    });
  }

  if (user.isEmailVerified === false) {
    return res.status(403).json({
      error: 'Email verification required: Please verify your email address to post tonight plans.',
      code: 'EMAIL_VERIFICATION_REQUIRED',
    });
  }

  const userTonightDate = (req.body.date as string) || (req.query.userDate as string) || getUserTonightDate();
  const today = userTonightDate;
  const userActivities = getUserTodayActivities(user.id, userTonightDate);

  const validation = createActivitySchema.safeParse(req.body);
  if (!validation.success) {
    const firstError = validation.error.issues[0]?.message || 'Invalid input data';
    return res.status(400).json({ error: firstError, details: validation.error.issues });
  }

  const {
    title,
    description,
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
  } = validation.data;

  const cleanTitle = title.trim();
  const normalizedTitle = cleanTitle.toLowerCase();
  const targetCity = city?.trim().toLowerCase();

  // Check if an activity for this idea already exists in the same city for today
  const existingActivity = db.activities.find(
    (a) =>
      a.date === today &&
      (targetCity ? a.city?.toLowerCase() === targetCity : !a.city) &&
      a.title.trim().toLowerCase() === normalizedTitle
  );

  if (existingActivity) {
    const actIdStr = String(existingActivity.id);
    const userPlusOnes = db.plusOnes[actIdStr] || [];
    const isAlreadyDoing = userPlusOnes.includes(user.id) || existingActivity.userId === user.id;

    if (isAlreadyDoing) {
      const formattedExisting = formatActivityResponse(
        existingActivity,
        user.id,
        today,
        new Date(`${today}T12:00:00`)
      );
      return res.status(200).json({
        activity: {
          ...formattedExisting,
          hasPlusOned: true,
        },
        message: 'This activity is already locked in your tonight itinerary!',
        currentCount: userActivities.length,
        remaining: Math.max(0, 3 - userActivities.length),
      });
    }

    if (userActivities.length >= 3) {
      return res.status(400).json({
        error: 'Daily limit reached: You can only lock in up to 3 activities for tonight! Free up a slot to do this too.',
        code: 'LIMIT_REACHED',
        maxDaily: 3,
      });
    }

    if (!db.plusOnes[actIdStr]) {
      db.plusOnes[actIdStr] = [];
    }
    db.plusOnes[actIdStr].push(user.id);
    existingActivity.plusOnesCount += 1;
    saveDb();

    const formattedJoined = formatActivityResponse(
      existingActivity,
      user.id,
      today,
      new Date(`${today}T12:00:00`)
    );

    return res.status(200).json({
      activity: {
        ...formattedJoined,
        hasPlusOned: true,
      },
      message: 'Joined plan! +1 added to your tonight itinerary.',
      currentCount: userActivities.length + 1,
      remaining: Math.max(0, 3 - (userActivities.length + 1)),
    });
  }

  // Check daily 3 plans limit
  if (userActivities.length >= 3) {
    return res.status(400).json({
      error: 'Daily limit reached: You can only lock in up to 3 activities for tonight! Remove one of your current plans to make room.',
      code: 'LIMIT_REACHED',
      maxDaily: 3,
    });
  }

  const validatedCategory = toActivityCategory(category, CityCategory.DINING);
  const isHome = activityScope === PlanScope.HOME;

  const useAliasForPost = useAlias !== undefined ? Boolean(useAlias) : (user.useAlias !== false);
  const authorDisplayName = user.displayName || user.email.split('@')[0];
  const postAlias = user.anonymousAlias || 'Anonymous Night Owl';
  const newId = getNextActivityId();

  const newActivity: StoredActivity = {
    id: newId,
    userId: user.id,
    title: cleanTitle,
    description: description?.trim() || undefined,
    category: validatedCategory,
    venueOrPlace: venueOrPlace?.trim() || undefined,
    venueAddress: isHome ? undefined : (venueAddress?.trim() || undefined),
    lat: isHome ? undefined : (typeof lat === 'number' ? lat : undefined),
    lng: isHome ? undefined : (typeof lng === 'number' ? lng : undefined),
    city: isHome ? undefined : (city?.trim() || undefined),
    region: isHome ? undefined : (region?.trim() || undefined),
    country: isHome ? undefined : (country?.trim() || undefined),
    scope: activityScope,
    timeSlot: timeSlot && timeSlot.trim() !== TimeSlot.ANYTIME && timeSlot.trim() !== '' ? (timeSlot.trim() as TimeSlot) : undefined,
    vibe: vibe as ActivityVibe | undefined,
    plusOnesCount: 1,
    usedAlias: useAliasForPost,
    anonymousAuthor: {
      alias: useAliasForPost ? postAlias : authorDisplayName,
      avatarColor: user.avatarColor || 'bg-violet-500',
      badgeIcon: category === HomeCategory.MOVIES ? 'Film' : category === CityCategory.DINING ? 'Utensils' : 'Sparkles',
    },
    createdAt: new Date(),
    date: today,
  };

  db.activities.unshift(newActivity);
  db.plusOnes[String(newId)] = [user.id];
  saveDb();

  const formattedCreated = formatActivityResponse(
    newActivity,
    user.id,
    today,
    new Date(`${today}T12:00:00`)
  );

  res.status(201).json({
    activity: {
      ...formattedCreated,
      hasPlusOned: true,
      isAuthor: true,
    },
    currentCount: userActivities.length + 1,
    remaining: Math.max(0, 3 - (userActivities.length + 1)),
  });
});

// +1 an Idea
activityRouter.post('/:id/plus-one', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Please sign in or create an account to +1 ideas.' });
  }

  if (user.isGuest) {
    return res.status(403).json({
      error: 'Registration required: To prevent vote manipulation, spam, and commercial advertising, only registered accounts can +1 tonight plans.',
      code: 'REGISTRATION_REQUIRED',
    });
  }

  if (user.isEmailVerified === false) {
    return res.status(403).json({
      error: 'Email verification required: Please verify your email address to +1 activities.',
      code: 'EMAIL_VERIFICATION_REQUIRED',
    });
  }

  const { id } = req.params;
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

  const userTonightDate = (req.body.userDate as string) || (req.query.userDate as string) || getUserTonightDate();
  const referenceDate = new Date(`${userTonightDate}T12:00:00`);

  const isExpired = activity.date ? activity.date < userTonightDate : isActivityExpired(activity.createdAt, referenceDate);
  if (isExpired) {
    return res.status(400).json({
      error: 'This activity has ended and can no longer be joined.',
      code: 'ACTIVITY_EXPIRED',
    });
  }

  const userIndex = db.plusOnes[actIdStr].indexOf(user.id);
  const userActivities = getUserTodayActivities(user.id, userTonightDate);
  let hasPlusOned: boolean;

  if (userIndex >= 0) {
    // Leave plan / remove +1
    const currentPlanners = db.plusOnes[actIdStr].filter((uid) => uid !== user.id);

    if (currentPlanners.length > 0) {
      db.plusOnes[actIdStr] = currentPlanners;
      activity.plusOnesCount = currentPlanners.length;

      if (activity.userId === user.id) {
        const nextAuthorId = currentPlanners[0];
        activity.userId = nextAuthorId;
        const nextAuthorUser = db.users.find((u) => u.id === nextAuthorId);
        if (nextAuthorUser) {
          const useAlias = nextAuthorUser.useAlias !== false;
          activity.usedAlias = useAlias;
          const authorDisplay = useAlias
            ? (nextAuthorUser.anonymousAlias || 'Anonymous Night Owl')
            : (nextAuthorUser.displayName || nextAuthorUser.email.split('@')[0]);
          activity.anonymousAuthor = {
            alias: authorDisplay,
            avatarColor: nextAuthorUser.avatarColor || 'bg-violet-500',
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
    hasPlusOned = true;
  }

  saveDb();

  const updatedUserActivities = getUserTodayActivities(user.id, userTonightDate);

  res.json({
    id: activity.id,
    plusOnesCount: activity.plusOnesCount,
    hasPlusOned,
    inMyTonight: hasPlusOned,
    currentCount: updatedUserActivities.length,
    remaining: Math.max(0, 3 - updatedUserActivities.length),
  });
});

// Delete or Free Slot
activityRouter.delete('/:id', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user || user.isGuest) {
    return res.status(403).json({ error: 'Registration required: Only registered members can manage plans.' });
  }

  const { id } = req.params;
  const numericId = parseInt(id, 10);
  const index = db.activities.findIndex((a) => a.id === numericId || String(a.id) === String(id));
  if (index < 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const activity = db.activities[index];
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
          ? (nextAuthorUser.anonymousAlias || 'Anonymous Night Owl')
          : (nextAuthorUser.displayName || nextAuthorUser.email.split('@')[0]);
        activity.anonymousAuthor = {
          alias: authorDisplay,
          avatarColor: nextAuthorUser.avatarColor || 'bg-violet-500',
          badgeIcon: activity.anonymousAuthor?.badgeIcon || 'Sparkles',
        };
      }
    }

    saveDb();
    return res.json({
      freedSlot: true,
      keptForOthers: true,
      remainingCount: remainingPlanners.length,
    });
  } else {
    db.activities.splice(index, 1);
    delete db.plusOnes[actIdStr];
    saveDb();
    return res.json({
      deletedId: activity.id,
      freedSlot: true,
      keptForOthers: false,
    });
  }
});
