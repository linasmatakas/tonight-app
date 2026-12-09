import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ActivityCategory, FeedSortOrder, FeedTimeWindow, GetActivitiesResponse, ScopeFilter } from '#shared/types';
import { serializeCategoryFilter } from '#shared/schemas/common';
import { getTimeUntilLocalCutoff, getUserTonightDate } from '#shared/utils/tonightCycle';
import { resolveLoadError } from '#shared/utils/queryError';
import { err, ok, type Result } from '#shared/utils/result';
import { extractErrorMessage } from '#shared/services/apiClient';
import { activitiesApi } from '../services/activitiesApi';
import { FEED_WAVE_PAGE_SIZE } from '../utils/feedWaveConfig';
import {
  buildActivitiesFeedQueryKey,
  flattenFeedPages,
  type ActivitiesFeedInfiniteData,
  type ViewerKey,
} from '../utils/activityCache';

const ACTIVITIES_FEED_CANCEL_GROUP = 'activities:feed';

export interface ActivitiesFeedFilterInput {
  scope: ScopeFilter;
  city: string;
  region: string;
  categories: readonly ActivityCategory[];
  timeWindow: FeedTimeWindow;
  sort: FeedSortOrder;
  q: string;
  past: boolean;
  unpinned: boolean;
  bounds?: string;
}

function useFeedQueryKey(
  viewerKey: ViewerKey,
  userDate: string,
  filters: ActivitiesFeedFilterInput,
  pageSize?: number,
) {
  const trimmedSearch = filters.q.trim() || undefined;
  return useMemo(
    () =>
      buildActivitiesFeedQueryKey(viewerKey, {
        scope: filters.scope,
        city: filters.city,
        region: filters.region,
        categories: filters.categories,
        timeWindow: filters.timeWindow,
        sort: filters.sort,
        userDate,
        q: trimmedSearch,
        includePast: Boolean(filters.past),
        unpinned: Boolean(filters.unpinned),
        bounds: filters.unpinned ? filters.bounds : undefined,
        pageSize,
      }),
    [
      viewerKey,
      filters.scope,
      filters.city,
      filters.region,
      filters.categories,
      filters.timeWindow,
      filters.sort,
      userDate,
      trimmedSearch,
      filters.past,
      filters.unpinned,
      filters.bounds,
      pageSize,
    ],
  );
}

export interface UseActivitiesFeedParams {
  viewerKey: ViewerKey;
  authLoading: boolean;
  filters: ActivitiesFeedFilterInput;
  /** Disables feed fetching while another view (e.g. spatial map) owns data loading. */
  enabled?: boolean;
  /** When true (Grid view), loads waves via keyset cursor pagination. */
  paginated?: boolean;
  /** Wave size used when `paginated` is true (defaults to `FEED_WAVE_PAGE_SIZE`). */
  pageSize?: number;
}

/**
 * Private domain state hook owning the filtered city/home activities feed query
 * with keyset cursor pagination for wave-based infinite scrolling.
 */
export function useActivitiesFeed({
  viewerKey,
  authLoading,
  filters,
  enabled = true,
  paginated = true,
  pageSize: requestedPageSize = FEED_WAVE_PAGE_SIZE,
}: UseActivitiesFeedParams) {
  const userDate = getUserTonightDate();
  const trimmedSearch = filters.q.trim() || undefined;
  const pageSize = paginated ? requestedPageSize : undefined;
  const feedQueryKey = useFeedQueryKey(viewerKey, userDate, filters, pageSize);
  const canonicalFilterKey = useFeedQueryKey(viewerKey, userDate, filters, undefined);
  const feedContextKey = useMemo(() => JSON.stringify(canonicalFilterKey), [canonicalFilterKey]);

  const feedQuery = useInfiniteQuery<
    GetActivitiesResponse,
    Error,
    ActivitiesFeedInfiniteData,
    ReturnType<typeof buildActivitiesFeedQueryKey>,
    string | undefined
  >({
    queryKey: feedQueryKey,
    enabled: enabled && !authLoading,
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => {
      const res = await activitiesApi.getActivities(
        {
          scope: filters.scope,
          city: filters.city,
          region: filters.region,
          category: serializeCategoryFilter(filters.categories),
          timeWindow: filters.timeWindow !== FeedTimeWindow.ALL ? filters.timeWindow : undefined,
          sort: filters.sort,
          userDate,
          q: trimmedSearch,
          includePast: filters.past ? true : undefined,
          unpinned: filters.unpinned ? true : undefined,
          bounds: filters.unpinned ? filters.bounds : undefined,
          limit: pageSize,
          cursor: pageParam,
        },
        pageParam === undefined ? ACTIVITIES_FEED_CANCEL_GROUP : undefined,
      );

      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
  });

  const activities = useMemo(() => flattenFeedPages(feedQuery.data), [feedQuery.data]);
  const pages = feedQuery.data?.pages;
  const latestPage = pages && pages.length > 0 ? pages[pages.length - 1] : undefined;
  const firstPage = pages && pages.length > 0 ? pages[0] : undefined;

  const totalCount = useMemo(() => {
    const serverTotal = latestPage?.totalCount ?? firstPage?.totalCount;
    return typeof serverTotal === 'number' ? Math.max(serverTotal, activities.length) : activities.length;
  }, [latestPage?.totalCount, firstPage?.totalCount, activities.length]);

  const loading = authLoading || feedQuery.isPending;
  const loadError = !feedQuery.data
    ? resolveLoadError(feedQuery, 'Could not load tonight’s plans.', !authLoading)
    : undefined;
  const fetchNextPageError = feedQuery.isFetchNextPageError
    ? extractErrorMessage(feedQuery.error, 'Could not load the next wave of plans.')
    : undefined;
  const activeTonightDate = latestPage?.activeTonightDate ?? firstPage?.activeTonightDate ?? userDate;
  const cutoffHoursRemaining =
    typeof latestPage?.cutoffHoursRemaining === 'number'
      ? latestPage.cutoffHoursRemaining
      : typeof firstPage?.cutoffHoursRemaining === 'number'
        ? firstPage.cutoffHoursRemaining
        : getTimeUntilLocalCutoff().hours;

  const { fetchNextPage: runFetchNextPage } = feedQuery;
  const isFetchingNextPageRef = useRef(feedQuery.isFetchingNextPage);

  useEffect(() => {
    isFetchingNextPageRef.current = feedQuery.isFetchingNextPage;
  }, [feedQuery.isFetchingNextPage]);

  const fetchNextPage = useCallback(async (): Promise<Result<void, string>> => {
    const result = await runFetchNextPage({ cancelRefetch: !isFetchingNextPageRef.current });
    if (result.isFetchNextPageError) {
      return err(extractErrorMessage(result.error, 'Could not load the next wave of plans.'));
    }
    return ok(undefined);
  }, [runFetchNextPage]);

  return {
    feedContextKey,
    activities,
    totalCount,
    loadedWavesCount: pages?.length ?? 0,
    pageSize: requestedPageSize,
    hasNextPage: Boolean(feedQuery.hasNextPage),
    isFetchingNextPage: feedQuery.isFetchingNextPage,
    fetchNextPage,
    fetchNextPageError,
    loading,
    isFetching: feedQuery.isFetching,
    loadError,
    refetch: feedQuery.refetch,
    activeTonightDate,
    cutoffHoursRemaining,
  };
}
