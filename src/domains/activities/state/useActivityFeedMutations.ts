import { useCallback, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ActivityMapMode,
  AddActivityRequest,
  GetActivitiesMapResponse,
  GetMyTonightActivitiesResponse,
  MapPinItem,
  User,
} from '#shared/types';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { extractErrorMessage } from '#shared/services/apiClient';
import { activitiesApi } from '../services/activitiesApi';
import {
  MAX_TONIGHT_SLOTS,
  applyOptimisticPlusOneCache,
  buildActivitiesFeedPrefixKey,
  buildActivitiesMapPrefixKey,
  buildActivityDetailQueryKey,
  buildMyTonightQueryKey,
  type ActivitiesFeedInfiniteData,
} from '../utils/activityCache';
import { ActivityMutationErrorCode, type AddActivityResult, type TogglePlusOneResult } from '../utils/activityFeedback';

const PLUS_ONE_MUTATION_KEY = ['activities', 'plus-one'] as const;

export interface UseActivityFeedMutationsParams {
  user?: User;
  token?: string;
  myTonightActivities: Activity[];
  addActivity: (payload: AddActivityRequest) => Promise<AddActivityResult>;
}

/**
 * Private domain mutations for interacting with feed items (+1 and adopting
 * an existing matching plan) standardized on TanStack `useMutation` with
 * shared in-flight deduplication across feed cards, map preview, and detail modal.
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
  const mapPrefixKey = useMemo(() => buildActivitiesMapPrefixKey(viewerKey), [viewerKey]);

  const findActivityInFeedCaches = useCallback(
    (id: number): Activity | undefined => {
      const cachedFeeds = queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
        queryKey: feedPrefixKey,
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
    [feedPrefixKey, queryClient],
  );

  const findPinInMapCaches = useCallback(
    (id: number): MapPinItem | undefined => {
      const cachedMaps = queryClient.getQueriesData<GetActivitiesMapResponse>({
        queryKey: mapPrefixKey,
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
    [mapPrefixKey, queryClient],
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

      const currentDate = getUserTonightDate();
      const liveItinerary =
        queryClient.getQueryData<GetMyTonightActivitiesResponse>(buildMyTonightQueryKey(viewerKey, currentDate))
          ?.activities ?? myTonightActivities;

      const detailQueryKey = buildActivityDetailQueryKey(viewerKey, id);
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

      const wasPlusOned = targetActivity
        ? Boolean(targetActivity.hasPlusOned)
        : targetPin
          ? Boolean(targetPin.hasPlusOned)
          : false;

      if (!wasPlusOned && liveItinerary.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error: 'Free up a slot in your itinerary to do this too.',
        };
      }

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
