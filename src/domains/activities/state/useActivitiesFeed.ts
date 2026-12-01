import { useCallback, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import {
  getTimeUntilLocalCutoff,
  getUserTonightDate,
} from '#shared/utils/tonightCycle';
import { resolveLoadError } from '#shared/utils/queryError';
import { extractErrorMessage } from '#shared/services/apiClient';
import { activitiesApi } from '../services/activitiesApi';
import {
  MAX_TONIGHT_SLOTS,
  applyOptimisticPlusOneToFeed,
  applyServerPlusOneToFeed,
  buildActivitiesFeedQueryKey,
  buildActivityDetailQueryKey,
  buildMyTonightQueryKey,
  removeActivityFromItinerary,
  upsertActivityInItinerary,
  type ViewerKey,
} from '../utils/activityCache';
import {
  ActivityMutationErrorCode,
  type AddActivityResult,
  type TogglePlusOneResult,
} from '../utils/activityFeedback';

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
  filters: ActivitiesFeedFilterInput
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
    ]
  );
}

export interface UseActivitiesFeedParams {
  viewerKey: ViewerKey;
  authLoading: boolean;
  filters: ActivitiesFeedFilterInput;
}

/**
 * Private domain state hook owning the filtered city/home activities feed query.
 */
export function useActivitiesFeed({
  viewerKey,
  authLoading,
  filters,
}: UseActivitiesFeedParams) {
  const userDate = getUserTonightDate();
  const trimmedSearch = filters.q.trim() || undefined;
  const feedQueryKey = useFeedQueryKey(viewerKey, userDate, filters);

  const feedQuery = useQuery<GetActivitiesResponse>({
    queryKey: feedQueryKey,
    enabled: !authLoading,
    queryFn: async () => {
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
        },
        ACTIVITIES_FEED_CANCEL_GROUP
      );

      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  const activities = useMemo(
    () => feedQuery.data?.activities ?? [],
    [feedQuery.data?.activities]
  );

  const loading = authLoading || feedQuery.isPending;
  const loadError = resolveLoadError(
    feedQuery,
    'Could not load tonight’s plans.',
    !authLoading
  );
  const activeTonightDate = feedQuery.data?.activeTonightDate ?? userDate;
  const cutoffHoursRemaining =
    typeof feedQuery.data?.cutoffHoursRemaining === 'number'
      ? feedQuery.data.cutoffHoursRemaining
      : getTimeUntilLocalCutoff().hours;

  return {
    activities,
    loading,
    loadError,
    refetch: feedQuery.refetch,
    activeTonightDate,
    cutoffHoursRemaining,
  };
}

export interface UseActivityFeedMutationsParams {
  user?: User;
  token?: string;
  filters: ActivitiesFeedFilterInput;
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
  filters,
  myTonightActivities,
  addActivity,
  refreshActivities,
}: UseActivityFeedMutationsParams) {
  const queryClient = useQueryClient();
  const userDate = getUserTonightDate();
  const viewerKey = user?.id ?? 'guest';

  const feedQueryKey = useFeedQueryKey(viewerKey, userDate, filters);
  const myTonightQueryKey = useMemo(
    () => buildMyTonightQueryKey(viewerKey, userDate),
    [viewerKey, userDate]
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
      const cachedFeed =
        queryClient.getQueryData<GetActivitiesResponse>(feedQueryKey)
          ?.activities ?? [];
      const cachedDetail = queryClient.getQueryData<Activity>(detailQueryKey);
      const targetActivity =
        cachedFeed.find((act) => act.id === id) ??
        myTonightActivities.find((act) => act.id === id) ??
        cachedDetail;

      if (targetActivity?.isExpired) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.PLAN_EXPIRED,
          error: 'This plan has ended and can no longer be joined.',
        };
      }

      const wasPlusOned = targetActivity
        ? Boolean(targetActivity.hasPlusOned)
        : false;

      if (!wasPlusOned && myTonightActivities.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error: 'Free up a slot in your itinerary to do this too.',
        };
      }

      const currentDate = getUserTonightDate();

      queryClient.setQueryData<GetActivitiesResponse>(feedQueryKey, (prev) =>
        applyOptimisticPlusOneToFeed(prev, id, wasPlusOned)
      );
      queryClient.setQueryData<Activity>(detailQueryKey, (prev) =>
        prev
          ? {
              ...prev,
              hasPlusOned: !wasPlusOned,
              plusOnesCount: wasPlusOned
                ? Math.max(0, prev.plusOnesCount - 1)
                : prev.plusOnesCount + 1,
            }
          : prev
      );

      if (targetActivity) {
        queryClient.setQueryData<GetMyTonightActivitiesResponse>(
          myTonightQueryKey,
          (prev) =>
            !wasPlusOned
              ? upsertActivityInItinerary(prev, {
                  ...targetActivity,
                  hasPlusOned: true,
                })
              : removeActivityFromItinerary(prev, id)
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
      queryClient.setQueryData<GetActivitiesResponse>(feedQueryKey, (prev) =>
        applyServerPlusOneToFeed(prev, id, plusOnesCount, hasPlusOned)
      );
      queryClient.setQueryData<Activity>(detailQueryKey, (prev) =>
        prev
          ? {
              ...prev,
              plusOnesCount,
              hasPlusOned,
            }
          : prev
      );
      await queryClient.invalidateQueries({ queryKey: myTonightQueryKey });

      return { ok: true, joined: hasPlusOned };
    },
    onSettled: (_data, _error, id) => {
      pendingPlusOneIdsRef.current.delete(id);
    },
  });

  const adoptIdeaMutation = useMutation({
    mutationFn: async ({
      activity,
      slot,
    }: {
      activity: Activity;
      slot?: number;
    }): Promise<AddActivityResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error:
            'To prevent spam, only registered accounts can adopt and post plans.',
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

      if (
        myTonightActivities.some(
          (a) => a.title.toLowerCase() === activity.title.toLowerCase()
        )
      ) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.ALREADY_IN_PLANS,
          error: 'This activity is already locked in your tonight plans!',
        };
      }

      return await addActivity({
        title: activity.title,
        description: activity.description,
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
        const cachedFeed =
          queryClient.getQueryData<GetActivitiesResponse>(feedQueryKey)
            ?.activities ?? [];
        const cachedDetail = queryClient.getQueryData<Activity>(
          buildActivityDetailQueryKey(viewerKey, id)
        );
        const targetActivity =
          cachedFeed.find((act) => act.id === id) ??
          myTonightActivities.find((act) => act.id === id) ??
          cachedDetail;
        return Promise.resolve({
          ok: true,
          joined: Boolean(targetActivity?.hasPlusOned),
        });
      }
      pendingPlusOneIdsRef.current.add(id);
      return runPlusOne(id);
    },
    [feedQueryKey, myTonightActivities, queryClient, runPlusOne, viewerKey]
  );

  const adoptIdea = useCallback(
    (activity: Activity, slot?: number): Promise<AddActivityResult> =>
      runAdoptIdea({ activity, slot }),
    [runAdoptIdea]
  );

  return {
    togglePlusOne,
    adoptIdea,
  };
}
