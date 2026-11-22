import {
  ALL_FILTER,
  type CategoryFilter,
  FeedSortOrder,
  ScopeFilter,
} from '#shared/types';

export const ActivitiesRoutePath = {
  DETAIL: '/activities/$activityId',
} as const;

export type ActivitiesRoutePath =
  (typeof ActivitiesRoutePath)[keyof typeof ActivitiesRoutePath];

export interface FeedFilterUrlInput {
  scope: ScopeFilter;
  selectedCategory: CategoryFilter;
  sortOrder: FeedSortOrder;
  searchQuery: string;
  includePast: boolean;
}

export interface CleanFeedSearch {
  scope?: ScopeFilter;
  category?: CategoryFilter;
  sort?: FeedSortOrder;
  q?: string;
  past?: boolean;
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
  const trimmedQuery = input.searchQuery.trim();
  return {
    scope: input.scope !== ScopeFilter.CITY ? input.scope : undefined,
    category: input.selectedCategory !== ALL_FILTER ? input.selectedCategory : undefined,
    sort: input.sortOrder !== FeedSortOrder.TRENDING ? input.sortOrder : undefined,
    q: trimmedQuery.length > 0 ? trimmedQuery : undefined,
    past: input.includePast ? true : undefined,
  };
}
