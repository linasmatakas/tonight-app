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

export function buildActivitiesFeedPrefixKey(viewerKey: ViewerKey) {
  return ['activities', 'feed', viewerKey] as const;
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

export function buildActivitiesMapPrefixKey(viewerKey: ViewerKey) {
  return ['activities', 'map', viewerKey] as const;
}

export function buildActivitiesMapQueryKey(viewerKey: ViewerKey, filters: ActivitiesMapQueryFilters) {
  return [
    ...buildActivitiesMapPrefixKey(viewerKey),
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

export function buildActivitiesFeedQueryKey(viewerKey: ViewerKey, filters: ActivitiesFeedQueryFilters) {
  return [
    ...buildActivitiesFeedPrefixKey(viewerKey),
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
  return ['activities', 'my-tonight', viewerKey, userDate] as const;
}

export function buildActivityDetailPrefixKey(viewerKey: ViewerKey) {
  return ['activities', 'detail', viewerKey] as const;
}

export function buildActivityDetailQueryKey(viewerKey: ViewerKey, activityId: number) {
  return [...buildActivityDetailPrefixKey(viewerKey), activityId] as const;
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
  titles: ReadonlySet<string>;
}

export function buildTonightItineraryLookup(activities: readonly Activity[]): TonightItineraryLookup {
  const ids = new Set<number>();
  const titles = new Set<string>();
  for (const activity of activities) {
    ids.add(activity.id);
    titles.add(activity.title.toLowerCase());
  }
  return { ids, titles };
}

export function isActivityInTonightItinerary(activity: Activity, lookup: TonightItineraryLookup): boolean {
  if (activity.isExpired) {
    return false;
  }
  return (
    Boolean(activity.hasPlusOned) || lookup.ids.has(activity.id) || lookup.titles.has(activity.title.toLowerCase())
  );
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
 * Snapshots matching feed, map, detail, and itinerary caches, applies optimistic +1 state
 * across all of them, and returns synchronous `rollback` and `commit` finalizers.
 */
export function applyOptimisticPlusOneCache(
  queryClient: QueryClient,
  { viewerKey, activityId, userDate, wasPlusOned, targetActivity }: OptimisticPlusOneCacheParams,
): OptimisticPlusOneCacheTransaction {
  const feedPrefixKey = buildActivitiesFeedPrefixKey(viewerKey);
  const mapPrefixKey = buildActivitiesMapPrefixKey(viewerKey);
  const detailQueryKey = buildActivityDetailQueryKey(viewerKey, activityId);
  const itineraryQueryKey = buildMyTonightQueryKey(viewerKey, userDate);

  const previousFeeds = queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
    queryKey: feedPrefixKey,
  });
  const previousMaps = queryClient.getQueriesData<GetActivitiesMapResponse>({
    queryKey: mapPrefixKey,
  });
  const previousDetail = queryClient.getQueryData<Activity>(detailQueryKey);
  const previousItinerary = queryClient.getQueryData<GetMyTonightActivitiesResponse>(itineraryQueryKey);

  queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: feedPrefixKey }, (prev) =>
    applyOptimisticPlusOneToFeed(prev, activityId, wasPlusOned),
  );
  queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: mapPrefixKey }, (prev) =>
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
      queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: feedPrefixKey }, (prev) =>
        applyServerPlusOneToFeed(prev, activityId, plusOnesCount, hasPlusOned),
      );
      queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: mapPrefixKey }, (prev) =>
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
      void queryClient.invalidateQueries({ queryKey: itineraryQueryKey });
    },
  };
}
