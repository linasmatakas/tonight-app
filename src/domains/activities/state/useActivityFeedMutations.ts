import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ActivityApiErrorCode,
  ActivityMapMode,
  AddActivityRequest,
  GetActivitiesMapResponse,
  GetMyTonightActivitiesResponse,
  MapPinItem,
  PlusOneAction,
  User,
} from '#shared/types';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { extractErrorMessage } from '#shared/services/apiClient';
import { activitiesApi } from '../services/activitiesApi';
import {
  ACTIVITIES_FEED_PREFIX_KEY,
  ACTIVITIES_MAP_PREFIX_KEY,
  buildActivityDetailQueryKey,
  buildMyTonightQueryKey,
  type ActivitiesFeedInfiniteData,
} from '../utils/activityQueryKeys';
import { MAX_TONIGHT_SLOTS } from '../utils/itinerarySlots';
import { applyOptimisticPlusOneCache, commitServerPlusOneCache } from '../utils/activityCacheMutations';
import { ActivityMutationErrorCode, type AddActivityResult, type TogglePlusOneResult } from '../utils/activityFeedback';

const PLUS_ONE_MUTATION_KEY = ['activities', 'plus-one'] as const;

export interface UseActivityFeedMutationsParams {
  getAuthSession: () => { user?: User; token?: string };
  myTonightActivities: Activity[];
  addActivity: (payload: AddActivityRequest) => Promise<AddActivityResult>;
}

/**
 * Private domain mutations for interacting with feed items (+1 and adopting
 * an existing matching plan) standardized on TanStack `useMutation` with
 * shared in-flight deduplication across feed cards, map preview, and detail modal.
 */
function mapPlusOneApiErrorCode(code: string | undefined): ActivityMutationErrorCode {
  switch (code) {
    case ActivityApiErrorCode.LIMIT_REACHED:
      return ActivityMutationErrorCode.SLOTS_FULL;
    case ActivityApiErrorCode.ACTIVITY_EXPIRED:
      return ActivityMutationErrorCode.PLAN_EXPIRED;
    default:
      return ActivityMutationErrorCode.REQUEST_FAILED;
  }
}

export function useActivityFeedMutations({
  getAuthSession,
  myTonightActivities,
  addActivity,
}: UseActivityFeedMutationsParams) {
  const queryClient = useQueryClient();

  const findActivityInFeedCaches = useCallback(
    (id: number): Activity | undefined => {
      const cachedFeeds = queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
        queryKey: ACTIVITIES_FEED_PREFIX_KEY,
      });
      for (const [, feedData] of cachedFeeds) {
        if (!feedData) {
          continue;
        }
        for (const page of feedData.pages) {
          const match = page.activities.find((act) => act.id === id);
          if (match) {
            return match;
          }
        }
      }
      return undefined;
    },
    [queryClient],
  );

  const findPinInMapCaches = useCallback(
    (id: number): MapPinItem | undefined => {
      const cachedMaps = queryClient.getQueriesData<GetActivitiesMapResponse>({
        queryKey: ACTIVITIES_MAP_PREFIX_KEY,
      });
      for (const [, mapData] of cachedMaps) {
        if (!mapData || mapData.mode !== ActivityMapMode.PINS) {
          continue;
        }
        const match = mapData.pins.find((pin) => pin.id === id);
        if (match) {
          return match;
        }
      }
      return undefined;
    },
    [queryClient],
  );

  const plusOneMutation = useMutation({
    mutationKey: PLUS_ONE_MUTATION_KEY,
    mutationFn: async ({
      id,
      action,
      skipOptimistic = false,
    }: {
      id: number;
      action: PlusOneAction;
      skipOptimistic?: boolean;
    }): Promise<TogglePlusOneResult> => {
      const { user: activeUser, token: activeToken } = getAuthSession();
      if (!activeToken || !activeUser) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'To prevent spam, only registered accounts can +1 activities.',
        };
      }

      const activeViewerKey = activeUser.id;
      const currentDate = getUserTonightDate();
      const liveItinerary =
        queryClient.getQueryData<GetMyTonightActivitiesResponse>(buildMyTonightQueryKey(activeViewerKey, currentDate))
          ?.activities ?? myTonightActivities;

      const detailQueryKey = buildActivityDetailQueryKey(id);
      const cachedDetail = queryClient.getQueryData<Activity>(detailQueryKey);
      const targetActivity = findActivityInFeedCaches(id) ?? liveItinerary.find((act) => act.id === id) ?? cachedDetail;
      const targetPin = targetActivity ? undefined : findPinInMapCaches(id);

      if (targetActivity?.isExpired || targetPin?.isExpired) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.PLAN_EXPIRED,
          error: 'This plan has ended and can no longer be joined.',
        };
      }

      const isJoining = action === PlusOneAction.JOIN;

      if (!skipOptimistic && isJoining && liveItinerary.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error: 'Free up a slot in your itinerary to do this too.',
        };
      }

      const optimisticTx = skipOptimistic
        ? undefined
        : applyOptimisticPlusOneCache(queryClient, {
            viewerKey: activeViewerKey,
            activityId: id,
            userDate: currentDate,
            wasPlusOned: !isJoining,
            targetActivity,
          });

      if (skipOptimistic) {
        await queryClient.cancelQueries({ queryKey: ACTIVITIES_FEED_PREFIX_KEY });
      }

      const plusRes = await activitiesApi.togglePlusOne(id, currentDate, action);

      if (!plusRes.ok) {
        optimisticTx?.rollback();
        return {
          ok: false,
          code: mapPlusOneApiErrorCode(plusRes.error.data?.code),
          error: extractErrorMessage(plusRes.error, 'Failed to update plan'),
        };
      }

      const deleted = !plusRes.data.hasPlusOned && plusRes.data.plusOnesCount === 0;
      if (optimisticTx) {
        optimisticTx.commit(plusRes.data.plusOnesCount, plusRes.data.hasPlusOned);
      } else {
        commitServerPlusOneCache(queryClient, {
          activityId: id,
          viewerKey: activeViewerKey,
          userDate: currentDate,
          plusOnesCount: plusRes.data.plusOnesCount,
          hasPlusOned: plusRes.data.hasPlusOned,
        });
      }

      return {
        ok: true,
        joined: plusRes.data.hasPlusOned,
        alreadyJoined: Boolean(plusRes.data.alreadyJoined),
        deleted,
      };
    },
  });

  const adoptIdeaMutation = useMutation({
    mutationFn: async ({ activity, slot }: { activity: Activity; slot?: number }): Promise<AddActivityResult> => {
      const { user: activeUser, token: activeToken } = getAuthSession();
      if (!activeToken || !activeUser) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'To prevent spam, only registered accounts can adopt and post plans.',
        };
      }

      const currentDate = getUserTonightDate();
      const liveItinerary =
        queryClient.getQueryData<GetMyTonightActivitiesResponse>(buildMyTonightQueryKey(activeUser.id, currentDate))
          ?.activities ?? myTonightActivities;

      if (liveItinerary.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error:
            'You already have 3 activities planned for tonight! Delete or free one from your itinerary to add this.',
        };
      }

      if (liveItinerary.some((a) => a.title.toLowerCase() === activity.title.toLowerCase())) {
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
        locationKind: activity.locationKind,
        lat: activity.lat,
        lng: activity.lng,
        timeSlot: activity.timeSlot,
        vibe: activity.vibe,
        slot,
      });
    },
  });

  const { mutateAsync: runPlusOne } = plusOneMutation;
  const { mutateAsync: runAdoptIdea } = adoptIdeaMutation;

  const togglePlusOne = useCallback(
    (id: number, action: PlusOneAction, options?: { skipOptimistic?: boolean }): Promise<TogglePlusOneResult> => {
      const isAnyPlusOneInFlight = Boolean(
        queryClient.getMutationCache().find({
          mutationKey: PLUS_ONE_MUTATION_KEY,
          status: 'pending',
        }),
      );
      if (isAnyPlusOneInFlight) {
        return Promise.resolve({
          ok: false,
          code: ActivityMutationErrorCode.IN_FLIGHT,
          error: '',
        });
      }
      return runPlusOne({ id, action, skipOptimistic: options?.skipOptimistic });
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
