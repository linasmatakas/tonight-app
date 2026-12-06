import { useCallback, useMemo, useRef } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AddActivityRequest,
  CategoryFilter,
  FeedSortOrder,
  GetActivitiesResponse,
  ScopeFilter,
  User,
} from '#shared/types';
import { getTimeUntilLocalCutoff, getUserTonightDate } from '#shared/utils/tonightCycle';
import { resolveLoadError } from '#shared/utils/queryError';
import { err, ok, type Result } from '#shared/utils/result';
import { extractErrorMessage } from '#shared/services/apiClient';
import { activitiesApi } from '../services/activitiesApi';
import { FEED_WAVE_PAGE_SIZE } from '../utils/feedWaveConfig';
import {
  MAX_TONIGHT_SLOTS,
  applyOptimisticPlusOneCache,
  buildActivitiesFeedPrefixKey,
  buildActivitiesFeedQueryKey,
  buildActivityDetailQueryKey,
  flattenFeedPages,
  type ActivitiesFeedInfiniteData,
  type ViewerKey,
} from '../utils/activityCache';
import { ActivityMutationErrorCode, type AddActivityResult, type TogglePlusOneResult } from '../utils/activityFeedback';

const ACTIVITIES_FEED_CANCEL_GROUP = 'activities:feed';
const PLUS_ONE_MUTATION_KEY = ['activities', 'plus-one'] as const;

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

  const { fetchNextPage: runFetchNextPage } = feedQuery;
  const isFetchingNextPageRef = useRef(feedQuery.isFetchingNextPage);
  isFetchingNextPageRef.current = feedQuery.isFetchingNextPage;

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

export interface UseActivityFeedMutationsParams {
  user?: User;
  token?: string;
  myTonightActivities: Activity[];
  addActivity: (payload: AddActivityRequest) => Promise<AddActivityResult>;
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
}: UseActivityFeedMutationsParams) {
  const queryClient = useQueryClient();
  const viewerKey = user?.id ?? 'guest';

  const feedPrefixKey = useMemo(() => buildActivitiesFeedPrefixKey(viewerKey), [viewerKey]);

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

  const plusOneMutation = useMutation({
    mutationKey: PLUS_ONE_MUTATION_KEY,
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
      const { rollback, commit } = applyOptimisticPlusOneCache(queryClient, {
        viewerKey,
        activityId: id,
        userDate: currentDate,
        wasPlusOned,
        targetActivity,
      });

      const plusRes = await activitiesApi.togglePlusOne(id, currentDate);

      if (!plusRes.ok) {
        rollback();
        return {
          ok: false,
          code: ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(plusRes.error, 'Failed to update plan'),
        };
      }

      commit(plusRes.data.plusOnesCount, plusRes.data.hasPlusOned);
      return { ok: true, joined: plusRes.data.hasPlusOned };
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
      const isInFlight = Boolean(
        queryClient.getMutationCache().find({
          mutationKey: PLUS_ONE_MUTATION_KEY,
          status: 'pending',
          predicate: (mutation) => mutation.state.variables === id,
        }),
      );
      if (isInFlight) {
        return Promise.resolve({
          ok: false,
          code: ActivityMutationErrorCode.IN_FLIGHT,
          error: '',
        });
      }
      return runPlusOne(id);
    },
    [queryClient, runPlusOne],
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
