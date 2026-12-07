import { useCallback, useMemo } from 'react';
import { useNavigate, useRouterState, useSearch } from '@tanstack/react-router';
import { getCategoriesForScope } from '#shared/data/categories';
import type { FeedFilterFormValues, FeedSearchParams } from '#shared/schemas/routes';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';
import {
  ALL_FILTER,
  type CategoryFilter,
  FeedSortOrder,
  FeedTimeWindow,
  FeedViewMode,
  type MapBounds,
  ScopeFilter,
  StorageKey,
} from '#shared/types';
import { formatMapBoundsParam, parseMapBoundsParam } from '#shared/utils/geo';
import { buildCleanFeedSearch } from '../utils/activityRoutes';

function resolveInitialCategory(search: FeedSearchParams, scope: ScopeFilter): CategoryFilter {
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
  return getCategoriesForScope(scope).some((c) => c.id === stored) ? stored : ALL_FILTER;
}

/**
 * Router-backed feed query hook using TanStack Router search params as the
 * single source of truth, with `localStorage` fallback for fresh `/` visits.
 */
export function useFeedFilters() {
  const search = useSearch({ strict: false }) as FeedSearchParams;
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const scope = search.scope ?? getStorageItem(StorageKey.FILTER_SCOPE) ?? ScopeFilter.CITY;
  const category = resolveInitialCategory(search, scope);
  const timeWindow = search.timeWindow ?? FeedTimeWindow.ALL;
  const sort = search.sort ?? FeedSortOrder.TRENDING;
  const q = search.q ?? '';
  const past = Boolean(search.past);
  const rawView = search.view ?? FeedViewMode.GRID;
  const view = scope === ScopeFilter.HOME && rawView === FeedViewMode.MAP ? FeedViewMode.GRID : rawView;
  const unpinned = view !== FeedViewMode.MAP && scope !== ScopeFilter.HOME && Boolean(search.unpinned);
  const boundsParam = search.bounds;
  const mapBounds = useMemo(() => parseMapBoundsParam(boundsParam), [boundsParam]);

  const filters: FeedFilterFormValues = useMemo(
    () => ({ scope, category, timeWindow, sort, q, past, unpinned, view }),
    [scope, category, timeWindow, sort, q, past, unpinned, view],
  );

  const updateFilters = useCallback(
    (patch: Partial<FeedFilterFormValues>) => {
      const nextScope = patch.scope ?? scope;
      const requestedView = patch.view ?? view;
      const nextView =
        nextScope === ScopeFilter.HOME && requestedView === FeedViewMode.MAP ? FeedViewMode.GRID : requestedView;
      const nextUnpinned =
        nextView === FeedViewMode.MAP || nextScope === ScopeFilter.HOME ? false : (patch.unpinned ?? unpinned);

      if (patch.scope !== undefined) {
        setStorageItem(StorageKey.FILTER_SCOPE, patch.scope);
      }
      if (patch.category !== undefined) {
        setStorageItem(StorageKey.FILTER_CATEGORY, patch.category);
      }

      const scopeChanged = patch.scope !== undefined && patch.scope !== scope;
      const keepBounds = !scopeChanged && (nextView === FeedViewMode.MAP || nextUnpinned);
      const nextBounds = keepBounds ? boundsParam : undefined;

      void navigate({
        to: pathname,
        search: buildCleanFeedSearch({
          ...filters,
          ...patch,
          scope: nextScope,
          unpinned: nextUnpinned,
          view: nextView,
          bounds: nextBounds,
        }),
        replace: true,
        resetScroll: false,
      });
    },
    [filters, scope, unpinned, view, boundsParam, navigate, pathname],
  );

  const setScope = useCallback((nextScope: ScopeFilter) => updateFilters({ scope: nextScope }), [updateFilters]);

  const setMapBounds = useCallback(
    (nextBounds: MapBounds | undefined) => {
      const formatted = nextBounds ? formatMapBoundsParam(nextBounds) : undefined;
      if (formatted === boundsParam) {
        return;
      }

      void navigate({
        to: pathname,
        search: buildCleanFeedSearch({
          ...filters,
          bounds: formatted,
        }),
        replace: true,
        resetScroll: false,
      });
    },
    [boundsParam, filters, navigate, pathname],
  );

  return {
    ...filters,
    filters,
    mapBounds,
    mapBoundsParam: boundsParam,
    updateFilters,
    setScope,
    setMapBounds,
  };
}
