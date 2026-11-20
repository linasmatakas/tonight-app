import { useCallback, useEffect, useMemo } from 'react';
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  Activity,
  AddActivityRequest,
  GetActivitiesResponse,
  GetMyTonightActivitiesResponse,
  PlanScope,
  ScopeFilter,
} from '#shared/types';
import {
  getTimeUntilLocalCutoff,
  getUserTonightDate,
} from '#shared/utils/tonightCycle';
import { activitiesApi } from '../services/activitiesApi';
import { extractErrorMessage } from '#shared/services/apiClient';
import { useFilters } from '#shared/hooks';
import { useAuth } from '#domains/auth';

const ACTIVITIES_FEED_CANCEL_GROUP = 'activities:feed';
const ACTIVITIES_MY_TONIGHT_CANCEL_GROUP = 'activities:my-tonight';
const MAX_TONIGHT_SLOTS = 3;

export enum ActivityMutationErrorCode {
  AUTH_REQUIRED = 'auth_required',
  SLOTS_FULL = 'slots_full',
  PLAN_EXPIRED = 'plan_expired',
  ALREADY_IN_PLANS = 'already_in_plans',
  REQUEST_FAILED = 'request_failed',
}

export type AddActivityResult =
  | {
      ok: true;
      activity: Activity;
      slotsRemaining: number;
      code?: undefined;
      error?: undefined;
    }
  | {
      ok: false;
      activity?: undefined;
      slotsRemaining?: undefined;
      code: ActivityMutationErrorCode;
      error: string;
    };

export type TogglePlusOneResult =
  | { ok: true; joined: boolean; code?: undefined; error?: undefined }
  | {
      ok: false;
      joined?: undefined;
      code: ActivityMutationErrorCode;
      error: string;
    };

export type DeleteActivityResult =
  | { ok: true; keptForOthers: boolean; code?: undefined; error?: undefined }
  | {
      ok: false;
      keptForOthers?: undefined;
      code: ActivityMutationErrorCode;
      error: string;
    };

interface ActivitySlots {
  used: number;
  max: number;
  remaining: number;
}

const lastAuthIdentityByClient = new WeakMap<QueryClient, string>();

export const useActivities = () => {
  const queryClient = useQueryClient();
  const { user, token, loading: authLoading } = useAuth();
  const {
    scope,
    setScope,
    selectedCity,
    selectedCategory,
    sortOrder,
    searchQuery,
    includePast,
  } = useFilters();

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
      void queryClient.invalidateQueries({ queryKey: ['activities'] });
    }
  }, [authLoading, authIdentitySignature, queryClient]);

  const userDate = getUserTonightDate();
  const viewerKey = user?.id ?? 'guest';
  const trimmedSearch = searchQuery.trim() || undefined;

  const feedQueryKey = useMemo(
    () =>
      [
        'activities',
        'feed',
        viewerKey,
        {
          scope,
          city: selectedCity.city,
          region: selectedCity.region,
          category: selectedCategory,
          sort: sortOrder,
          userDate,
          q: trimmedSearch ?? '',
          includePast: Boolean(includePast),
        },
      ] as const,
    [
      viewerKey,
      scope,
      selectedCity.city,
      selectedCity.region,
      selectedCategory,
      sortOrder,
      userDate,
      trimmedSearch,
      includePast,
    ]
  );

  const myTonightQueryKey = useMemo(
    () => ['activities', 'my-tonight', viewerKey, userDate] as const,
    [viewerKey, userDate]
  );

  const feedQuery = useQuery<GetActivitiesResponse>({
    queryKey: feedQueryKey,
    enabled: !authLoading,
    queryFn: async () => {
      const res = await activitiesApi.getActivities(
        {
          scope,
          city: selectedCity.city,
          region: selectedCity.region,
          category: selectedCategory,
          sort: sortOrder,
          userDate,
          q: trimmedSearch,
          includePast: includePast ? true : undefined,
        },
        ACTIVITIES_FEED_CANCEL_GROUP
      );

      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  const isAuthenticated = Boolean(token && user);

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

  const activities = useMemo(
    () => feedQuery.data?.activities ?? [],
    [feedQuery.data?.activities]
  );

  const myTonightActivities = useMemo(
    () => (isAuthenticated ? myTonightQuery.data?.activities ?? [] : []),
    [isAuthenticated, myTonightQuery.data?.activities]
  );

  const loading = authLoading || feedQuery.isPending;

  const activeTonightDate = feedQuery.data?.activeTonightDate ?? userDate;
  const cutoffHoursRemaining =
    typeof feedQuery.data?.cutoffHoursRemaining === 'number'
      ? feedQuery.data.cutoffHoursRemaining
      : getTimeUntilLocalCutoff().hours;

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
    await queryClient.invalidateQueries({ queryKey: ['activities'] });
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
        (prev) =>
          prev
            ? {
                ...prev,
                activities: [
                  created,
                  ...prev.activities.filter((a) => a.id !== created.id),
                ],
              }
            : prev
      );

      queryClient.setQueryData<GetMyTonightActivitiesResponse>(
        ['activities', 'my-tonight', viewerKey, currentDate],
        (prev) => ({
          activities: [
            created,
            ...(prev?.activities ?? []).filter((a) => a.id !== created.id),
          ],
          slotsUsed: (prev?.activities.length ?? myTonightActivities.length) + 1,
          maxSlots: MAX_TONIGHT_SLOTS,
        })
      );

      void queryClient.invalidateQueries({ queryKey: ['activities'] });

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

  const togglePlusOne = useCallback(
    async (id: number): Promise<TogglePlusOneResult> => {
      if (!token || !user) {
        return {
          ok: false,
          code: ActivityMutationErrorCode.AUTH_REQUIRED,
          error: 'To prevent spam, only registered accounts can +1 activities.',
        };
      }

      const targetActivity = activities.find((act) => act.id === id);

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
        prev
          ? {
              ...prev,
              activities: prev.activities.map((act) =>
                act.id === id
                  ? {
                      ...act,
                      hasPlusOned: !wasPlusOned,
                      plusOnesCount: wasPlusOned
                        ? Math.max(0, act.plusOnesCount - 1)
                        : act.plusOnesCount + 1,
                    }
                  : act
              ),
            }
          : prev
      );

      if (targetActivity) {
        if (!wasPlusOned) {
          queryClient.setQueryData<GetMyTonightActivitiesResponse>(
            myTonightQueryKey,
            (prev) => ({
              activities: [
                { ...targetActivity, hasPlusOned: true },
                ...(prev?.activities ?? []).filter((p) => p.id !== id),
              ],
              slotsUsed: (prev?.activities.length ?? myTonightActivities.length) + 1,
              maxSlots: MAX_TONIGHT_SLOTS,
            })
          );
        } else {
          queryClient.setQueryData<GetMyTonightActivitiesResponse>(
            myTonightQueryKey,
            (prev) => ({
              activities: (prev?.activities ?? []).filter((p) => p.id !== id),
              slotsUsed: Math.max(
                0,
                (prev?.activities.length ?? myTonightActivities.length) - 1
              ),
              maxSlots: MAX_TONIGHT_SLOTS,
            })
          );
        }
      }

      const plusRes = await activitiesApi.togglePlusOne(id, currentDate);

      if (!plusRes.ok) {
        await refreshActivities();
        return {
          ok: false,
          code: ActivityMutationErrorCode.REQUEST_FAILED,
          error: extractErrorMessage(plusRes.error, 'Failed to update plan'),
        };
      }

      const data = plusRes.data;
      queryClient.setQueryData<GetActivitiesResponse>(feedQueryKey, (prev) =>
        prev
          ? {
              ...prev,
              activities: prev.activities.map((act) =>
                act.id === id
                  ? {
                      ...act,
                      plusOnesCount: data.plusOnesCount,
                      hasPlusOned: data.hasPlusOned,
                    }
                  : act
              ),
            }
          : prev
      );
      await queryClient.invalidateQueries({ queryKey: myTonightQueryKey });

      return { ok: true, joined: data.hasPlusOned };
    },
    [
      token,
      user,
      activities,
      myTonightActivities.length,
      feedQueryKey,
      myTonightQueryKey,
      queryClient,
      refreshActivities,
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
        (prev) =>
          prev
            ? {
                ...prev,
                activities: prev.activities.filter((a) => a.id !== id),
                slotsUsed: Math.max(0, prev.activities.length - 1),
              }
            : prev
      );
      await refreshActivities();

      return { ok: true, keptForOthers: Boolean(delRes.data.keptForOthers) };
    },
    [token, user, myTonightQueryKey, queryClient, refreshActivities]
  );

  const adoptIdea = useCallback(
    async (activity: Activity): Promise<AddActivityResult> => {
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
      });
    },
    [token, user, myTonightActivities, addActivity]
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
    activities,
    myTonightActivities,
    loading,
    activeTonightDate,
    cutoffHoursRemaining,
    slots,
    mySlotsUsed,
    mySlotsRemaining,
    maxSlots,
    refreshActivities,
    addActivity,
    togglePlusOne,
    deleteActivity,
    adoptIdea,
  };
};
