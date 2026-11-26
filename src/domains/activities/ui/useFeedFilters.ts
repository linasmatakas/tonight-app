import { useCallback, useMemo } from 'react';
import {
  useNavigate,
  useRouterState,
  useSearch,
} from '@tanstack/react-router';
import { getCategoriesForScope } from '#shared/data/categories';
import type {
  FeedFilterFormValues,
  FeedSearchParams,
} from '#shared/schemas/routes';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';
import {
  ALL_FILTER,
  type CategoryFilter,
  FeedSortOrder,
  FeedViewMode,
  ScopeFilter,
  StorageKey,
} from '#shared/types';
import { buildCleanFeedSearch } from '../utils/activityRoutes';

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
 * Router-backed feed query hook using TanStack Router search params as the
 * single source of truth, with `localStorage` fallback for fresh `/` visits.
 */
export function useFeedFilters() {
  const search = useSearch({ strict: false }) as FeedSearchParams;
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const scope =
    search.scope ?? getStorageItem(StorageKey.FILTER_SCOPE) ?? ScopeFilter.CITY;
  const category = resolveInitialCategory(search, scope);
  const sort = search.sort ?? FeedSortOrder.TRENDING;
  const q = search.q ?? '';
  const past = Boolean(search.past);
  const view = search.view ?? FeedViewMode.GRID;

  const filters: FeedFilterFormValues = useMemo(
    () => ({ scope, category, sort, q, past, view }),
    [scope, category, sort, q, past, view]
  );

  const updateFilters = useCallback(
    (patch: Partial<FeedFilterFormValues>) => {
      if (patch.scope !== undefined) {
        setStorageItem(StorageKey.FILTER_SCOPE, patch.scope);
      }
      if (patch.category !== undefined) {
        setStorageItem(StorageKey.FILTER_CATEGORY, patch.category);
      }

      void navigate({
        to: pathname,
        search: buildCleanFeedSearch({
          ...filters,
          ...patch,
        }),
        replace: true,
      });
    },
    [filters, navigate, pathname]
  );

  const setScope = useCallback(
    (nextScope: ScopeFilter) => updateFilters({ scope: nextScope }),
    [updateFilters]
  );

  return {
    ...filters,
    filters,
    updateFilters,
    setScope,
  };
}
