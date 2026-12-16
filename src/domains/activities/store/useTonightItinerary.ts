import { useCallback, useMemo, useRef } from 'react';
import { useMutation, useMutationState, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  ActivityApiErrorCode,
  AddActivityRequest,
  GetMyTonightActivitiesResponse,
  SlotAvailabilityStatus,
  UpdateActivityRequest,
  type AvailableSlotResult,
} from '#shared/types';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { resolveLoadError } from '#shared/utils/queryError';
import { tryAsync } from '#shared/utils/result';
import { activitiesApi } from '../services/activitiesApi';
import { extractErrorMessage } from '#shared/services/apiClient';
import { useAuth } from '#domains/auth';
import { ACTIVITIES_QUERY_ROOT, buildMyTonightQueryKey } from '../utils/activityQueryKeys';
import {
  MAX_TONIGHT_SLOTS,
  findAvailableTonightSlot,
  removeActivityFromItinerary,
  swapItinerarySlots,
  upsertActivityInItinerary,
} from '../utils/itinerarySlots';
import {
  clearViewerActivityFlags,
  prependActivityToMatchingFeeds,
  syncItineraryFlagsToFeedCache,
  syncUpdatedActivityToCaches,
} from '../utils/activityCacheMutations';
import {
  ActivityMutationErrorCode,
  type AddActivityResult,
  type DeleteActivityResult,
  type MoveSlotResult,
  type UpdateActivityResult,
} from '../utils/activityFeedback';

const ACTIVITIES_MY_TONIGHT_CANCEL_GROUP = 'activities:my-tonight';
const DELETE_ACTIVITY_MUTATION_KEY = ['activities', 'delete'] as const;

async function fetchMyTonightItinerary(
  queryClient: QueryClient,
  userDate: string,
): Promise<GetMyTonightActivitiesResponse> {
  const res = await activitiesApi.getMyTonightActivities(userDate, ACTIVITIES_MY_TONIGHT_CANCEL_GROUP);
  if (!res.ok) {
    throw res.error;
  }
  syncItineraryFlagsToFeedCache(queryClient, res.data.activities);
  return res.data;
}

/**
 * Ensures the signed-in user's live tonight itinerary is loaded and resolves
 * either the requested `preferredSlot` (when free) or the first available slot (1–3).
 * Returns `SlotAvailabilityStatus.FULL` when all 3 slots are occupied.
 */
export async function resolveAvailableTonightSlot(
  queryClient: QueryClient,
  preferredSlot?: number,
): Promise<AvailableSlotResult> {
  const { user: activeUser } = useAuth.getState();
  if (!activeUser) {
    return {
      status: SlotAvailabilityStatus.ERROR,
      error: 'Please sign in to check your tonight slots.',
    };
  }

  const currentDate = getUserTonightDate();
  const queryKey = buildMyTonightQueryKey(activeUser.id, currentDate);

  const res = await tryAsync(
    () =>
      queryClient.ensureQueryData<GetMyTonightActivitiesResponse>({
        queryKey,
        queryFn: () => fetchMyTonightItinerary(queryClient, currentDate),
      }),
    (err) => extractErrorMessage(err, 'Could not verify your tonight slots. Please try again.'),
  );

  if (!res.ok) {
    return {
      status: SlotAvailabilityStatus.ERROR,
      error: res.error,
    };
  }

  const availableSlot = findAvailableTonightSlot(res.data.activities, preferredSlot);
  if (availableSlot === undefined) {
    return { status: SlotAvailabilityStatus.FULL };
  }
  return { status: SlotAvailabilityStatus.AVAILABLE, slot: availableSlot };
}

/**
 * Resets viewer-specific participation flags and private itinerary queries
 * when authentication identity changes, keeping public feed & map caches mounted.
 */
export function resetActivityViewerCache(queryClient: QueryClient): void {
  clearViewerActivityFlags(queryClient);
}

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
  const authLoading = useAuth((s) => s.loading);

  const userDate = getUserTonightDate();
  const viewerKey = user?.id ?? 'guest';
  const isAuthenticated = Boolean(user);

  const myTonightQueryKey = useMemo(() => buildMyTonightQueryKey(viewerKey, userDate), [viewerKey, userDate]);

  const myTonightQuery = useQuery<GetMyTonightActivitiesResponse>({
    queryKey: myTonightQueryKey,
    enabled: !authLoading && isAuthenticated,
    queryFn: () => fetchMyTonightItinerary(queryClient, userDate),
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

  const resolveAvailableSlot = useCallback(
    (preferredSlot?: number): Promise<AvailableSlotResult> => resolveAvailableTonightSlot(queryClient, preferredSlot),
    [queryClient],
  );

  const addActivityMutation = useMutation({
    mutationFn: async (payload: AddActivityRequest): Promise<AddActivityResult> => {
      const { user: activeUser } = useAuth.getState();
      if (!activeUser) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'To prevent spam and advertising, only registered accounts can create tonight plans.',
        };
      }

      const currentDate = getUserTonightDate();
      const activeViewerKey = activeUser.id;
      const liveItinerary =
        queryClient.getQueryData<GetMyTonightActivitiesResponse>(buildMyTonightQueryKey(activeViewerKey, currentDate))
          ?.activities ?? [];

      if (liveItinerary.length >= MAX_TONIGHT_SLOTS) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.SLOTS_FULL,
          error: 'You can only add 3 activities per day for tonight. Remove one to add another.',
        };
      }

      const addRes = await activitiesApi.addActivity({
        ...payload,
        date: currentDate,
        useAlias: payload.useAlias !== undefined ? payload.useAlias : activeUser.useAlias !== false,
      });

      if (!addRes.ok) {
        return {
          ok: false,
          code:
            addRes.error.data?.code === ActivityApiErrorCode.LIMIT_REACHED
              ? ActivityMutationErrorCode.SLOTS_FULL
              : ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(addRes.error, 'Failed to add activity'),
        };
      }

      const created = addRes.data.activity;

      prependActivityToMatchingFeeds(queryClient, created);

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(
        buildMyTonightQueryKey(activeViewerKey, currentDate),
        (prev) =>
          upsertActivityInItinerary(prev, {
            ...created,
            slot: created.slot ?? payload.slot,
          }),
      );

      void queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });

      const slotsRemaining =
        typeof addRes.data.remaining === 'number'
          ? addRes.data.remaining
          : Math.max(0, MAX_TONIGHT_SLOTS - (liveItinerary.length + 1));

      return {
        ok: true,
        activity: created,
        slotsRemaining,
      };
    },
  });

  const updateActivityMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateActivityRequest;
    }): Promise<UpdateActivityResult> => {
      const { user: activeUser } = useAuth.getState();
      if (!activeUser) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'Only registered accounts can edit tonight plans.',
        };
      }

      const currentDate = getUserTonightDate();
      const updateRes = await activitiesApi.updateActivity(id, {
        ...payload,
        userDate: currentDate,
        useAlias: payload.useAlias !== undefined ? payload.useAlias : activeUser.useAlias !== false,
      });

      if (!updateRes.ok) {
        const apiCode = updateRes.error.data?.code;
        let code = ActivityMutationErrorCode.REQUEST_FAILED;
        if (apiCode === ActivityApiErrorCode.EDIT_LOCKED) {
          code = ActivityMutationErrorCode.EDIT_LOCKED;
          void queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });
        } else if (apiCode === ActivityApiErrorCode.ACTIVITY_EXPIRED) {
          code = ActivityMutationErrorCode.PLAN_EXPIRED;
          void queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });
        }
        return {
          ok: false,
          code,
          error: extractErrorMessage(updateRes.error, 'Failed to update plan'),
        };
      }

      const updated = updateRes.data.activity;
      syncUpdatedActivityToCaches(queryClient, updated, activeUser.id, currentDate);
      void queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });

      return {
        ok: true,
        activity: updated,
      };
    },
  });

  const pendingDeleteIdsRef = useRef<Set<number>>(new Set());

  const deleteActivityMutation = useMutation({
    mutationKey: DELETE_ACTIVITY_MUTATION_KEY,
    mutationFn: async (id: number): Promise<DeleteActivityResult> => {
      const { user: activeUser } = useAuth.getState();
      if (!activeUser) {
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

      const currentDate = getUserTonightDate();
      queryClient.setQueryData<GetMyTonightActivitiesResponse>(
        buildMyTonightQueryKey(activeUser.id, currentDate),
        (prev) => (prev ? removeActivityFromItinerary(prev, id) : prev),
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
      const { user: activeUser } = useAuth.getState();
      if (!activeUser) {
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
      const targetKey = buildMyTonightQueryKey(activeUser.id, currentDate);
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
  const { mutateAsync: runUpdateMutation } = updateActivityMutation;
  const { mutateAsync: runDeleteMutation } = deleteActivityMutation;
  const { mutateAsync: runMoveSlotMutation } = moveSlotMutation;

  const addActivity = useCallback(
    (payload: AddActivityRequest): Promise<AddActivityResult> => runAddMutation(payload),
    [runAddMutation],
  );

  const updateActivity = useCallback(
    (id: number, payload: UpdateActivityRequest): Promise<UpdateActivityResult> => runUpdateMutation({ id, payload }),
    [runUpdateMutation],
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
    resolveAvailableSlot,
    addActivity,
    updateActivity,
    deleteActivity,
    moveSlot,
  };
}
