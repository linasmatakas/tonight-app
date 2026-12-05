import { useCallback, useMemo, useRef } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AddActivityRequest,
  CategoryFilter,
  FeedSortOrder,
  GetActivitiesResponse,
  GetMyTonightActivitiesResponse,
  ScopeFilter,
  User,
} from '#shared/types';
import { getTimeUntilLocalCutoff, getUserTonightDate } from '#shared/utils/tonightCycle';
import { resolveLoadError } from '#shared/utils/queryError';
import { extractErrorMessage } from '#shared/services/apiClient';
import { activitiesApi } from '../services/activitiesApi';
import { FEED_WAVE_PAGE_SIZE_DESKTOP } from '../utils/feedWaveConfig';
import {
  MAX_TONIGHT_SLOTS,
  applyOptimisticPlusOneToFeed,
  applyServerPlusOneToFeed,
  buildActivitiesFeedPrefixKey,
  buildActivitiesFeedQueryKey,
  buildActivityDetailQueryKey,
  buildMyTonightQueryKey,
  flattenFeedPages,
  removeActivityFromItinerary,
  upsertActivityInItinerary,
  type ActivitiesFeedInfiniteData,
  type ViewerKey,
} from '../utils/activityCache';
import { ActivityMutationErrorCode, type AddActivityResult, type TogglePlusOneResult } from '../utils/activityFeedback';

const ACTIVITIES_FEED_CANCEL_GROUP = 'activities:feed';

export interface ActivitiesFeedFilterInput {
  scope: ScopeFilter;
  city: string;
  region: string;
  category: CategoryFilter;
  sort: FeedSortOrder;
  q: string;
  past: boolean;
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
        category: filters.category,
        sort: filters.sort,
        userDate,
        q: trimmedSearch,
        includePast: Boolean(filters.past),
        pageSize,
      }),
    [
      viewerKey,
      filters.scope,
      filters.city,
      filters.region,
      filters.category,
      filters.sort,
      userDate,
      trimmedSearch,
      filters.past,
      pageSize,
    ],
  );
}

export interface UseActivitiesFeedParams {
  viewerKey: ViewerKey;
  authLoading: boolean;
  filters: ActivitiesFeedFilterInput;
  /** When true (Grid view), loads waves via keyset cursor pagination; when false (Map view), loads all matching plans. */
  paginated?: boolean;
  /** Wave size used when `paginated` is true (defaults to desktop wave size). */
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
  paginated = true,
  pageSize: requestedPageSize = FEED_WAVE_PAGE_SIZE_DESKTOP,
}: UseActivitiesFeedParams) {
  const userDate = getUserTonightDate();
  const trimmedSearch = filters.q.trim() || undefined;
  const pageSize = paginated ? requestedPageSize : undefined;
  const feedQueryKey = useFeedQueryKey(viewerKey, userDate, filters, pageSize);

  const feedQuery = useInfiniteQuery<
    GetActivitiesResponse,
    Error,
    ActivitiesFeedInfiniteData,
    ReturnType<typeof buildActivitiesFeedQueryKey>,
    string | undefined
  >({
    queryKey: feedQueryKey,
    enabled: !authLoading,
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => {
      const res = await activitiesApi.getActivities(
        {
          scope: filters.scope,
          city: filters.city,
          region: filters.region,
          category: filters.category,
          sort: filters.sort,
          userDate,
          q: trimmedSearch,
          includePast: filters.past ? true : undefined,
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

  return {
    activities,
    totalCount,
    loadedWavesCount: pages?.length ?? 0,
    pageSize: requestedPageSize,
    hasNextPage: Boolean(feedQuery.hasNextPage),
    isFetchingNextPage: feedQuery.isFetchingNextPage,
    fetchNextPage: feedQuery.fetchNextPage,
    fetchNextPageError,
    loading,
    isFetching: feedQuery.isFetching,
    loadError,
    refetch: feedQuery.refetch,
    activeTonightDate,
    cutoffHoursRemaining,
  };
}

export interface UseActivityFeedMutationsParams {
  user?: User;
  token?: string;
  myTonightActivities: Activity[];
  addActivity: (payload: AddActivityRequest) => Promise<AddActivityResult>;
  refreshActivities: () => Promise<void>;
}

/**
 * Private domain mutations for interacting with feed items (+1 and adopting
 * an existing matching plan) standardized on TanStack useMutation with
 * per-activity in-flight deduplication.
 */
export function useActivityFeedMutations({
  user,
  token,
  myTonightActivities,
  addActivity,
  refreshActivities,
}: UseActivityFeedMutationsParams) {
  const queryClient = useQueryClient();
  const userDate = getUserTonightDate();
  const viewerKey = user?.id ?? 'guest';

  const feedPrefixKey = useMemo(() => buildActivitiesFeedPrefixKey(viewerKey), [viewerKey]);
  const myTonightQueryKey = useMemo(() => buildMyTonightQueryKey(viewerKey, userDate), [viewerKey, userDate]);

  const findActivityInFeedCaches = useCallback(
    (id: number): Activity | undefined => {
      const cachedFeeds = queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
        queryKey: feedPrefixKey,
      });
      for (const [, feedData] of cachedFeeds) {
        const match = flattenFeedPages(feedData).find((act) => act.id === id);
        if (match) {
          return match;
        }
      }
      return undefined;
    },
    [feedPrefixKey, queryClient],
  );

  const pendingPlusOneIdsRef = useRef<Set<number>>(new Set());

  const plusOneMutation = useMutation({
    mutationFn: async (id: number): Promise<TogglePlusOneResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'To prevent spam, only registered accounts can +1 activities.',
        };
      }

      const detailQueryKey = buildActivityDetailQueryKey(viewerKey, id);
      const cachedDetail = queryClient.getQueryData<Activity>(detailQueryKey);
      const targetActivity =
        findActivityInFeedCaches(id) ?? myTonightActivities.find((act) => act.id === id) ?? cachedDetail;

      if (targetActivity?.isExpired) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.PLAN_EXPIRED,
          error: 'This plan has ended and can no longer be joined.',
        };
      }

      const wasPlusOned = targetActivity ? Boolean(targetActivity.hasPlusOned) : false;

      if (!wasPlusOned && myTonightActivities.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error: 'Free up a slot in your itinerary to do this too.',
        };
      }

      const currentDate = getUserTonightDate();

      queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: feedPrefixKey }, (prev) =>
        applyOptimisticPlusOneToFeed(prev, id, wasPlusOned),
      );
      queryClient.setQueryData<Activity>(detailQueryKey, (prev) =>
        prev
          ? {
              ...prev,
              hasPlusOned: !wasPlusOned,
              plusOnesCount: wasPlusOned ? Math.max(0, prev.plusOnesCount - 1) : prev.plusOnesCount + 1,
            }
          : prev,
      );

      if (targetActivity) {
        queryClient.setQueryData<GetMyTonightActivitiesResponse>(myTonightQueryKey, (prev) =>
          !wasPlusOned
            ? upsertActivityInItinerary(prev, {
                ...targetActivity,
                hasPlusOned: true,
              })
            : removeActivityFromItinerary(prev, id),
        );
      }

      const plusRes = await activitiesApi.togglePlusOne(id, currentDate);

      if (!plusRes.ok) {
        await refreshActivities();
        await queryClient.invalidateQueries({ queryKey: detailQueryKey });
        return {
          ok: false,
          code: ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(plusRes.error, 'Failed to update plan'),
        };
      }

      const { plusOnesCount, hasPlusOned } = plusRes.data;
      queryClient.setQueriesData<ActivitiesFeedInfiniteData>({ queryKey: feedPrefixKey }, (prev) =>
        applyServerPlusOneToFeed(prev, id, plusOnesCount, hasPlusOned),
      );
      queryClient.setQueryData<Activity>(detailQueryKey, (prev) =>
        prev
          ? {
              ...prev,
              plusOnesCount,
              hasPlusOned,
            }
          : prev,
      );
      await queryClient.invalidateQueries({ queryKey: myTonightQueryKey });

      return { ok: true, joined: hasPlusOned };
    },
    onSettled: (_data, _error, id) => {
      pendingPlusOneIdsRef.current.delete(id);
    },
  });

  const adoptIdeaMutation = useMutation({
    mutationFn: async ({ activity, slot }: { activity: Activity; slot?: number }): Promise<AddActivityResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'To prevent spam, only registered accounts can adopt and post plans.',
        };
      }

      if (myTonightActivities.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error:
            'You already have 3 activities planned for tonight! Delete or free one from your itinerary to add this.',
        };
      }

      if (myTonightActivities.some((a) => a.title.toLowerCase() === activity.title.toLowerCase())) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.ALREADY_IN_PLANS,
          error: 'This activity is already locked in your tonight plans!',
        };
      }

      return await addActivity({
        title: activity.title,
        category: activity.category,
        scope: activity.scope,
        venueOrPlace: activity.venueOrPlace,
        venueAddress: activity.venueAddress,
        lat: activity.lat,
        lng: activity.lng,
        timeSlot: activity.timeSlot,
        vibe: activity.vibe,
        city: activity.city,
        region: activity.region,
        slot,
      });
    },
  });

  const { mutateAsync: runPlusOne } = plusOneMutation;
  const { mutateAsync: runAdoptIdea } = adoptIdeaMutation;

  const togglePlusOne = useCallback(
    (id: number): Promise<TogglePlusOneResult> => {
      if (pendingPlusOneIdsRef.current.has(id)) {
        const cachedDetail = queryClient.getQueryData<Activity>(buildActivityDetailQueryKey(viewerKey, id));
        const targetActivity =
          findActivityInFeedCaches(id) ?? myTonightActivities.find((act) => act.id === id) ?? cachedDetail;
        return Promise.resolve({
          ok: true,
          joined: Boolean(targetActivity?.hasPlusOned),
        });
      }
      pendingPlusOneIdsRef.current.add(id);
      return runPlusOne(id);
    },
    [findActivityInFeedCaches, myTonightActivities, queryClient, runPlusOne, viewerKey],
  );

  const adoptIdea = useCallback(
    (activity: Activity, slot?: number): Promise<AddActivityResult> => runAdoptIdea({ activity, slot }),
    [runAdoptIdea],
  );

  return {
    togglePlusOne,
    adoptIdea,
  };
}
