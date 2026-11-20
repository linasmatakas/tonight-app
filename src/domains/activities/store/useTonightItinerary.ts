import { useCallback, useMemo, useRef } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AddActivityRequest,
  GetActivitiesResponse,
  GetMyTonightActivitiesResponse,
} from '#shared/types';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { activitiesApi } from '../services/activitiesApi';
import { extractErrorMessage } from '#shared/services/apiClient';
import { useAuth } from '#domains/auth';
import {
  ACTIVITIES_QUERY_ROOT,
  MAX_TONIGHT_SLOTS,
  buildActivitiesFeedPrefixKey,
  buildMyTonightQueryKey,
  matchesFeedQueryFilters,
  prependActivityToFeed,
  prependActivityToItinerary,
  removeActivityFromItinerary,
  type ActivitiesFeedQueryFilters,
} from '../utils/activityCache';
import {
  ActivityMutationErrorCode,
  type AddActivityResult,
  type DeleteActivityResult,
} from '../utils/activityFeedback';

const ACTIVITIES_MY_TONIGHT_CANCEL_GROUP = 'activities:my-tonight';

interface ActivitySlots {
  used: number;
  max: number;
  remaining: number;
}

/**
 * Public headless cross-domain store API for the user's Tonight itinerary & slots.
 * Decoupled from UI filter contexts and view navigation so external domains can
 * inspect slots and mutate plans without triggering unintended UI side effects.
 */
export function useTonightItinerary() {
  const queryClient = useQueryClient();
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const authLoading = useAuth((s) => s.loading);

  const userDate = getUserTonightDate();
  const viewerKey = user?.id ?? 'guest';
  const isAuthenticated = Boolean(token && user);

  const myTonightQueryKey = useMemo(
    () => buildMyTonightQueryKey(viewerKey, userDate),
    [viewerKey, userDate]
  );

  const myTonightQuery = useQuery<GetMyTonightActivitiesResponse>({
    queryKey: myTonightQueryKey,
    enabled: !authLoading && isAuthenticated,
    queryFn: async () => {
      const res = await activitiesApi.getMyTonightActivities(
        userDate,
        ACTIVITIES_MY_TONIGHT_CANCEL_GROUP
      );
      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  const myTonightActivities = useMemo(
    () => (isAuthenticated ? myTonightQuery.data?.activities ?? [] : []),
    [isAuthenticated, myTonightQuery.data?.activities]
  );

  const refreshActivities = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });
  }, [queryClient]);

  const addActivityMutation = useMutation({
    mutationFn: async (
      payload: AddActivityRequest
    ): Promise<AddActivityResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error:
            'To prevent spam and advertising, only registered accounts can create tonight plans.',
        };
      }

      if (myTonightActivities.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error:
            'You can only add 3 activities per day for tonight. Remove one to add another.',
        };
      }

      const currentDate = getUserTonightDate();
      const addRes = await activitiesApi.addActivity({
        ...payload,
        date: currentDate,
        useAlias:
          payload.useAlias !== undefined
            ? payload.useAlias
            : user.useAlias !== false,
      });

      if (!addRes.ok) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(addRes.error, 'Failed to add activity'),
        };
      }

      const created = addRes.data.activity;

      const feedPrefix = buildActivitiesFeedPrefixKey(viewerKey);
      for (const [queryKey] of queryClient.getQueriesData<GetActivitiesResponse>(
        { queryKey: feedPrefix }
      )) {
        const cachedFilters = queryKey[3] as
          | ActivitiesFeedQueryFilters
          | undefined;
        if (matchesFeedQueryFilters(created, cachedFilters)) {
          queryClient.setQueryData<GetActivitiesResponse>(queryKey, (prev) =>
            prependActivityToFeed(prev, created)
          );
        }
      }

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(
        buildMyTonightQueryKey(viewerKey, currentDate),
        (prev) => prependActivityToItinerary(prev, created)
      );

      void queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });

      return {
        ok: true,
        activity: created,
        slotsRemaining: Math.max(
          0,
          MAX_TONIGHT_SLOTS - (myTonightActivities.length + 1)
        ),
      };
    },
  });

  const pendingDeleteIdsRef = useRef<Set<number>>(new Set());

  const deleteActivityMutation = useMutation({
    mutationFn: async (id: number): Promise<DeleteActivityResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'Only registered accounts can manage plans.',
        };
      }

      if (pendingDeleteIdsRef.current.has(id)) {
        return { ok: true, keptForOthers: false };
      }

      pendingDeleteIdsRef.current.add(id);
      try {
        const delRes = await activitiesApi.deleteActivity(id);
        if (!delRes.ok) {
          return {
            ok: false,
            code: ActivityMutationErrorCode.REQUEST_FAILED,
            error: extractErrorMessage(delRes.error, 'Failed to remove plan'),
          };
        }

        queryClient.setQueryData<GetMyTonightActivitiesResponse>(
          myTonightQueryKey,
          (prev) => (prev ? removeActivityFromItinerary(prev, id) : prev)
        );
        await refreshActivities();

        return { ok: true, keptForOthers: Boolean(delRes.data.keptForOthers) };
      } finally {
        pendingDeleteIdsRef.current.delete(id);
      }
    },
  });

  const { mutateAsync: runAddMutation } = addActivityMutation;
  const { mutateAsync: runDeleteMutation } = deleteActivityMutation;

  const addActivity = useCallback(
    (payload: AddActivityRequest): Promise<AddActivityResult> =>
      runAddMutation(payload),
    [runAddMutation]
  );

  const deleteActivity = useCallback(
    (id: number): Promise<DeleteActivityResult> => runDeleteMutation(id),
    [runDeleteMutation]
  );

  const mySlotsUsed = myTonightActivities.length;
  const maxSlots = MAX_TONIGHT_SLOTS;
  const mySlotsRemaining = Math.max(0, maxSlots - mySlotsUsed);
  const slots: ActivitySlots = useMemo(
    () => ({
      used: mySlotsUsed,
      max: maxSlots,
      remaining: mySlotsRemaining,
    }),
    [mySlotsUsed, maxSlots, mySlotsRemaining]
  );

  return {
    myTonightActivities,
    loading: authLoading || (isAuthenticated && myTonightQuery.isPending),
    slots,
    mySlotsUsed,
    mySlotsRemaining,
    maxSlots,
    refreshActivities,
    addActivity,
    deleteActivity,
  };
}
