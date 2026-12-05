import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Activity, GetMyTonightActivitiesResponse } from '#shared/types';
import { ApiError } from '#shared/services/apiClient';
import { resolveLoadError } from '#shared/utils/queryError';
import { activitiesApi } from '../services/activitiesApi';
import {
  buildActivitiesFeedPrefixKey,
  buildActivityDetailQueryKey,
  flattenFeedPages,
  type ActivitiesFeedInfiniteData,
  type ViewerKey,
} from '../utils/activityCache';

export interface UseActivityDetailParams {
  activityId: number;
  viewerKey: ViewerKey;
  authLoading: boolean;
}

/**
 * Private domain state hook loading a single activity by ID for deep links,
 * seeded instantaneously from any already-fetched feed or itinerary cache.
 */
export function useActivityDetail({ activityId, viewerKey, authLoading }: UseActivityDetailParams) {
  const queryClient = useQueryClient();
  const isValidId = Number.isInteger(activityId) && activityId > 0;

  const detailQueryKey = useMemo(() => buildActivityDetailQueryKey(viewerKey, activityId), [viewerKey, activityId]);

  const query = useQuery<Activity>({
    queryKey: detailQueryKey,
    enabled: isValidId && !authLoading,
    initialData: () => {
      if (!isValidId) {
        return undefined;
      }

      const cachedFeeds = queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
        queryKey: buildActivitiesFeedPrefixKey(viewerKey),
      });
      for (const [, feedData] of cachedFeeds) {
        const match = flattenFeedPages(feedData).find((item) => item.id === activityId);
        if (match) {
          return match;
        }
      }

      const cachedItineraries = queryClient.getQueriesData<GetMyTonightActivitiesResponse>({
        queryKey: ['activities', 'my-tonight', viewerKey],
      });
      for (const [, itineraryData] of cachedItineraries) {
        const match = itineraryData?.activities.find((item) => item.id === activityId);
        if (match) {
          return match;
        }
      }

      return undefined;
    },
    initialDataUpdatedAt: () => 0,
    queryFn: async () => {
      const res = await activitiesApi.getActivityById(activityId);
      if (!res.ok) {
        throw res.error;
      }
      return res.data.activity;
    },
  });

  const isHttpNotFound = query.isError && query.error instanceof ApiError && query.error.status === 404;
  const isNotFound = !isValidId || isHttpNotFound;
  const loadError = isNotFound
    ? undefined
    : resolveLoadError(query, 'Could not load this tonight plan.', isValidId && !authLoading);

  return {
    activity: query.data,
    loading: isValidId && (authLoading || query.isPending),
    isFetching: isValidId && query.isFetching,
    isInvalidId: !isValidId,
    isNotFound,
    loadError,
    refetch: query.refetch,
  };
}
