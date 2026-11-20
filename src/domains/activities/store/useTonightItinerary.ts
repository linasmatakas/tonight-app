import { useCallback, useEffect, useMemo } from 'react';
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  AddActivityRequest,
  GetActivitiesResponse,
  GetMyTonightActivitiesResponse,
  PlanScope,
  ScopeFilter,
} from '#shared/types';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { activitiesApi } from '../services/activitiesApi';
import { extractErrorMessage } from '#shared/services/apiClient';
import { useFilters } from '#shared/hooks';
import { useAuth } from '#domains/auth';
import {
  ACTIVITIES_QUERY_ROOT,
  MAX_TONIGHT_SLOTS,
  buildMyTonightQueryKey,
  prependActivityToFeed,
  prependActivityToItinerary,
  removeActivityFromItinerary,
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

const lastAuthIdentityByClient = new WeakMap<QueryClient, string>();

/**
 * Public cross-domain store API for the user's Tonight itinerary & slots.
 * Headless and decoupled from the city feed query so external domains can
 * inspect slots and add/remove plans without subscribing to feed filters.
 */
export function useTonightItinerary() {
  const queryClient = useQueryClient();
  const { user, token, loading: authLoading } = useAuth();
  const { scope, setScope, selectedCity } = useFilters();

  const authIdentitySignature = user
    ? `${user.id}:${user.displayName ?? ''}:${user.anonymousAlias}:${user.useAlias}:${user.avatarColor}`
    : 'guest';

  useEffect(() => {
    if (authLoading) {
      return;
    }
    const prevSignature = lastAuthIdentityByClient.get(queryClient);
    lastAuthIdentityByClient.set(queryClient, authIdentitySignature);
    if (prevSignature !== undefined && prevSignature !== authIdentitySignature) {
      void queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });
    }
  }, [authLoading, authIdentitySignature, queryClient]);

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

  const syncScopeWithPlan = useCallback(
    (targetScope: PlanScope | undefined) => {
      if (targetScope === PlanScope.HOME && scope !== ScopeFilter.HOME) {
        setScope(ScopeFilter.HOME);
      } else if (
        targetScope === PlanScope.CITY &&
        scope === ScopeFilter.HOME
      ) {
        setScope(ScopeFilter.CITY);
      }
    },
    [scope, setScope]
  );

  const refreshActivities = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_ROOT });
  }, [queryClient]);

  const addActivity = useCallback(
    async (payload: AddActivityRequest): Promise<AddActivityResult> => {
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
        city: payload.city || selectedCity.city,
        region: payload.region || selectedCity.region,
      });

      if (!addRes.ok) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(addRes.error, 'Failed to add activity'),
        };
      }

      const created = addRes.data.activity;
      syncScopeWithPlan(created.scope ?? payload.scope);

      queryClient.setQueriesData<GetActivitiesResponse>(
        { queryKey: ['activities', 'feed', viewerKey] },
        (prev) => prependActivityToFeed(prev, created)
      );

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
    [
      token,
      user,
      myTonightActivities.length,
      selectedCity.city,
      selectedCity.region,
      viewerKey,
      syncScopeWithPlan,
      queryClient,
    ]
  );

  const deleteActivity = useCallback(
    async (id: number): Promise<DeleteActivityResult> => {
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

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(
        myTonightQueryKey,
        (prev) => (prev ? removeActivityFromItinerary(prev, id) : prev)
      );
      await refreshActivities();

      return { ok: true, keptForOthers: Boolean(delRes.data.keptForOthers) };
    },
    [token, user, myTonightQueryKey, queryClient, refreshActivities]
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
