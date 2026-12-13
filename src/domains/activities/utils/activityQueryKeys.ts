import type { InfiniteData } from '@tanstack/react-query';
import {
  FeedTimeWindow,
  PlanScope,
  ScopeFilter,
  type Activity,
  type ActivityCategory,
  type FeedSortOrder,
  type GetActivitiesResponse,
  type MapBounds,
} from '#shared/types';
import { parseCategoryFilterList, serializeCategoryFilter } from '#shared/schemas/common';
import { matchesTimeWindow } from '#shared/utils/activity';
import { hasValidCoordinates } from '#shared/utils/geo';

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

export interface ActivitiesFeedQueryKeyParams {
  readonly scope: ScopeFilter;
  readonly city: string;
  readonly region: string;
  readonly category: string;
  readonly timeWindow: FeedTimeWindow;
  readonly sort: FeedSortOrder;
  readonly userDate: string;
  readonly q: string;
  readonly includePast: boolean;
  readonly unpinned: boolean;
  readonly bounds: string;
  readonly pageSize: number;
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

export function buildActivitiesFeedQueryKey(
  filters: ActivitiesFeedQueryFilters,
): readonly ['activities', 'feed', ActivitiesFeedQueryKeyParams] {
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

export function buildMyTonightQueryKey(viewerKey: ViewerKey, userDate: string) {
  return [...MY_TONIGHT_PREFIX_KEY, viewerKey, userDate] as const;
}

export function buildActivityDetailQueryKey(activityId: number) {
  return [...ACTIVITIES_DETAIL_PREFIX_KEY, activityId] as const;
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

/**
 * Checks whether a newly created activity matches the serialized filter tuple stored
 * at `queryKey[2]` of a cached feed query.
 */
export function matchesFeedQueryFilters(
  activity: Activity,
  filters: ActivitiesFeedQueryKeyParams | undefined,
): boolean {
  if (!filters) {
    return false;
  }
  if (filters.scope === ScopeFilter.HOME && activity.scope !== PlanScope.HOME) {
    return false;
  }
  if (
    (filters.scope === ScopeFilter.CITY || filters.scope === ScopeFilter.WORLDWIDE) &&
    activity.scope === PlanScope.HOME
  ) {
    return false;
  }
  if (
    filters.scope === ScopeFilter.CITY &&
    filters.city &&
    (activity.city ?? '').toLowerCase() !== filters.city.toLowerCase()
  ) {
    return false;
  }
  if (
    filters.scope === ScopeFilter.CITY &&
    filters.region &&
    activity.region &&
    activity.region.toLowerCase() !== filters.region.toLowerCase()
  ) {
    return false;
  }
  if (filters.userDate && activity.date && activity.date !== filters.userDate) {
    return false;
  }
  const activeCategories = parseCategoryFilterList(filters.category);
  if (activeCategories.length > 0 && !activeCategories.includes(activity.category)) {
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
