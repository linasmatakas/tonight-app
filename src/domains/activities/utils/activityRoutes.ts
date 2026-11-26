import {
  ALL_FILTER,
  type CategoryFilter,
  FeedSortOrder,
  FeedViewMode,
  ScopeFilter,
} from '#shared/types';

export const ActivitiesRoutePath = {
  DETAIL: '/activities/$activityId',
} as const;

export type ActivitiesRoutePath =
  (typeof ActivitiesRoutePath)[keyof typeof ActivitiesRoutePath];

export interface FeedFilterUrlInput {
  scope: ScopeFilter;
  category: CategoryFilter;
  sort: FeedSortOrder;
  q: string;
  past: boolean;
  view: FeedViewMode;
}

export interface CleanFeedSearch {
  scope?: ScopeFilter;
  category?: CategoryFilter;
  sort?: FeedSortOrder;
  q?: string;
  past?: boolean;
  view?: FeedViewMode;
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
  return {
    scope: input.scope !== ScopeFilter.CITY ? input.scope : undefined,
    category: input.category !== ALL_FILTER ? input.category : undefined,
    sort: input.sort !== FeedSortOrder.TRENDING ? input.sort : undefined,
    q: trimmedQuery.length > 0 ? trimmedQuery : undefined,
    past: input.past ? true : undefined,
    view: input.view !== FeedViewMode.GRID ? input.view : undefined,
  };
}
