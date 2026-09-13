import { Router, Request, Response } from 'express';
import { db, saveDb, getNextActivityId } from '../db';
import { getAuthenticatedUser } from '../auth';
import { Activity, ActivityCategory, CityCategory, FeedSortOrderEnum, ScopeFilterEnum, TimeSlotEnum } from '../../src/types';
import { createActivitySchema, toActivityCategory } from '../../src/schemas/validation';
import { isHomeActivity } from '../../src/utils/activity';
import { getTimeSlotSortOrder } from '../../src/utils/timeSlot';
import {
  getUserTonightDate,
  isActivityExpired,
  getTimeUntilLocalCutoff,
} from '../../src/utils/tonightCycle';

export const activityRouter = Router();

// Helper: get all activities the user is participating in tonight (created or +1'd)
export function getUserTodayActivities(userId: number | string, userDate?: string): Activity[] {
  const activeTonightDate = userDate || getUserTonightDate();
  const uidStr = String(userId);
  return db.activities.filter(
    (a) =>
      a.date === activeTonightDate &&
      (String(a.userId) === uidStr || (db.plusOnes[String(a.id)] || []).map(String).includes(uidStr))
  );
}

// Get Activities with scope (city | region | worldwide | home) & category & sort filters
activityRouter.get('/', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  const currentUserId = user ? user.id : undefined;
  const currentUserIdStr = currentUserId ? String(currentUserId) : undefined;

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
    filtered = filtered.filter((act) => !isActivityExpired(act.createdAt, referenceDate));
  }

  // Scope filter: 'home' is strictly separated from city and worldwide
  if (scope === 'home') {
    filtered = filtered.filter((act) => isHomeActivity(act));
  } else {
    // City, Region, Worldwide: Strict separation - do NOT show private at-home activities
    filtered = filtered.filter((act) => !isHomeActivity(act));

    if (scope === 'city' && city) {
      const targetCity = city.trim().toLowerCase();
      filtered = filtered.filter((act) => act.city.toLowerCase() === targetCity);
    } else if (scope === 'region' && region) {
      const targetRegion = region.trim().toLowerCase();
      filtered = filtered.filter(
        (act) => act.region.toLowerCase() === targetRegion || (city && act.city.toLowerCase() === city.toLowerCase())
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
        act.city.toLowerCase().includes(q)
    );
  }

  // Sort
  if (sort === FeedSortOrderEnum.TIME_SLOT || sort === 'time_slot') {
    filtered.sort((a, b) => {
      const orderA = getTimeSlotSortOrder(a.timeSlot);
      const orderB = getTimeSlotSortOrder(b.timeSlot);
      if (orderA !== orderB) return orderA - orderB;
      return b.plusOnesCount - a.plusOnesCount;
    });
  } else if (sort === 'trending') {
    filtered.sort((a, b) => b.plusOnesCount - a.plusOnesCount);
  } else {
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Anonymize & enrich response:
  // Never expose author's private email or user ID.
  const responseData = filtered.map((act) => {
    const userPlusOnes = (db.plusOnes[String(act.id)] || []).map(String);
    const hasPlusOned = currentUserIdStr ? userPlusOnes.includes(currentUserIdStr) : false;
    const isAuthor = currentUserIdStr ? String(act.userId) === currentUserIdStr : false;

    // Dynamic author resolution
    const authorUser = db.users.find((u) => String(u.id) === String(act.userId));
    const wasAliasUsed = act.usedAlias !== false;
    let authorDisplay = act.anonymousAuthor?.alias || 'Anonymous Owl';
    if (!wasAliasUsed && authorUser) {
      authorDisplay = authorUser.displayName || authorUser.email.split('@')[0];
    }

    return {
      id: act.id,
      title: act.title,
      description: act.description || '',
      category: act.category,
      venueOrPlace: act.venueOrPlace || '',
      venueAddress: act.venueAddress || '',
      lat: act.lat,
      lng: act.lng,
      city: act.city,
      region: act.region,
      country: act.country,
      timeSlot: act.timeSlot,
      vibe: act.vibe,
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
      isExpired: isActivityExpired(act.createdAt, referenceDate),
    };
  });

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
    const isAuthor = String(act.userId) === String(user.id);
    const authorUser = db.users.find((u) => String(u.id) === String(act.userId));
    const wasAliasUsed = act.usedAlias !== false;
    let authorDisplay = act.anonymousAuthor?.alias || 'Anonymous Owl';
    if (!wasAliasUsed && authorUser) {
      authorDisplay = authorUser.displayName || authorUser.email.split('@')[0];
    }

    return {
      ...act,
      hasPlusOned: true,
      isAuthor,
      usedAlias: wasAliasUsed,
      anonymousAuthor: {
        alias: authorDisplay,
        avatarColor: (authorUser && authorUser.avatarColor) || act.anonymousAuthor?.avatarColor || 'bg-violet-500',
        badgeIcon: act.anonymousAuthor?.badgeIcon || 'Sparkles',
      },
      isExpired: isActivityExpired(act.createdAt, referenceDate),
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
  const targetCity = (city || 'New York').trim().toLowerCase();

  // Check if an activity for this idea already exists in the same city for today
  const existingActivity = db.activities.find(
    (a) => a.date === today && a.city.toLowerCase() === targetCity && a.title.trim().toLowerCase() === normalizedTitle
  );

  if (existingActivity) {
    const actIdStr = String(existingActivity.id);
    const userPlusOnes = (db.plusOnes[actIdStr] || []).map(String);
    const isAlreadyDoing = userPlusOnes.includes(String(user.id)) || String(existingActivity.userId) === String(user.id);

    if (isAlreadyDoing) {
      return res.status(200).json({
        activity: {
          ...existingActivity,
          hasPlusOned: true,
          isAuthor: String(existingActivity.userId) === String(user.id),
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

    return res.status(200).json({
      activity: {
        ...existingActivity,
        hasPlusOned: true,
        isAuthor: String(existingActivity.userId) === String(user.id),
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

  const isHome = isHomeActivity({
    category: validatedCategory,
    venueOrPlace,
    venueAddress,
    city,
    scope: req.body.scope,
  });

  const useAliasForPost = useAlias !== undefined ? Boolean(useAlias) : (user.useAlias !== false);
  const authorDisplayName = user.displayName || user.email.split('@')[0];
  const postAlias = user.anonymousAlias || 'Anonymous Night Owl';
  const newId = getNextActivityId();

  const newActivity: Activity = {
    id: newId,
    userId: user.id,
    title: cleanTitle,
    description: description?.trim() || '',
    category: validatedCategory,
    venueOrPlace: venueOrPlace?.trim() || '',
    venueAddress: isHome ? undefined : (venueAddress?.trim() || ''),
    lat: isHome ? undefined : (typeof lat === 'number' ? lat : undefined),
    lng: isHome ? undefined : (typeof lng === 'number' ? lng : undefined),
    city: isHome ? 'Home' : (city?.trim() || 'New York'),
    region: isHome ? 'Home' : (region?.trim() || 'New York'),
    country: isHome ? 'Worldwide' : (country?.trim() || 'United States'),
    scope: isHome ? ScopeFilterEnum.HOME : (req.body.scope || ScopeFilterEnum.CITY),
    timeSlot: timeSlot && timeSlot.trim() !== TimeSlotEnum.ANYTIME && timeSlot.trim() !== '' ? timeSlot.trim() : undefined,
    vibe: vibe || 'chill',
    plusOnesCount: 1,
    usedAlias: useAliasForPost,
    anonymousAuthor: {
      alias: useAliasForPost ? postAlias : authorDisplayName,
      avatarColor: user.avatarColor || 'bg-violet-500',
      badgeIcon: category === 'movies' ? 'Film' : category === 'dining' ? 'Utensils' : 'Sparkles',
    },
    createdAt: new Date(),
    date: today,
  };

  db.activities.unshift(newActivity);
  db.plusOnes[String(newId)] = [user.id];
  saveDb();

  res.status(201).json({
    activity: {
      ...newActivity,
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
  const activity = db.activities.find((a) => String(a.id) === String(id));
  if (!activity) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const actIdStr = String(activity.id);
  if (!db.plusOnes[actIdStr]) {
    db.plusOnes[actIdStr] = [];
  }

  // Ensure author is recognized in planners list
  if (activity.userId && !db.plusOnes[actIdStr].map(String).includes(String(activity.userId))) {
    db.plusOnes[actIdStr].unshift(activity.userId);
  }

  const userTonightDate = (req.body.userDate as string) || (req.query.userDate as string) || getUserTonightDate();
  const referenceDate = new Date(`${userTonightDate}T12:00:00`);

  if (isActivityExpired(activity.createdAt, referenceDate)) {
    return res.status(400).json({
      error: 'This activity has ended and can no longer be joined.',
      code: 'ACTIVITY_EXPIRED',
    });
  }

  const userIndex = db.plusOnes[actIdStr].map(String).indexOf(String(user.id));
  const userActivities = getUserTodayActivities(user.id, userTonightDate);
  let hasPlusOned = false;

  if (userIndex >= 0) {
    // Leave plan / remove +1
    const currentPlanners = db.plusOnes[actIdStr].filter((uid) => String(uid) !== String(user.id));

    if (currentPlanners.length > 0) {
      db.plusOnes[actIdStr] = currentPlanners;
      activity.plusOnesCount = currentPlanners.length;

      if (String(activity.userId) === String(user.id)) {
        const nextAuthorId = currentPlanners[0];
        activity.userId = nextAuthorId;
        const nextAuthorUser = db.users.find((u) => String(u.id) === String(nextAuthorId));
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
      const actIdx = db.activities.findIndex((a) => String(a.id) === String(id));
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
  const index = db.activities.findIndex((a) => String(a.id) === String(id));
  if (index < 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const activity = db.activities[index];
  const actIdStr = String(activity.id);

  // Planners list
  const currentPlanners = new Set<string>((db.plusOnes[actIdStr] || []).map(String));
  if (activity.userId) {
    currentPlanners.add(String(activity.userId));
  }

  if (!currentPlanners.has(String(user.id))) {
    return res.status(403).json({ error: 'You are not participating in this activity.' });
  }

  currentPlanners.delete(String(user.id));
  const remainingPlanners = Array.from(currentPlanners);

  if (remainingPlanners.length > 0) {
    db.plusOnes[actIdStr] = remainingPlanners;
    activity.plusOnesCount = remainingPlanners.length;

    if (String(activity.userId) === String(user.id)) {
      const nextAuthorId = remainingPlanners[0];
      activity.userId = nextAuthorId;
      const nextAuthorUser = db.users.find((u) => String(u.id) === String(nextAuthorId));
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
      success: true,
      freedSlot: true,
      keptForOthers: true,
      remainingCount: remainingPlanners.length,
      message: 'Plan removed from your tonight itinerary. It remains active for the others who planned it.',
    });
  } else {
    db.activities.splice(index, 1);
    delete db.plusOnes[actIdStr];
    saveDb();
    return res.json({
      success: true,
      deletedId: id,
      freedSlot: true,
      keptForOthers: false,
      message: 'Plan deleted from tonight feed.',
    });
  }
});
