import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ActivityCategory, FeedTimeWindow, GetActivitiesMapResponse, MapBounds, ScopeFilter } from '#shared/types';
import { serializeCategoryFilter } from '#shared/schemas/common';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { resolveLoadError } from '#shared/utils/queryError';
import { activitiesApi } from '../services/activitiesApi';
import { buildActivitiesMapQueryKey, type ViewerKey } from '../utils/activityCache';

const ACTIVITIES_MAP_CANCEL_GROUP = 'activities:map';

export interface ActivitiesMapFilterInput {
  scope: ScopeFilter;
  city: string;
  region: string;
  categories: readonly ActivityCategory[];
  timeWindow?: FeedTimeWindow;
  q: string;
  past: boolean;
}

export interface UseActivitiesMapParams {
  viewerKey: ViewerKey;
  authLoading: boolean;
  filters: ActivitiesMapFilterInput;
  bounds?: MapBounds;
  zoom?: number;
  enabled?: boolean;
}

/**
 * Private domain state hook owning viewport-scoped spatial map queries.
 * Fetches hex-grid metadata when matching plans exceed the pin cap and
 * switches to lightweight pins once zoomed into <= MAX_MAP_PINS.
 */
export function useActivitiesMap({
  viewerKey,
  authLoading,
  filters,
  bounds,
  zoom,
  enabled = true,
}: UseActivitiesMapParams) {
  const userDate = getUserTonightDate();
  const trimmedSearch = filters.q.trim() || undefined;

  const queryKey = useMemo(
    () =>
      buildActivitiesMapQueryKey(viewerKey, {
        scope: filters.scope,
        city: filters.city,
        region: filters.region,
        categories: filters.categories,
        timeWindow: filters.timeWindow,
        userDate,
        q: trimmedSearch,
        includePast: Boolean(filters.past),
        bounds,
        zoom,
      }),
    [
      viewerKey,
      filters.scope,
      filters.city,
      filters.region,
      filters.categories,
      filters.timeWindow,
      userDate,
      trimmedSearch,
      filters.past,
      bounds,
      zoom,
    ],
  );

  const canQuery = enabled && !authLoading && bounds !== undefined && zoom !== undefined;

  const mapQuery = useQuery<GetActivitiesMapResponse, Error>({
    queryKey,
    enabled: canQuery,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    queryFn: async () => {
      if (!bounds || zoom === undefined) {
        throw new Error('Map viewport bounds are required');
      }

      const res = await activitiesApi.getActivitiesMap(
        {
          north: bounds.north,
          south: bounds.south,
          east: bounds.east,
          west: bounds.west,
          zoom,
          scope: filters.scope,
          city: filters.city,
          region: filters.region,
          category: serializeCategoryFilter(filters.categories),
          timeWindow: filters.timeWindow !== FeedTimeWindow.ALL ? filters.timeWindow : undefined,
          userDate,
          q: trimmedSearch,
          includePast: filters.past ? true : undefined,
        },
        ACTIVITIES_MAP_CANCEL_GROUP,
      );

      if (!res.ok) {
        throw res.error;
      }

      return res.data;
    },
  });

  return {
    data: mapQuery.data,
    loading: mapQuery.isPending && !mapQuery.data,
    isFetching: mapQuery.isFetching,
    loadError: resolveLoadError(mapQuery, 'Could not load map plans'),
    refetch: mapQuery.refetch,
  };
}
