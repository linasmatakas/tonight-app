import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import {
  ActivityMapMode,
  FeedTimeWindow,
  PlanScope,
  ScopeFilter,
  type Activity,
  type ActivityCategory,
  type FeedSortOrder,
  type GetActivitiesMapResponse,
  type GetActivitiesResponse,
  type GetMyTonightActivitiesResponse,
  type MapBounds,
} from '#shared/types';
import { serializeCategoryFilter } from '#shared/schemas/common';
import { matchesTimeWindow } from '#shared/utils/activity';
import { hasValidCoordinates } from '#shared/utils/geo';

export const MAX_TONIGHT_SLOTS = 3;
export const ACTIVITIES_QUERY_ROOT = ['activities'] as const;
export const ACTIVITIES_FEED_PREFIX_KEY = ['activities', 'feed'] as const;
export const ACTIVITIES_MAP_PREFIX_KEY = ['activities', 'map'] as const;
export const ACTIVITIES_DETAIL_PREFIX_KEY = ['activities', 'detail'] as const;
export const MY_TONIGHT_PREFIX_KEY = ['activities', 'my-tonight'] as const;

export type ViewerKey = string | number;
export type ActivitiesFeedInfiniteData = InfiniteData<GetActivitiesResponse, string | undefined>;

export interface ActivitiesFeedQueryFilters {
  scope: ScopeFilter;
  city: string;
  region: string;
  categories: readonly ActivityCategory[];
  timeWindow?: FeedTimeWindow;
  sort: FeedSortOrder;
  userDate: string;
  q?: string;
  includePast: boolean;
  unpinned?: boolean;
  bounds?: string;
  pageSize?: number;
}

export interface ActivitiesMapQueryFilters {
  scope: ScopeFilter;
  city: string;
  region: string;
  categories: readonly ActivityCategory[];
  timeWindow?: FeedTimeWindow;
  userDate: string;
  q?: string;
  includePast: boolean;
  bounds?: MapBounds;
  zoom?: number;
}

export function buildActivitiesMapQueryKey(filters: ActivitiesMapQueryFilters) {
  return [
    ...ACTIVITIES_MAP_PREFIX_KEY,
    {
      scope: filters.scope,
      city: filters.city,
      region: filters.region,
      category: serializeCategoryFilter([...filters.categories].sort()),
      timeWindow: filters.timeWindow ?? FeedTimeWindow.ALL,
      userDate: filters.userDate,
      q: filters.q ?? '',
      includePast: filters.includePast,
      bounds: filters.bounds
        ? {
            n: Number(filters.bounds.north.toFixed(4)),
            s: Number(filters.bounds.south.toFixed(4)),
            e: Number(filters.bounds.east.toFixed(4)),
            w: Number(filters.bounds.west.toFixed(4)),
          }
        : undefined,
      zoom: filters.zoom !== undefined ? Number(filters.zoom.toFixed(1)) : undefined,
    },
  ] as const;
}

export function buildActivitiesFeedQueryKey(filters: ActivitiesFeedQueryFilters) {
  return [
    ...ACTIVITIES_FEED_PREFIX_KEY,
    {
      scope: filters.scope,
      city: filters.city,
      region: filters.region,
      category: serializeCategoryFilter([...filters.categories].sort()),
      timeWindow: filters.timeWindow ?? FeedTimeWindow.ALL,
      sort: filters.sort,
      userDate: filters.userDate,
      q: filters.q ?? '',
      includePast: filters.includePast,
      unpinned: Boolean(filters.unpinned),
      bounds: filters.unpinned ? (filters.bounds ?? '') : '',
      pageSize: filters.pageSize ?? 0,
    },
  ] as const;
}

/**
 * Flattens infinite-query feed pages into a single deduplicated list preserving first-seen order.
 */
export function flattenFeedPages(data: ActivitiesFeedInfiniteData | undefined): Activity[] {
  if (!data) {
    return [];
  }
  const seenIds = new Set<number>();
  const flattened: Activity[] = [];
  for (const page of data.pages) {
    for (const activity of page.activities) {
      if (!seenIds.has(activity.id)) {
        seenIds.add(activity.id);
        flattened.push(activity);
      }
    }
  }
  return flattened;
}

export function buildMyTonightQueryKey(viewerKey: ViewerKey, userDate: string) {
  return [...MY_TONIGHT_PREFIX_KEY, viewerKey, userDate] as const;
}

export function buildActivityDetailQueryKey(activityId: number) {
  return [...ACTIVITIES_DETAIL_PREFIX_KEY, activityId] as const;
}

export function matchesFeedQueryFilters(activity: Activity, filters: ActivitiesFeedQueryFilters | undefined): boolean {
  if (!filters) {
    return false;
  }
  if (filters.scope === ScopeFilter.HOME && activity.scope !== PlanScope.HOME) {
    return false;
  }
  if (filters.scope === ScopeFilter.CITY && activity.scope === PlanScope.HOME) {
    return false;
  }
  if (
    filters.scope !== ScopeFilter.HOME &&
    filters.city &&
    (activity.city ?? '').toLowerCase() !== filters.city.toLowerCase()
  ) {
    return false;
  }
  if (filters.categories.length > 0 && !filters.categories.includes(activity.category)) {
    return false;
  }
  if (!matchesTimeWindow(activity.timeSlot, filters.timeWindow)) {
    return false;
  }
  if (filters.unpinned && hasValidCoordinates(activity)) {
    return false;
  }
  if (filters.q) {
    const query = filters.q.toLowerCase();
    const haystack = `${activity.title} ${activity.venueOrPlace ?? ''}`.toLowerCase();
    if (!haystack.includes(query)) {
      return false;
    }
  }
  return true;
}

export function prependActivityToFeed(
  prev: ActivitiesFeedInfiniteData | undefined,
  created: Activity,
): ActivitiesFeedInfiniteData | undefined {
  if (!prev || prev.pages.length === 0) {
    return prev;
  }
  const alreadyPresent = prev.pages.some((page) => page.activities.some((activity) => activity.id === created.id));
  return {
    ...prev,
    pages: prev.pages.map((page, index) => {
      const nextTotalCount =
        typeof page.totalCount === 'number' ? page.totalCount + (alreadyPresent ? 0 : 1) : page.totalCount;
      if (index === 0) {
        return {
          ...page,
          totalCount: nextTotalCount,
          activities: [created, ...page.activities.filter((activity) => activity.id !== created.id)],
        };
      }
      return {
        ...page,
        totalCount: nextTotalCount,
        activities: page.activities.filter((activity) => activity.id !== created.id),
      };
    }),
  };
}

const TONIGHT_SLOTS = [1, 2, 3] as const;

/**
 * Resolves the target tonight slot (1–3): keeps `preferredSlot` when it is still
 * open, otherwise selects the first available slot, or returns `undefined` when full.
 */
export function findAvailableTonightSlot(activities: readonly Activity[], preferredSlot?: number): number | undefined {
  if (activities.length >= MAX_TONIGHT_SLOTS) {
    return undefined;
  }
  const usedSlots = new Set(activities.map((item) => item.slot));
  if (
    preferredSlot !== undefined &&
    preferredSlot >= 1 &&
    preferredSlot <= MAX_TONIGHT_SLOTS &&
    !usedSlots.has(preferredSlot)
  ) {
    return preferredSlot;
  }
  return TONIGHT_SLOTS.find((slot) => !usedSlots.has(slot));
}

export function upsertActivityInItinerary(
  prev: GetMyTonightActivitiesResponse | undefined,
  activity: Activity,
): GetMyTonightActivitiesResponse {
  const others = (prev?.activities ?? []).filter((item) => item.id !== activity.id);
  const usedSlots = new Set(others.map((item) => item.slot));
  const slot = activity.slot ?? TONIGHT_SLOTS.find((s) => !usedSlots.has(s));
  const next = [...others, { ...activity, slot }].sort(
    (a, b) => (a.slot ?? MAX_TONIGHT_SLOTS) - (b.slot ?? MAX_TONIGHT_SLOTS),
  );
  return { activities: next };
}

export function removeActivityFromItinerary(
  prev: GetMyTonightActivitiesResponse | undefined,
  activityId: number,
): GetMyTonightActivitiesResponse {
  return {
    activities: (prev?.activities ?? []).filter((item) => item.id !== activityId),
  };
}

export function swapItinerarySlots(
  prev: GetMyTonightActivitiesResponse | undefined,
  fromSlot: number,
  toSlot: number,
): GetMyTonightActivitiesResponse {
  const activities = (prev?.activities ?? [])
    .map((item) => {
      if (item.slot === fromSlot) {
        return { ...item, slot: toSlot };
      }
      if (item.slot === toSlot) {
        return { ...item, slot: fromSlot };
      }
      return item;
    })
    .sort((a, b) => (a.slot ?? MAX_TONIGHT_SLOTS) - (b.slot ?? MAX_TONIGHT_SLOTS));
  return { activities };
}

export interface TonightItineraryLookup {
  ids: ReadonlySet<number>;
}

export function buildTonightItineraryLookup(activities: readonly Activity[]): TonightItineraryLookup {
  const ids = new Set<number>();
  for (const activity of activities) {
    ids.add(activity.id);
  }
  return { ids };
}

export function isActivityInTonightItinerary(activity: Activity, lookup: TonightItineraryLookup): boolean {
  if (activity.isExpired) {
    return false;
  }
  return Boolean(activity.hasPlusOned) || lookup.ids.has(activity.id);
}

function applyOptimisticPlusOneToFeed(
  prev: ActivitiesFeedInfiniteData | undefined,
  activityId: number,
  wasPlusOned: boolean,
): ActivitiesFeedInfiniteData | undefined {
  if (!prev) {
    return prev;
  }
  return {
    ...prev,
    pages: prev.pages.map((page) => ({
      ...page,
      activities: page.activities.map((activity) =>
        activity.id === activityId
          ? {
              ...activity,
              hasPlusOned: !wasPlusOned,
              plusOnesCount: wasPlusOned ? Math.max(0, activity.plusOnesCount - 1) : activity.plusOnesCount + 1,
            }
          : activity,
      ),
    })),
  };
}

function applyServerPlusOneToFeed(
  prev: ActivitiesFeedInfiniteData | undefined,
  activityId: number,
  plusOnesCount: number,
  hasPlusOned: boolean,
): ActivitiesFeedInfiniteData | undefined {
  if (!prev) {
    return prev;
  }
  return {
    ...prev,
    pages: prev.pages.map((page) => ({
      ...page,
      activities: page.activities.map((activity) =>
        activity.id === activityId
          ? {
              ...activity,
              plusOnesCount,
              hasPlusOned,
            }
          : activity,
      ),
    })),
  };
}

function applyOptimisticPlusOneToMap(
  prev: GetActivitiesMapResponse | undefined,
  activityId: number,
  wasPlusOned: boolean,
): GetActivitiesMapResponse | undefined {
  if (!prev || prev.mode !== ActivityMapMode.PINS) {
    return prev;
  }
  return {
    ...prev,
    pins: prev.pins.map((pin) =>
      pin.id === activityId
        ? {
            ...pin,
            hasPlusOned: !wasPlusOned,
            plusOnesCount: wasPlusOned ? Math.max(0, pin.plusOnesCount - 1) : pin.plusOnesCount + 1,
          }
        : pin,
    ),
  };
}

function applyServerPlusOneToMap(
  prev: GetActivitiesMapResponse | undefined,
  activityId: number,
  plusOnesCount: number,
  hasPlusOned: boolean,
): GetActivitiesMapResponse | undefined {
  if (!prev || prev.mode !== ActivityMapMode.PINS) {
    return prev;
  }
  return {
    ...prev,
    pins: prev.pins.map((pin) =>
      pin.id === activityId
        ? {
            ...pin,
            plusOnesCount,
            hasPlusOned,
          }
        : pin,
    ),
  };
}

function removeActivityFromFeed(
  prev: ActivitiesFeedInfiniteData | undefined,
  activityId: number,
): ActivitiesFeedInfiniteData | undefined {
  if (!prev) {
    return prev;
  }
  const wasPresent = prev.pages.some((page) => page.activities.some((activity) => activity.id === activityId));
  if (!wasPresent) {
    return prev;
  }
  return {
    ...prev,
    pages: prev.pages.map((page) => ({
      ...page,
      totalCount: typeof page.totalCount === 'number' ? Math.max(0, page.totalCount - 1) : page.totalCount,
      activities: page.activities.filter((activity) => activity.id !== activityId),
    })),
  };
}

function removeActivityFromMap(
  prev: GetActivitiesMapResponse | undefined,
  activityId: number,
): GetActivitiesMapResponse | undefined {
  if (!prev || prev.mode !== ActivityMapMode.PINS) {
    return prev;
  }
  const nextPins = prev.pins.filter((pin) => pin.id !== activityId);
  if (nextPins.length === prev.pins.length) {
    return prev;
  }
  return {
    ...prev,
    pins: nextPins,
    totalCount: Math.max(0, prev.totalCount - 1),
    totalInBounds: Math.max(0, prev.totalInBounds - 1),
  };
}

export interface OptimisticPlusOneCacheParams {
  viewerKey: ViewerKey;
  activityId: number;
  userDate: string;
  wasPlusOned: boolean;
  targetActivity?: Activity;
}

export interface OptimisticPlusOneCacheTransaction {
  rollback: () => void;
  commit: (plusOnesCount: number, hasPlusOned: boolean) => void;
}

/**
 * Writes authoritative server +1 counts and participation flags into all active
 * feed, map, and detail caches in place (removing the item completely when
 * leaving a solo plan deletes it on the server), then invalidates only the
 * user's tonight itinerary so current feed ordering stays stable.
 */
export function commitServerPlusOneCache(
  queryClient: QueryClient,
  {
    activityId,
    viewerKey,
    userDate,
    plusOnesCount,
    hasPlusOned,
  }: {
    activityId: number;
    viewerKey: ViewerKey;
    userDate: string;
    plusOnesCount: number;
    hasPlusOned: boolean;
  },
): void {
  const detailQueryKey = buildActivityDetailQueryKey(activityId);
  const itineraryQueryKey = buildMyTonightQueryKey(viewerKey, userDate);
  const wasDeleted = !hasPlusOned && plusOnesCount === 0;

  if (wasDeleted) {
    queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: ACTIVITIES_FEED_PREFIX_KEY }, (prev) =>
      removeActivityFromFeed(prev, activityId),
    );
    queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: ACTIVITIES_MAP_PREFIX_KEY }, (prev) =>
      removeActivityFromMap(prev, activityId),
    );
    queryClient.removeQueries({ queryKey: detailQueryKey, exact: true });
  } else {
    queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: ACTIVITIES_FEED_PREFIX_KEY }, (prev) =>
      applyServerPlusOneToFeed(prev, activityId, plusOnesCount, hasPlusOned),
    );
    queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: ACTIVITIES_MAP_PREFIX_KEY }, (prev) =>
      applyServerPlusOneToMap(prev, activityId, plusOnesCount, hasPlusOned),
    );
    queryClient.setQueryData<Activity>(detailQueryKey, (prev) =>
      prev
        ? {
            ...prev,
            plusOnesCount,
            hasPlusOned,
          }
        : prev,
    );
  }
  void queryClient.invalidateQueries({
    queryKey: itineraryQueryKey,
  });
}

/**
 * Syncs viewer-specific `hasPlusOned`, `isAuthor`, and `plusOnesCount` flags from
 * the authoritative tonight itinerary into all cached feed, map, and detail queries
 * in place — keeping current feed ordering and scroll position untouched.
 */
export function syncItineraryFlagsToFeedCache(
  queryClient: QueryClient,
  itineraryActivities: readonly Activity[],
): void {
  if (itineraryActivities.length === 0) {
    return;
  }

  const byId = new Map<number, Activity>();
  for (const item of itineraryActivities) {
    byId.set(item.id, item);
  }

  queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: ACTIVITIES_FEED_PREFIX_KEY }, (prev) => {
    if (!prev) {
      return prev;
    }
    let changed = false;
    const nextPages = prev.pages.map((page) => {
      let pageChanged = false;
      const nextActivities = page.activities.map((activity) => {
        const match = byId.get(activity.id);
        if (!match) {
          return activity;
        }
        const nextIsAuthor = Boolean(match.isAuthor);
        if (
          activity.hasPlusOned === true &&
          Boolean(activity.isAuthor) === nextIsAuthor &&
          activity.plusOnesCount === match.plusOnesCount
        ) {
          return activity;
        }
        pageChanged = true;
        changed = true;
        return {
          ...activity,
          hasPlusOned: true,
          isAuthor: nextIsAuthor,
          plusOnesCount: match.plusOnesCount,
        };
      });
      return pageChanged ? { ...page, activities: nextActivities } : page;
    });
    return changed ? { ...prev, pages: nextPages } : prev;
  });

  queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: ACTIVITIES_MAP_PREFIX_KEY }, (prev) => {
    if (!prev || prev.mode !== ActivityMapMode.PINS) {
      return prev;
    }
    let changed = false;
    const nextPins = prev.pins.map((pin) => {
      const match = byId.get(pin.id);
      if (!match) {
        return pin;
      }
      const nextIsAuthor = Boolean(match.isAuthor);
      if (
        pin.hasPlusOned === true &&
        Boolean(pin.isAuthor) === nextIsAuthor &&
        pin.plusOnesCount === match.plusOnesCount
      ) {
        return pin;
      }
      changed = true;
      return {
        ...pin,
        hasPlusOned: true,
        isAuthor: nextIsAuthor,
        plusOnesCount: match.plusOnesCount,
      };
    });
    return changed ? { ...prev, pins: nextPins } : prev;
  });

  for (const [id, match] of byId) {
    queryClient.setQueryData<Activity>(buildActivityDetailQueryKey(id), (prev) => {
      if (!prev) {
        return prev;
      }
      const nextIsAuthor = Boolean(match.isAuthor);
      if (
        prev.hasPlusOned === true &&
        Boolean(prev.isAuthor) === nextIsAuthor &&
        prev.plusOnesCount === match.plusOnesCount
      ) {
        return prev;
      }
      return {
        ...prev,
        hasPlusOned: true,
        isAuthor: nextIsAuthor,
        plusOnesCount: match.plusOnesCount,
      };
    });
  }
}

/**
 * Clears viewer-specific `hasPlusOned` and `isAuthor` flags across public
 * activity caches in place and removes private itinerary queries so login,
 * logout, and account switches never flash stale ownership or reset scroll/waves.
 */
export function clearViewerActivityFlags(queryClient: QueryClient): void {
  queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: ACTIVITIES_FEED_PREFIX_KEY }, (prev) => {
    if (!prev) {
      return prev;
    }
    return {
      ...prev,
      pages: prev.pages.map((page) => ({
        ...page,
        activities: page.activities.map((activity) =>
          activity.hasPlusOned || activity.isAuthor ? { ...activity, hasPlusOned: false, isAuthor: false } : activity,
        ),
      })),
    };
  });

  queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: ACTIVITIES_MAP_PREFIX_KEY }, (prev) => {
    if (!prev || prev.mode !== ActivityMapMode.PINS) {
      return prev;
    }
    return {
      ...prev,
      pins: prev.pins.map((pin) =>
        pin.hasPlusOned || pin.isAuthor ? { ...pin, hasPlusOned: false, isAuthor: false } : pin,
      ),
    };
  });

  queryClient.setQueriesData<Activity>({ queryKey: ACTIVITIES_DETAIL_PREFIX_KEY }, (prev) =>
    prev && (prev.hasPlusOned || prev.isAuthor) ? { ...prev, hasPlusOned: false, isAuthor: false } : prev,
  );

  queryClient.removeQueries({ queryKey: MY_TONIGHT_PREFIX_KEY });
}

/**
 * Snapshots matching feed, map, detail, and itinerary caches, applies optimistic +1 state
 * across all of them, and returns synchronous `rollback` and `commit` finalizers.
 */
export function applyOptimisticPlusOneCache(
  queryClient: QueryClient,
  { viewerKey, activityId, userDate, wasPlusOned, targetActivity }: OptimisticPlusOneCacheParams,
): OptimisticPlusOneCacheTransaction {
  const detailQueryKey = buildActivityDetailQueryKey(activityId);
  const itineraryQueryKey = buildMyTonightQueryKey(viewerKey, userDate);

  const previousFeeds = queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
    queryKey: ACTIVITIES_FEED_PREFIX_KEY,
  });
  const previousMaps = queryClient.getQueriesData<GetActivitiesMapResponse>({
    queryKey: ACTIVITIES_MAP_PREFIX_KEY,
  });
  const previousDetail = queryClient.getQueryData<Activity>(detailQueryKey);
  const previousItinerary = queryClient.getQueryData<GetMyTonightActivitiesResponse>(itineraryQueryKey);

  queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: ACTIVITIES_FEED_PREFIX_KEY }, (prev) =>
    applyOptimisticPlusOneToFeed(prev, activityId, wasPlusOned),
  );
  queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: ACTIVITIES_MAP_PREFIX_KEY }, (prev) =>
    applyOptimisticPlusOneToMap(prev, activityId, wasPlusOned),
  );
  queryClient.setQueryData<Activity>(detailQueryKey, (prev) =>
    prev
      ? {
          ...prev,
          hasPlusOned: !wasPlusOned,
          plusOnesCount: wasPlusOned ? Math.max(0, prev.plusOnesCount - 1) : prev.plusOnesCount + 1,
        }
      : prev,
  );
  if (targetActivity) {
    queryClient.setQueryData<GetMyTonightActivitiesResponse>(itineraryQueryKey, (prev) =>
      !wasPlusOned
        ? upsertActivityInItinerary(prev, {
            ...targetActivity,
            hasPlusOned: true,
          })
        : removeActivityFromItinerary(prev, activityId),
    );
  }

  return {
    rollback: () => {
      for (const [queryKey, feedData] of previousFeeds) {
        queryClient.setQueryData<ActivitiesFeedInfiniteData>(queryKey, feedData);
      }
      for (const [queryKey, mapData] of previousMaps) {
        queryClient.setQueryData<GetActivitiesMapResponse>(queryKey, mapData);
      }
      if (previousDetail !== undefined) {
        queryClient.setQueryData<Activity>(detailQueryKey, previousDetail);
      }
      if (previousItinerary !== undefined) {
        queryClient.setQueryData<GetMyTonightActivitiesResponse>(itineraryQueryKey, previousItinerary);
      } else {
        queryClient.removeQueries({ queryKey: itineraryQueryKey, exact: true });
      }
    },
    commit: (plusOnesCount, hasPlusOned) => {
      commitServerPlusOneCache(queryClient, {
        activityId,
        viewerKey,
        userDate,
        plusOnesCount,
        hasPlusOned,
      });
    },
  };
}
