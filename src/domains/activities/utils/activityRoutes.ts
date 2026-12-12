import { serializeCategoryFilter } from '#shared/schemas/common';
import {
  ALL_FILTER,
  type ActivityCategory,
  FeedSortOrder,
  FeedTimeWindow,
  FeedViewMode,
  ScopeFilter,
} from '#shared/types';

export const ActivitiesRoutePath = {
  DETAIL: '/activities/$activityId',
} as const;

export type ActivitiesRoutePath = (typeof ActivitiesRoutePath)[keyof typeof ActivitiesRoutePath];

export interface FeedFilterUrlInput {
  scope: ScopeFilter;
  categories: readonly ActivityCategory[];
  timeWindow: FeedTimeWindow;
  sort: FeedSortOrder;
  q: string;
  past: boolean;
  unpinned: boolean;
  view: FeedViewMode;
  bounds?: string;
}

export interface CleanFeedSearch {
  scope?: ScopeFilter;
  category?: string;
  timeWindow?: FeedTimeWindow;
  sort?: FeedSortOrder;
  q?: string;
  past?: boolean;
  unpinned?: boolean;
  view?: FeedViewMode;
  bounds?: string;
}

/**
 * Builds the canonical relative path for a deep-linked activity modal.
 */
function buildActivityPath(id: number | string): string {
  return `/activities/${encodeURIComponent(String(id))}`;
}

/**
 * Builds an absolute shareable URL for a specific activity, safely guarded for SSR/tests.
 */
export function buildActivityShareUrl(id: number | string): string {
  const path = buildActivityPath(id);
  if (typeof window === 'undefined' || !window.location?.origin) {
    return path;
  }
  return `${window.location.origin}${path}`;
}

/**
 * Normalizes feed filter state into clean URL search params by omitting default values.
 */
export function buildCleanFeedSearch(input: FeedFilterUrlInput): CleanFeedSearch {
  const trimmedQuery = input.q.trim();
  const isMapView = input.view === FeedViewMode.MAP && input.scope !== ScopeFilter.HOME;
  const isUnpinnedOnly = !isMapView && input.scope !== ScopeFilter.HOME && input.unpinned;
  const serializedCategory = serializeCategoryFilter(input.categories);
  return {
    scope: input.scope !== ScopeFilter.WORLDWIDE ? input.scope : undefined,
    category: serializedCategory !== ALL_FILTER ? serializedCategory : undefined,
    timeWindow: input.timeWindow !== FeedTimeWindow.ALL ? input.timeWindow : undefined,
    sort: input.sort !== FeedSortOrder.TRENDING ? input.sort : undefined,
    q: trimmedQuery.length > 0 ? trimmedQuery : undefined,
    past: input.past ? true : undefined,
    unpinned: isUnpinnedOnly ? true : undefined,
    view: isMapView ? FeedViewMode.MAP : undefined,
    bounds: (isMapView || isUnpinnedOnly) && input.bounds ? input.bounds : undefined,
  };
}
