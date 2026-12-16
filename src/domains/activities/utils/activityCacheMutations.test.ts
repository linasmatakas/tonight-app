import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import {
  ActivityMapMode,
  ActivityVibe,
  AvatarColor,
  CityCategory,
  FeedSortOrder,
  FeedTimeWindow,
  HomeCategory,
  PlanScope,
  ScopeFilter,
  TimeSlot,
  type Activity,
  type GetActivitiesMapResponse,
  type GetMyTonightActivitiesResponse,
  type MapPinItem,
} from '#shared/types';
import {
  buildActivitiesFeedQueryKey,
  buildActivitiesMapQueryKey,
  buildActivityDetailQueryKey,
  buildMyTonightQueryKey,
  flattenFeedPages,
  matchesFeedQueryFilters,
  type ActivitiesFeedInfiniteData,
} from './activityQueryKeys';
import {
  buildTonightItineraryLookup,
  findAvailableTonightSlot,
  isActivityInTonightItinerary,
  swapItinerarySlots,
  upsertActivityInItinerary,
} from './itinerarySlots';
import {
  applyOptimisticPlusOneCache,
  clearViewerActivityFlags,
  commitServerPlusOneCache,
  prependActivityToMatchingFeeds,
  syncItineraryFlagsToFeedCache,
  syncUpdatedActivityToCaches,
} from './activityCacheMutations';

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 101,
    title: 'Late-night ramen',
    category: CityCategory.EAT,
    scope: PlanScope.CITY,
    city: 'Austin',
    region: 'Texas',
    country: 'United States',
    venueOrPlace: 'Ramen Tatsu-ya',
    lat: 30.2672,
    lng: -97.7431,
    timeSlot: TimeSlot.SLOT_8_00_PM,
    vibe: ActivityVibe.CHILL,
    plusOnesCount: 2,
    hasPlusOned: false,
    isAuthor: false,
    anonymousAuthor: {
      alias: 'Neon Owl',
      avatarColor: AvatarColor.VIOLET,
    },
    createdAt: new Date('2026-12-12T19:00:00.000Z'),
    date: '2026-12-12',
    ...overrides,
  };
}

function makePin(activity: Activity): MapPinItem {
  return {
    id: activity.id,
    title: activity.title,
    category: activity.category,
    lat: activity.lat ?? 30.2672,
    lng: activity.lng ?? -97.7431,
    venueOrPlace: activity.venueOrPlace,
    city: activity.city,
    scope: activity.scope,
    timeSlot: activity.timeSlot,
    vibe: activity.vibe,
    plusOnesCount: activity.plusOnesCount,
    hasPlusOned: activity.hasPlusOned,
    isAuthor: activity.isAuthor,
    anonymousAuthor: activity.anonymousAuthor,
    createdAt: activity.createdAt,
    date: activity.date,
  };
}

describe('activityQueryKeys & BUG-016 feed filter matching', () => {
  it('matches serialized category filters from buildActivitiesFeedQueryKey without throwing', () => {
    const eatPlan = makeActivity({ id: 201, category: CityCategory.EAT, city: 'Austin' });
    const drinkPlan = makeActivity({ id: 202, category: CityCategory.DRINK, city: 'Austin' });
    const homePlan = makeActivity({
      id: 203,
      category: HomeCategory.COOK,
      scope: PlanScope.HOME,
      city: undefined,
      lat: undefined,
      lng: undefined,
    });

    const [, , allCityKey] = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      timeWindow: FeedTimeWindow.ALL,
      sort: FeedSortOrder.TRENDING,
      userDate: '2026-12-12',
      includePast: false,
    });
    const [, , eatOnlyKey] = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [CityCategory.EAT],
      timeWindow: FeedTimeWindow.ALL,
      sort: FeedSortOrder.TRENDING,
      userDate: '2026-12-12',
      includePast: false,
    });
    const [, , worldwideKey] = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.WORLDWIDE,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      timeWindow: FeedTimeWindow.ALL,
      sort: FeedSortOrder.TRENDING,
      userDate: '2026-12-12',
      includePast: false,
    });

    expect(matchesFeedQueryFilters(eatPlan, allCityKey)).toBe(true);
    expect(matchesFeedQueryFilters(eatPlan, eatOnlyKey)).toBe(true);
    expect(matchesFeedQueryFilters(drinkPlan, eatOnlyKey)).toBe(false);
    expect(matchesFeedQueryFilters(homePlan, allCityKey)).toBe(false);
    expect(matchesFeedQueryFilters(homePlan, worldwideKey)).toBe(false);
    expect(matchesFeedQueryFilters(eatPlan, worldwideKey)).toBe(true);
  });

  it('prepends a newly created plan only into matching cached feeds', () => {
    const queryClient = new QueryClient();
    const existing = makeActivity({ id: 1, title: 'Existing drink', category: CityCategory.DRINK });
    const created = makeActivity({ id: 2, title: 'New ramen spot', category: CityCategory.EAT });

    const allKey = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      sort: FeedSortOrder.NEWEST,
      userDate: '2026-12-12',
      includePast: false,
    });
    const drinkKey = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [CityCategory.DRINK],
      sort: FeedSortOrder.NEWEST,
      userDate: '2026-12-12',
      includePast: false,
    });

    const initialData: ActivitiesFeedInfiniteData = {
      pages: [{ activities: [existing], totalCount: 1, hasMore: false }],
      pageParams: [undefined],
    };
    queryClient.setQueryData(allKey, initialData);
    queryClient.setQueryData(drinkKey, initialData);

    prependActivityToMatchingFeeds(queryClient, created);

    const updatedAll = queryClient.getQueryData<ActivitiesFeedInfiniteData>(allKey);
    const updatedDrink = queryClient.getQueryData<ActivitiesFeedInfiniteData>(drinkKey);

    expect(flattenFeedPages(updatedAll).map((a) => a.id)).toEqual([2, 1]);
    expect(updatedAll?.pages[0].totalCount).toBe(2);
    expect(flattenFeedPages(updatedDrink).map((a) => a.id)).toEqual([1]);
    expect(updatedDrink?.pages[0].totalCount).toBe(1);
  });
});

describe('activityCacheMutations', () => {
  it('applies optimistic +1 across feed, map, detail, and itinerary and rolls back cleanly', () => {
    const queryClient = new QueryClient();
    const target = makeActivity({ id: 10, plusOnesCount: 2, hasPlusOned: false });
    const untouched = makeActivity({ id: 11, plusOnesCount: 5, hasPlusOned: false });

    const feedKey = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      sort: FeedSortOrder.TRENDING,
      userDate: '2026-12-12',
      includePast: false,
    });
    const mapKey = buildActivitiesMapQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      userDate: '2026-12-12',
      includePast: false,
    });
    const detailKey = buildActivityDetailQueryKey(target.id);
    const itineraryKey = buildMyTonightQueryKey(7, '2026-12-12');

    const page2 = { activities: [untouched], totalCount: 2, hasMore: false };
    queryClient.setQueryData<ActivitiesFeedInfiniteData>(feedKey, {
      pages: [{ activities: [target], totalCount: 2, hasMore: true }, page2],
      pageParams: [undefined, 'cursor-1'],
    });
    const initialMap: GetActivitiesMapResponse = {
      mode: ActivityMapMode.PINS,
      totalCount: 2,
      totalInBounds: 2,
      maxPins: 60,
      atHomeCount: 0,
      unpinnedCount: 0,
      pins: [makePin(target), makePin(untouched)],
    };
    queryClient.setQueryData<GetActivitiesMapResponse>(mapKey, initialMap);
    queryClient.setQueryData<Activity>(detailKey, target);

    const tx = applyOptimisticPlusOneCache(queryClient, {
      viewerKey: 7,
      activityId: target.id,
      userDate: '2026-12-12',
      wasPlusOned: false,
      targetActivity: target,
    });

    const optimisticFeed = queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey);
    expect(optimisticFeed?.pages[0].activities[0]).toMatchObject({ plusOnesCount: 3, hasPlusOned: true });
    // Unchanged page preserves reference via structural sharing
    expect(optimisticFeed?.pages[1]).toBe(page2);

    const optimisticMap = queryClient.getQueryData<GetActivitiesMapResponse>(mapKey);
    expect(optimisticMap?.mode).toBe(ActivityMapMode.PINS);
    if (optimisticMap?.mode === ActivityMapMode.PINS) {
      expect(optimisticMap.pins[0]).toMatchObject({ plusOnesCount: 3, hasPlusOned: true });
    }
    expect(queryClient.getQueryData<Activity>(detailKey)).toMatchObject({ plusOnesCount: 3, hasPlusOned: true });
    expect(queryClient.getQueryData<GetMyTonightActivitiesResponse>(itineraryKey)?.activities.map((a) => a.id)).toEqual(
      [10],
    );

    tx.rollback();

    expect(queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey)?.pages[0].activities[0]).toMatchObject({
      plusOnesCount: 2,
      hasPlusOned: false,
    });
    expect(queryClient.getQueryData<Activity>(detailKey)).toMatchObject({ plusOnesCount: 2, hasPlusOned: false });
    expect(queryClient.getQueryData<GetMyTonightActivitiesResponse>(itineraryKey)).toBeUndefined();
  });

  it('commits authoritative server +1 counts and deletes solo plans across all caches', () => {
    const queryClient = new QueryClient();
    const solo = makeActivity({ id: 20, plusOnesCount: 1, hasPlusOned: true, isAuthor: true });
    const other = makeActivity({ id: 21, plusOnesCount: 4, hasPlusOned: false });

    const feedKey = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      sort: FeedSortOrder.TRENDING,
      userDate: '2026-12-12',
      includePast: false,
    });
    const mapKey = buildActivitiesMapQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      userDate: '2026-12-12',
      includePast: false,
    });
    const detailKey = buildActivityDetailQueryKey(solo.id);

    queryClient.setQueryData<ActivitiesFeedInfiniteData>(feedKey, {
      pages: [{ activities: [solo, other], totalCount: 2, hasMore: false }],
      pageParams: [undefined],
    });
    const initialMap: GetActivitiesMapResponse = {
      mode: ActivityMapMode.PINS,
      totalCount: 2,
      totalInBounds: 2,
      maxPins: 60,
      atHomeCount: 0,
      unpinnedCount: 0,
      pins: [makePin(solo), makePin(other)],
    };
    queryClient.setQueryData<GetActivitiesMapResponse>(mapKey, initialMap);
    queryClient.setQueryData<Activity>(detailKey, solo);

    // Non-delete server commit updates count & flag
    commitServerPlusOneCache(queryClient, {
      activityId: other.id,
      viewerKey: 7,
      userDate: '2026-12-12',
      plusOnesCount: 5,
      hasPlusOned: true,
    });
    expect(queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey)?.pages[0].activities[1]).toMatchObject({
      plusOnesCount: 5,
      hasPlusOned: true,
    });

    // Solo plan deletion (hasPlusOned: false, plusOnesCount: 0) removes from feed, map, and detail
    commitServerPlusOneCache(queryClient, {
      activityId: solo.id,
      viewerKey: 7,
      userDate: '2026-12-12',
      plusOnesCount: 0,
      hasPlusOned: false,
    });

    const afterDeleteFeed = queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey);
    expect(afterDeleteFeed?.pages[0].activities.map((a) => a.id)).toEqual([21]);
    expect(afterDeleteFeed?.pages[0].totalCount).toBe(1);

    const afterDeleteMap = queryClient.getQueryData<GetActivitiesMapResponse>(mapKey);
    if (afterDeleteMap?.mode === ActivityMapMode.PINS) {
      expect(afterDeleteMap.pins.map((p) => p.id)).toEqual([21]);
      expect(afterDeleteMap.totalCount).toBe(1);
      expect(afterDeleteMap.totalInBounds).toBe(1);
    }
    expect(queryClient.getQueryData<Activity>(detailKey)).toBeUndefined();
  });

  it('syncs itinerary flags and clears viewer flags across feed, map, detail, and private itinerary', () => {
    const queryClient = new QueryClient();
    const item = makeActivity({ id: 30, plusOnesCount: 1, hasPlusOned: false, isAuthor: false });
    const feedKey = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      sort: FeedSortOrder.TRENDING,
      userDate: '2026-12-12',
      includePast: false,
    });
    const detailKey = buildActivityDetailQueryKey(item.id);
    const itineraryKey = buildMyTonightQueryKey(7, '2026-12-12');

    queryClient.setQueryData<ActivitiesFeedInfiniteData>(feedKey, {
      pages: [{ activities: [item], totalCount: 1, hasMore: false }],
      pageParams: [undefined],
    });
    queryClient.setQueryData<Activity>(detailKey, item);
    queryClient.setQueryData<GetMyTonightActivitiesResponse>(itineraryKey, {
      activities: [{ ...item, hasPlusOned: true, isAuthor: true, plusOnesCount: 3, slot: 1 }],
    });

    syncItineraryFlagsToFeedCache(queryClient, [
      { ...item, hasPlusOned: true, isAuthor: true, plusOnesCount: 3, slot: 1 },
    ]);

    const syncedFeed = queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey);
    expect(syncedFeed?.pages[0].activities[0]).toMatchObject({
      hasPlusOned: true,
      isAuthor: true,
      plusOnesCount: 3,
    });
    expect(queryClient.getQueryData<Activity>(detailKey)).toMatchObject({
      hasPlusOned: true,
      isAuthor: true,
      plusOnesCount: 3,
    });

    // Second identical sync is a no-op (reference preserved)
    syncItineraryFlagsToFeedCache(queryClient, [
      { ...item, hasPlusOned: true, isAuthor: true, plusOnesCount: 3, slot: 1 },
    ]);
    expect(queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey)).toBe(syncedFeed);

    clearViewerActivityFlags(queryClient);

    expect(queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey)?.pages[0].activities[0]).toMatchObject({
      hasPlusOned: false,
      isAuthor: false,
    });
    expect(queryClient.getQueryData<Activity>(detailKey)).toMatchObject({
      hasPlusOned: false,
      isAuthor: false,
    });
    expect(queryClient.getQueryData<GetMyTonightActivitiesResponse>(itineraryKey)).toBeUndefined();
  });

  it('replaces edited activities across feed, map pins, detail, and itinerary caches and removes cleared map pins', () => {
    const queryClient = new QueryClient();
    const original = makeActivity({
      id: 44,
      title: 'Old ramen spot',
      venueOrPlace: 'Ramen Bar',
      lat: 30.2672,
      lng: -97.7431,
      timeSlot: TimeSlot.SLOT_8_00_PM,
      isAuthor: true,
      hasPlusOned: true,
      slot: 2,
    });
    const other = makeActivity({ id: 45, title: 'Other plan', lat: 30.27, lng: -97.74 });

    const feedKey = buildActivitiesFeedQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      sort: FeedSortOrder.TRENDING,
      userDate: '2026-12-12',
      includePast: false,
    });
    const mapKey = buildActivitiesMapQueryKey({
      scope: ScopeFilter.CITY,
      city: 'Austin',
      region: 'Texas',
      categories: [],
      userDate: '2026-12-12',
      includePast: false,
    });
    const detailKey = buildActivityDetailQueryKey(original.id);
    const itineraryKey = buildMyTonightQueryKey(7, '2026-12-12');

    queryClient.setQueryData<ActivitiesFeedInfiniteData>(feedKey, {
      pages: [{ activities: [original, other], totalCount: 2, hasMore: false }],
      pageParams: [undefined],
    });
    const initialMap: GetActivitiesMapResponse = {
      mode: ActivityMapMode.PINS,
      pins: [makePin(original), makePin(other)],
      totalCount: 2,
      totalInBounds: 2,
      maxPins: 60,
      atHomeCount: 0,
      unpinnedCount: 0,
    };
    queryClient.setQueryData<GetActivitiesMapResponse>(mapKey, initialMap);
    queryClient.setQueryData<Activity>(detailKey, original);
    queryClient.setQueryData<GetMyTonightActivitiesResponse>(itineraryKey, {
      activities: [original],
    });

    // 1. Update title and coords while keeping pin; slot preserved from cache if omitted
    const updatedWithCoords: Activity = {
      ...original,
      title: 'Midnight ramen walk',
      timeSlot: undefined,
      slot: undefined,
      lat: 30.271,
      lng: -97.749,
    };
    syncUpdatedActivityToCaches(queryClient, updatedWithCoords, 7, '2026-12-12');

    const feedAfterEdit = queryClient.getQueryData<ActivitiesFeedInfiniteData>(feedKey);
    expect(feedAfterEdit?.pages[0].activities[0]).toMatchObject({
      id: 44,
      title: 'Midnight ramen walk',
      timeSlot: undefined,
      slot: 2,
    });
    const mapAfterEdit = queryClient.getQueryData<GetActivitiesMapResponse>(mapKey);
    expect(mapAfterEdit?.mode).toBe(ActivityMapMode.PINS);
    if (mapAfterEdit?.mode === ActivityMapMode.PINS) {
      expect(mapAfterEdit.pins[0]).toMatchObject({ id: 44, title: 'Midnight ramen walk', lat: 30.271 });
    }
    expect(queryClient.getQueryData<Activity>(detailKey)).toMatchObject({
      title: 'Midnight ramen walk',
      timeSlot: undefined,
      slot: 2,
    });
    expect(queryClient.getQueryData<GetMyTonightActivitiesResponse>(itineraryKey)?.activities[0]).toMatchObject({
      id: 44,
      title: 'Midnight ramen walk',
    });

    // 2. Clearing coordinates removes the pin from map cache
    const updatedWithoutCoords: Activity = {
      ...updatedWithCoords,
      venueOrPlace: undefined,
      lat: undefined,
      lng: undefined,
      slot: 2,
    };
    syncUpdatedActivityToCaches(queryClient, updatedWithoutCoords, 7, '2026-12-12');

    const mapAfterUnpin = queryClient.getQueryData<GetActivitiesMapResponse>(mapKey);
    if (mapAfterUnpin?.mode === ActivityMapMode.PINS) {
      expect(mapAfterUnpin.pins.map((p) => p.id)).toEqual([45]);
      expect(mapAfterUnpin.totalCount).toBe(1);
    }
  });
});

describe('itinerarySlots', () => {
  it('resolves preferred/fallback slots, swaps slots, and excludes expired activities from lookup', () => {
    const slot1 = makeActivity({ id: 1, slot: 1 });
    const slot3 = makeActivity({ id: 3, slot: 3 });

    expect(findAvailableTonightSlot([slot1, slot3], 2)).toBe(2);
    expect(findAvailableTonightSlot([slot1, slot3], 1)).toBe(2);
    expect(findAvailableTonightSlot([slot1, makeActivity({ id: 2, slot: 2 }), slot3], 2)).toBeUndefined();

    const upserted = upsertActivityInItinerary({ activities: [slot1, slot3] }, makeActivity({ id: 2 }));
    expect(upserted.activities.map((a) => [a.id, a.slot])).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);

    const swapped = swapItinerarySlots(upserted, 1, 3);
    expect(swapped.activities.map((a) => [a.id, a.slot])).toEqual([
      [3, 1],
      [2, 2],
      [1, 3],
    ]);

    const lookup = buildTonightItineraryLookup([slot1]);
    expect(isActivityInTonightItinerary(slot1, lookup)).toBe(true);
    expect(isActivityInTonightItinerary({ ...slot1, isExpired: true }, lookup)).toBe(false);
  });
});
