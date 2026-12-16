import type { QueryClient } from '@tanstack/react-query';
import {
  ActivityMapMode,
  type Activity,
  type GetActivitiesMapResponse,
  type GetMyTonightActivitiesResponse,
  type MapPinItem,
} from '#shared/types';
import { hasValidCoordinates } from '#shared/utils/geo';
import {
  ACTIVITIES_DETAIL_PREFIX_KEY,
  ACTIVITIES_FEED_PREFIX_KEY,
  ACTIVITIES_MAP_PREFIX_KEY,
  MY_TONIGHT_PREFIX_KEY,
  buildActivityDetailQueryKey,
  buildMyTonightQueryKey,
  matchesFeedQueryFilters,
  type ActivitiesFeedInfiniteData,
  type ActivitiesFeedQueryKeyParams,
  type ViewerKey,
} from './activityQueryKeys';
import { removeActivityFromItinerary, upsertActivityInItinerary } from './itinerarySlots';

type CacheActivityItem = Activity | MapPinItem;

interface PatchAcrossCachesOptions {
  /** Restrict detail query patching to a single activity ID. */
  activityId?: number;
  /** Restrict detail query patching to a known set of activity IDs. */
  detailIds?: Iterable<number>;
  /** Returns a new patched item, or the original `item` reference when unchanged. */
  patch: <T extends CacheActivityItem>(item: T) => T;
}

/**
 * Structurally-sharing traversal helper that patches cached activities across all
 * infinite feed pages, pin-mode map queries, and activity detail caches without
 * allocating new objects or arrays when nothing changed.
 */
function patchActivityAcrossCaches(
  queryClient: QueryClient,
  { activityId, detailIds, patch }: PatchAcrossCachesOptions,
): void {
  queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: ACTIVITIES_FEED_PREFIX_KEY }, (prev) => {
    if (!prev) {
      return prev;
    }
    let changed = false;
    const nextPages = prev.pages.map((page) => {
      let pageChanged = false;
      const nextActivities = page.activities.map((activity) => {
        const next = patch(activity);
        if (next !== activity) {
          pageChanged = true;
          changed = true;
        }
        return next;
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
      const next = patch(pin);
      if (next !== pin) {
        changed = true;
      }
      return next;
    });
    return changed ? { ...prev, pins: nextPins } : prev;
  });

  if (activityId !== undefined) {
    queryClient.setQueryData<Activity>(buildActivityDetailQueryKey(activityId), (prev) => (prev ? patch(prev) : prev));
  } else if (detailIds !== undefined) {
    for (const id of detailIds) {
      queryClient.setQueryData<Activity>(buildActivityDetailQueryKey(id), (prev) => (prev ? patch(prev) : prev));
    }
  } else {
    queryClient.setQueriesData<Activity>({ queryKey: ACTIVITIES_DETAIL_PREFIX_KEY }, (prev) =>
      prev ? patch(prev) : prev,
    );
  }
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

/**
 * Prepends a newly created activity into every cached feed query whose filter key matches.
 */
export function prependActivityToMatchingFeeds(queryClient: QueryClient, created: Activity): void {
  for (const [queryKey] of queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
    queryKey: ACTIVITIES_FEED_PREFIX_KEY,
  })) {
    const cachedFilters = queryKey[2] as ActivitiesFeedQueryKeyParams | undefined;
    if (matchesFeedQueryFilters(created, cachedFilters)) {
      queryClient.setQueryData<ActivitiesFeedInfiniteData>(queryKey, (prev) => prependActivityToFeed(prev, created));
    }
  }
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
    patchActivityAcrossCaches(queryClient, {
      activityId,
      patch: (item) =>
        item.id === activityId && (item.plusOnesCount !== plusOnesCount || item.hasPlusOned !== hasPlusOned)
          ? { ...item, plusOnesCount, hasPlusOned }
          : item,
    });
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

  patchActivityAcrossCaches(queryClient, {
    detailIds: byId.keys(),
    patch: (item) => {
      const match = byId.get(item.id);
      if (!match) {
        return item;
      }
      const nextIsAuthor = Boolean(match.isAuthor);
      if (
        item.hasPlusOned === true &&
        Boolean(item.isAuthor) === nextIsAuthor &&
        item.plusOnesCount === match.plusOnesCount
      ) {
        return item;
      }
      return {
        ...item,
        hasPlusOned: true,
        isAuthor: nextIsAuthor,
        plusOnesCount: match.plusOnesCount,
      };
    },
  });
}

/**
 * Clears viewer-specific `hasPlusOned` and `isAuthor` flags across public
 * activity caches in place and removes private itinerary queries so login,
 * logout, and account switches never flash stale ownership or reset scroll/waves.
 */
export function clearViewerActivityFlags(queryClient: QueryClient): void {
  patchActivityAcrossCaches(queryClient, {
    patch: (item) => (item.hasPlusOned || item.isAuthor ? { ...item, hasPlusOned: false, isAuthor: false } : item),
  });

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

  patchActivityAcrossCaches(queryClient, {
    activityId,
    patch: (item) =>
      item.id === activityId
        ? {
            ...item,
            hasPlusOned: !wasPlusOned,
            plusOnesCount: wasPlusOned ? Math.max(0, item.plusOnesCount - 1) : item.plusOnesCount + 1,
          }
        : item,
  });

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

/**
 * Replaces an edited activity in-place across feed, map pins, detail, and itinerary caches
 * so cleared optional fields and updated metadata reflect immediately before background invalidation.
 */
export function syncUpdatedActivityToCaches(
  queryClient: QueryClient,
  updated: Activity,
  viewerKey: ViewerKey,
  userDate: string,
): void {
  queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: ACTIVITIES_FEED_PREFIX_KEY }, (prev) => {
    if (!prev) {
      return prev;
    }
    let changed = false;
    const nextPages = prev.pages.map((page) => {
      let pageChanged = false;
      const nextActivities = page.activities.map((activity) => {
        if (activity.id !== updated.id) {
          return activity;
        }
        pageChanged = true;
        changed = true;
        return updated.slot !== undefined || activity.slot === undefined
          ? updated
          : { ...updated, slot: activity.slot };
      });
      return pageChanged ? { ...page, activities: nextActivities } : page;
    });
    return changed ? { ...prev, pages: nextPages } : prev;
  });

  queryClient.setQueriesData<GetActivitiesMapResponse>({ queryKey: ACTIVITIES_MAP_PREFIX_KEY }, (prev) => {
    if (!prev || prev.mode !== ActivityMapMode.PINS) {
      return prev;
    }
    if (!prev.pins.some((pin) => pin.id === updated.id)) {
      return prev;
    }
    if (!hasValidCoordinates(updated)) {
      return removeActivityFromMap(prev, updated.id);
    }
    const nextPin: MapPinItem = updated;
    return { ...prev, pins: prev.pins.map((pin) => (pin.id === updated.id ? nextPin : pin)) };
  });

  queryClient.setQueryData<Activity>(buildActivityDetailQueryKey(updated.id), (prev) => {
    if (!prev) {
      return prev;
    }
    return updated.slot !== undefined || prev.slot === undefined ? updated : { ...updated, slot: prev.slot };
  });

  queryClient.setQueryData<GetMyTonightActivitiesResponse>(buildMyTonightQueryKey(viewerKey, userDate), (prev) =>
    prev ? upsertActivityInItinerary(prev, updated) : prev,
  );
}
