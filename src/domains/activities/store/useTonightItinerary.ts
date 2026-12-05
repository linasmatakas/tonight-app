import { useCallback, useMemo, useRef } from 'react';
import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { AddActivityRequest, GetMyTonightActivitiesResponse } from '#shared/types';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { resolveLoadError } from '#shared/utils/queryError';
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
  removeActivityFromItinerary,
  swapItinerarySlots,
  upsertActivityInItinerary,
  type ActivitiesFeedInfiniteData,
  type ActivitiesFeedQueryFilters,
} from '../utils/activityCache';
import {
  ActivityMutationErrorCode,
  type AddActivityResult,
  type DeleteActivityResult,
  type MoveSlotResult,
} from '../utils/activityFeedback';

const ACTIVITIES_MY_TONIGHT_CANCEL_GROUP = 'activities:my-tonight';
const DELETE_ACTIVITY_MUTATION_KEY = ['activities', 'delete'] as const;

/**
 * Subscribes strictly to currently pending itinerary delete mutation IDs
 * via TanStack Query's MutationCache without triggering re-renders in other itinerary consumers.
 */
export function useDeletingActivityIds(): ReadonlySet<number> {
  const pendingIds = useMutationState({
    filters: { mutationKey: DELETE_ACTIVITY_MUTATION_KEY, status: 'pending' },
    select: (mutation) => mutation.state.variables as number,
  });

  return useMemo(() => new Set(pendingIds), [pendingIds]);
}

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

  const myTonightQueryKey = useMemo(() => buildMyTonightQueryKey(viewerKey, userDate), [viewerKey, userDate]);

  const myTonightQuery = useQuery<GetMyTonightActivitiesResponse>({
    queryKey: myTonightQueryKey,
    enabled: !authLoading && isAuthenticated,
    queryFn: async () => {
      const res = await activitiesApi.getMyTonightActivities(userDate, ACTIVITIES_MY_TONIGHT_CANCEL_GROUP);
      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  const myTonightActivities = useMemo(
    () => (isAuthenticated ? (myTonightQuery.data?.activities ?? []) : []),
    [isAuthenticated, myTonightQuery.data?.activities],
  );

  const slotActivities = useMemo(
    () => [1, 2, 3].map((slot) => myTonightActivities.find((a) => a.slot === slot)),
    [myTonightActivities],
  );

  const refreshActivities = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });
  }, [queryClient]);

  const addActivityMutation = useMutation({
    mutationFn: async (payload: AddActivityRequest): Promise<AddActivityResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'To prevent spam and advertising, only registered accounts can create tonight plans.',
        };
      }

      if (myTonightActivities.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error: 'You can only add 3 activities per day for tonight. Remove one to add another.',
        };
      }

      const currentDate = getUserTonightDate();
      const addRes = await activitiesApi.addActivity({
        ...payload,
        date: currentDate,
        useAlias: payload.useAlias !== undefined ? payload.useAlias : user.useAlias !== false,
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
      for (const [queryKey] of queryClient.getQueriesData<ActivitiesFeedInfiniteData>({
        queryKey: feedPrefix,
      })) {
        const cachedFilters = queryKey[3] as ActivitiesFeedQueryFilters | undefined;
        if (matchesFeedQueryFilters(created, cachedFilters)) {
          queryClient.setQueryData<ActivitiesFeedInfiniteData>(queryKey, (prev) =>
            prependActivityToFeed(prev, created),
          );
        }
      }

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(buildMyTonightQueryKey(viewerKey, currentDate), (prev) =>
        upsertActivityInItinerary(prev, {
          ...created,
          slot: created.slot ?? payload.slot,
        }),
      );

      void queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });

      return {
        ok: true,
        activity: created,
        slotsRemaining: Math.max(0, MAX_TONIGHT_SLOTS - (myTonightActivities.length + 1)),
      };
    },
  });

  const pendingDeleteIdsRef = useRef<Set<number>>(new Set());

  const deleteActivityMutation = useMutation({
    mutationKey: DELETE_ACTIVITY_MUTATION_KEY,
    mutationFn: async (id: number): Promise<DeleteActivityResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'Only registered accounts can manage plans.',
        };
      }

      const delRes = await activitiesApi.deleteActivity(id);
      if (!delRes.ok) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(delRes.error, 'Failed to remove plan'),
        };
      }

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(myTonightQueryKey, (prev) =>
        prev ? removeActivityFromItinerary(prev, id) : prev,
      );
      void refreshActivities();

      return { ok: true, keptForOthers: Boolean(delRes.data.keptForOthers) };
    },
    onSettled: (_data, _error, id) => {
      pendingDeleteIdsRef.current.delete(id);
    },
  });

  const isMovingSlotRef = useRef(false);

  const moveSlotMutation = useMutation({
    mutationFn: async ({ fromSlot, toSlot }: { fromSlot: number; toSlot: number }): Promise<MoveSlotResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'Only registered accounts can manage plans.',
        };
      }

      if (fromSlot === toSlot) {
        return { ok: true };
      }

      const currentDate = getUserTonightDate();
      const targetKey = buildMyTonightQueryKey(viewerKey, currentDate);
      const previousData = queryClient.getQueryData<GetMyTonightActivitiesResponse>(targetKey);

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(targetKey, (prev) =>
        swapItinerarySlots(prev, fromSlot, toSlot),
      );

      const moveRes = await activitiesApi.moveTonightSlot({
        fromSlot,
        toSlot,
        userDate: currentDate,
      });

      if (!moveRes.ok) {
        if (previousData) {
          queryClient.setQueryData<GetMyTonightActivitiesResponse>(targetKey, previousData);
        } else {
          await queryClient.invalidateQueries({ queryKey: targetKey });
        }
        return {
          ok: false,
          code: ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(moveRes.error, 'Failed to reorder plan'),
        };
      }

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(targetKey, moveRes.data);
      return { ok: true };
    },
    onSettled: () => {
      isMovingSlotRef.current = false;
    },
  });

  const { mutateAsync: runAddMutation } = addActivityMutation;
  const { mutateAsync: runDeleteMutation } = deleteActivityMutation;
  const { mutateAsync: runMoveSlotMutation } = moveSlotMutation;

  const addActivity = useCallback(
    (payload: AddActivityRequest): Promise<AddActivityResult> => runAddMutation(payload),
    [runAddMutation],
  );

  const deleteActivity = useCallback(
    (id: number): Promise<DeleteActivityResult> => {
      if (pendingDeleteIdsRef.current.has(id)) {
        return Promise.resolve({ ok: false, code: ActivityMutationErrorCode.IN_FLIGHT, error: '' });
      }
      pendingDeleteIdsRef.current.add(id);
      return runDeleteMutation(id);
    },
    [runDeleteMutation],
  );

  const moveSlot = useCallback(
    (fromSlot: number, toSlot: number): Promise<MoveSlotResult> => {
      if (isMovingSlotRef.current) {
        return Promise.resolve({ ok: false, code: ActivityMutationErrorCode.IN_FLIGHT, error: '' });
      }
      isMovingSlotRef.current = true;
      return runMoveSlotMutation({ fromSlot, toSlot });
    },
    [runMoveSlotMutation],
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
    [mySlotsUsed, maxSlots, mySlotsRemaining],
  );

  const loadError = resolveLoadError(myTonightQuery, 'Could not load your tonight itinerary.', isAuthenticated);

  return {
    myTonightActivities,
    slotActivities,
    loading: authLoading || (isAuthenticated && myTonightQuery.isPending),
    isFetching: isAuthenticated && myTonightQuery.isFetching,
    loadError,
    refetch: myTonightQuery.refetch,
    isMovingSlot: moveSlotMutation.isPending,
    slots,
    mySlotsUsed,
    mySlotsRemaining,
    maxSlots,
    refreshActivities,
    addActivity,
    deleteActivity,
    moveSlot,
  };
}
