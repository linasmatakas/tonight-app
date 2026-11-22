import { useCallback } from 'react';
import {
  useNavigate,
  useRouterState,
  useSearch,
} from '@tanstack/react-router';
import { getCategoriesForScope } from '#shared/data/categories';
import type { FeedSearchParams } from '#shared/schemas/routes';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';
import {
  ALL_FILTER,
  type CategoryFilter,
  FeedSortOrder,
  ScopeFilter,
  StorageKey,
} from '#shared/types';
import { buildCleanFeedSearch } from '../utils/activityRoutes';

export interface FeedFiltersPatch {
  scope?: ScopeFilter;
  selectedCategory?: CategoryFilter;
  sortOrder?: FeedSortOrder;
  searchQuery?: string;
  includePast?: boolean;
}

function resolveInitialCategory(
  search: FeedSearchParams,
  scope: ScopeFilter
): CategoryFilter {
  if (search.category !== undefined) {
    return search.category;
  }
  if (search.scope !== undefined) {
    return ALL_FILTER;
  }
  const stored = getStorageItem(StorageKey.FILTER_CATEGORY);
  if (!stored || stored === ALL_FILTER) {
    return ALL_FILTER;
  }
  return getCategoriesForScope(scope).some((c) => c.id === stored)
    ? stored
    : ALL_FILTER;
}

/**
 * Router-backed feed filter hook using TanStack Router search params as the
 * single source of truth, with `localStorage` fallback for fresh `/` visits.
 */
export function useFeedFilters() {
  const search = useSearch({ strict: false }) as FeedSearchParams;
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const scope =
    search.scope ?? getStorageItem(StorageKey.FILTER_SCOPE) ?? ScopeFilter.CITY;
  const selectedCategory = resolveInitialCategory(search, scope);
  const sortOrder = search.sort ?? FeedSortOrder.TRENDING;
  const searchQuery = search.q ?? '';
  const includePast = Boolean(search.past);

  const updateFilters = useCallback(
    (patch: FeedFiltersPatch) => {
      if (patch.scope !== undefined) {
        setStorageItem(StorageKey.FILTER_SCOPE, patch.scope);
      }
      if (patch.selectedCategory !== undefined) {
        setStorageItem(StorageKey.FILTER_CATEGORY, patch.selectedCategory);
      }

      void navigate({
        to: pathname,
        search: buildCleanFeedSearch({
          scope: patch.scope ?? scope,
          selectedCategory: patch.selectedCategory ?? selectedCategory,
          sortOrder: patch.sortOrder ?? sortOrder,
          searchQuery: patch.searchQuery ?? searchQuery,
          includePast: patch.includePast ?? includePast,
        }),
        replace: true,
      });
    },
    [
      scope,
      selectedCategory,
      sortOrder,
      searchQuery,
      includePast,
      navigate,
      pathname,
    ]
  );

  const setScope = useCallback(
    (nextScope: ScopeFilter) => updateFilters({ scope: nextScope }),
    [updateFilters]
  );
  const setSelectedCategory = useCallback(
    (nextCategory: CategoryFilter) =>
      updateFilters({ selectedCategory: nextCategory }),
    [updateFilters]
  );
  const setSortOrder = useCallback(
    (nextSortOrder: FeedSortOrder) =>
      updateFilters({ sortOrder: nextSortOrder }),
    [updateFilters]
  );
  const setSearchQuery = useCallback(
    (nextSearchQuery: string) =>
      updateFilters({ searchQuery: nextSearchQuery }),
    [updateFilters]
  );
  const setIncludePast = useCallback(
    (nextIncludePast: boolean) =>
      updateFilters({ includePast: nextIncludePast }),
    [updateFilters]
  );

  return {
    scope,
    selectedCategory,
    sortOrder,
    searchQuery,
    includePast,
    updateFilters,
    setScope,
    setSelectedCategory,
    setSortOrder,
    setSearchQuery,
    setIncludePast,
  };
}
