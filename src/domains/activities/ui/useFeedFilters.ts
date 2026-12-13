import { useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useRouterState, useSearch } from '@tanstack/react-router';
import { useAuth } from '#domains/auth';
import { getCategoriesForScope } from '#shared/data/categories';
import { parseCategoryFilterList, serializeCategoryFilter } from '#shared/schemas/common';
import type { FeedFilterFormValues, FeedSearchParams } from '#shared/schemas/routes';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';
import {
  ALL_FILTER,
  FeedSortOrder,
  FeedTimeWindow,
  FeedViewMode,
  type MapBounds,
  ScopeFilter,
  StorageKey,
} from '#shared/types';
import { formatMapBoundsParam, parseMapBoundsParam } from '#shared/utils/geo';
import { buildCleanFeedSearch } from '../utils/activityRoutes';

/**
 * Latched initial default scope once boot auth hydration settles so signing in
 * while browsing Worldwide or At Home preserves the active filter instead of
 * yanking the user into City scope.
 */
let settledDefaultScope: ScopeFilter | undefined;

function resolveInitialScope(canUseCityScope: boolean): ScopeFilter {
  const stored = getStorageItem(StorageKey.FILTER_SCOPE);
  if (stored === ScopeFilter.CITY && !canUseCityScope) {
    return ScopeFilter.WORLDWIDE;
  }
  return stored ?? (canUseCityScope ? ScopeFilter.CITY : ScopeFilter.WORLDWIDE);
}

/**
 * Router-backed feed query hook using TanStack Router search params as the
 * single source of truth, with `localStorage` fallback for fresh `/` visits.
 * Guests browse `Worldwide` or `At Home` rather than `City` scope, signed-in
 * members always have a verified city, and login preserves the active filter.
 */
export function useFeedFilters() {
  const search = useSearch({ strict: false }) as FeedSearchParams;
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const authLoading = useAuth((s) => s.loading);
  const isAuthenticated = useAuth((s) => Boolean(s.user));

  const canUseCityScope = authLoading || isAuthenticated;
  const fallbackScope = settledDefaultScope ?? resolveInitialScope(canUseCityScope);
  const rawScope = search.scope ?? fallbackScope;
  const scope = rawScope === ScopeFilter.CITY && !canUseCityScope ? ScopeFilter.WORLDWIDE : rawScope;

  useEffect(() => {
    if (!authLoading && settledDefaultScope === undefined) {
      settledDefaultScope = resolveInitialScope(isAuthenticated);
    }
  }, [authLoading, isAuthenticated]);

  const categoryKey = useMemo(() => {
    const validIds = new Set(getCategoriesForScope(scope).map((c) => c.id));
    if (search.category !== undefined) {
      return serializeCategoryFilter(parseCategoryFilterList(search.category).filter((id) => validIds.has(id)));
    }
    if (search.scope !== undefined) {
      return ALL_FILTER;
    }
    const stored = getStorageItem(StorageKey.FILTER_CATEGORY);
    return serializeCategoryFilter(parseCategoryFilterList(stored).filter((id) => validIds.has(id)));
  }, [scope, search.category, search.scope]);

  const categories = useMemo(() => parseCategoryFilterList(categoryKey), [categoryKey]);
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
    () => ({ scope, categories, timeWindow, sort, q, past, unpinned, view }),
    [scope, categories, timeWindow, sort, q, past, unpinned, view],
  );

  // Clean up stale City scope, viewport bounds, and latched default when logging out
  useEffect(() => {
    if (authLoading || isAuthenticated) {
      return;
    }
    const wasCityScope = search.scope === ScopeFilter.CITY || settledDefaultScope === ScopeFilter.CITY;
    if (settledDefaultScope === ScopeFilter.CITY) {
      settledDefaultScope = ScopeFilter.WORLDWIDE;
    }
    if (wasCityScope && (search.scope === ScopeFilter.CITY || Boolean(search.bounds) || Boolean(search.unpinned))) {
      void navigate({
        to: pathname,
        search: buildCleanFeedSearch({
          ...filters,
          scope: ScopeFilter.WORLDWIDE,
          unpinned: false,
          bounds: undefined,
        }),
        replace: true,
        resetScroll: false,
      });
    }
  }, [authLoading, isAuthenticated, search.scope, search.bounds, search.unpinned, filters, navigate, pathname]);

  const updateFilters = useCallback(
    (patch: Partial<FeedFilterFormValues>) => {
      const nextScope = patch.scope ?? scope;
      const requestedView = patch.view ?? view;
      const nextView =
        nextScope === ScopeFilter.HOME && requestedView === FeedViewMode.MAP ? FeedViewMode.GRID : requestedView;
      const nextUnpinned =
        nextView === FeedViewMode.MAP || nextScope === ScopeFilter.HOME ? false : (patch.unpinned ?? unpinned);

      if (patch.scope !== undefined) {
        settledDefaultScope = patch.scope;
        setStorageItem(StorageKey.FILTER_SCOPE, patch.scope);
      }
      if (patch.categories !== undefined) {
        setStorageItem(StorageKey.FILTER_CATEGORY, [...patch.categories]);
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
