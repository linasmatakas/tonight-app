import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Activity, AddActivityRequest, AuthPromptReason, ModalType, PlanScope, ScopeFilter, ToastVariant } from '#shared/types';
import { getUserTonightDate, getTimeUntilLocalCutoff } from '#shared/utils/tonightCycle';
import { activitiesApi } from '#shared/services/api';
import { api, extractErrorMessage } from '#shared/services/apiClient';
import { useAuth, useFilters, useModal, useToast } from '#shared/hooks';
import { ActivitiesContext, ActivitySlots } from './activitiesContextDef';

const ACTIVITIES_FEED_CANCEL_GROUP = 'activities:feed';
const ACTIVITIES_MY_TONIGHT_CANCEL_GROUP = 'activities:my-tonight';

export function ActivitiesProvider({ children }: { children: React.ReactNode }) {
  const { user, token, loading: authLoading } = useAuth();
  const { scope, setScope, selectedCity, selectedCategory, sortOrder, searchQuery, includePast } = useFilters();
  const { openModal } = useModal();
  const { triggerToast } = useToast();

  const syncScopeWithPlan = useCallback(
    (targetScope: PlanScope | undefined) => {
      if (targetScope === PlanScope.HOME && scope !== ScopeFilter.HOME) {
        setScope(ScopeFilter.HOME);
      } else if (targetScope === PlanScope.CITY && scope === ScopeFilter.HOME) {
        setScope(ScopeFilter.CITY);
      }
    },
    [scope, setScope]
  );

  const [activities, setActivities] = useState<Activity[]>([]);
  const [myTonightActivities, setMyTonightActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTonightDate, setActiveTonightDate] = useState<string>(getUserTonightDate());
  const [cutoffHoursRemaining, setCutoffHoursRemaining] = useState<number>(getTimeUntilLocalCutoff().hours);

  // Fetch activities (waits for initial auth to resolve so duplicate fetch is eliminated)
  const fetchActivitiesData = useCallback(async () => {
    if (authLoading) {
      return;
    }
    setLoading(true);
    const userDate = getUserTonightDate();
    const res = await activitiesApi.getActivities(
      {
        scope,
        city: selectedCity.city,
        region: selectedCity.region,
        category: selectedCategory,
        sort: sortOrder,
        userDate,
        q: searchQuery.trim() || undefined,
        includePast: includePast ? true : undefined,
      },
      ACTIVITIES_FEED_CANCEL_GROUP
    );

    if (res.error?.isAborted) {
      return;
    }

    if (res.ok) {
      setActivities(res.data.activities);
      if (res.data.activeTonightDate) {
        setActiveTonightDate(res.data.activeTonightDate);
      } else {
        setActiveTonightDate(userDate);
      }
      if (typeof res.data.cutoffHoursRemaining === 'number') {
        setCutoffHoursRemaining(res.data.cutoffHoursRemaining);
      } else {
        setCutoffHoursRemaining(getTimeUntilLocalCutoff().hours);
      }

      // Also refresh user's 3 tonight plans if logged in
      if (token) {
        const myRes = await activitiesApi.getMyTonightActivities(userDate, ACTIVITIES_MY_TONIGHT_CANCEL_GROUP);
        if (myRes.error?.isAborted) {
          return;
        }
        if (myRes.ok) {
          setMyTonightActivities(myRes.data.activities);
        }
      } else {
        setMyTonightActivities([]);
      }
    }
    setLoading(false);
  }, [authLoading, scope, selectedCity.city, selectedCity.region, selectedCategory, sortOrder, searchQuery, includePast, token]);

  const refreshActivities = useCallback(async () => {
    await fetchActivitiesData();
  }, [fetchActivitiesData]);

  useEffect(() => {
    if (!authLoading) {
      void fetchActivitiesData();
    }
    return () => {
      api.cancel(ACTIVITIES_FEED_CANCEL_GROUP);
      api.cancel(ACTIVITIES_MY_TONIGHT_CANCEL_GROUP);
    };
  }, [fetchActivitiesData, authLoading]);

  // Add activity (enforces 3 per day limit)
  const addActivity = useCallback(async (payload: AddActivityRequest): Promise<{ success: boolean; activity?: Activity; error?: string }> => {
    if (!token || !user) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      triggerToast(
        'Registration Required 🛡️',
        'To prevent spam and advertising, only registered accounts can create tonight plans.',
        ToastVariant.WARNING
      );
      return { success: false, error: 'Registration required: Please create a free account to post plans.' };
    }

    if (myTonightActivities.length >= 3) {
      triggerToast(
        'Daily limit reached',
        'You can only add 3 activities per day for tonight. Remove one to add another.',
        ToastVariant.WARNING
      );
      return {
        success: false,
        error: 'Daily limit reached: You can only add 3 activities per day for tonight. Remove one to add another.',
      };
    }

    const userDate = getUserTonightDate();
    const addRes = await activitiesApi.addActivity({
      ...payload,
      date: userDate,
      useAlias: payload.useAlias !== undefined ? payload.useAlias : (user?.useAlias !== false),
      city: payload.city || selectedCity.city,
      region: payload.region || selectedCity.region,
    });

    if (!addRes.ok) {
      const message = extractErrorMessage(addRes.error, 'Failed to add activity');
      return { success: false, error: message };
    }

    // Add to current feed and user's tonight list, and align feed scope with the new plan
    syncScopeWithPlan(addRes.data.activity.scope ?? payload.scope);
    setActivities((prev) => [addRes.data.activity, ...prev.filter((a) => a.id !== addRes.data.activity.id)]);
    setMyTonightActivities((prev) => [addRes.data.activity, ...prev.filter((a) => a.id !== addRes.data.activity.id)]);
    triggerToast('Plan locked in for tonight! 🌙', `${3 - (myTonightActivities.length + 1)} slots remaining today.`, ToastVariant.SUCCESS);
    return { success: true, activity: addRes.data.activity };
  }, [token, user, myTonightActivities.length, selectedCity.city, selectedCity.region, openModal, triggerToast, syncScopeWithPlan]);

  // Toggle +1 (Means "I'm doing this too!" -> joins personal tonight itinerary)
  const togglePlusOne = useCallback(async (id: number) => {
    if (!token || !user) {
      openModal(ModalType.AUTH, AuthPromptReason.PLUS_ONE);
      triggerToast(
        'Registration Required 🛡️',
        'To prevent spam, only registered accounts can +1 activities.',
        ToastVariant.WARNING
      );
      return;
    }

    const targetActivity = activities.find((act) => act.id === id);

    // Past activities that have expired cannot be joined or +1'd
    if (targetActivity?.isExpired) {
      triggerToast(
        'Plan Closed',
        'This plan has ended and can no longer be joined.',
        ToastVariant.WARNING
      );
      return;
    }

    const wasPlusOned = targetActivity ? !!targetActivity.hasPlusOned : false;

    // If attempting to +1 ("I'm doing this too") and user already used all 3 slots
    if (!wasPlusOned && myTonightActivities.length >= 3) {
      triggerToast(
        'All 3 tonight slots full!',
        'Free up a slot in your itinerary to do this too.',
        ToastVariant.WARNING
      );
      return;
    }

    // Optimistic UI update for feed
    setActivities((prev) =>
      prev.map((act) => {
        if (act.id === id) {
          return {
            ...act,
            hasPlusOned: !wasPlusOned,
            plusOnesCount: wasPlusOned ? Math.max(0, act.plusOnesCount - 1) : act.plusOnesCount + 1,
          };
        }
        return act;
      })
    );

    // Optimistic UI update for my tonight itinerary
    if (targetActivity) {
      if (!wasPlusOned) {
        setMyTonightActivities((prev) => [
          { ...targetActivity, hasPlusOned: true },
          ...prev.filter((p) => p.id !== id),
        ]);
        triggerToast('Doing this too! 🔥', 'Locked into your tonight itinerary.', ToastVariant.SUCCESS);
      } else {
        setMyTonightActivities((prev) => prev.filter((p) => p.id !== id));
        triggerToast('Left plan', 'You freed up a slot in your tonight itinerary.', ToastVariant.INFO);
      }
    }

    const userDate = getUserTonightDate();
    const plusRes = await activitiesApi.togglePlusOne(id, userDate);

    if (plusRes.ok) {
      const data = plusRes.data;
      // Sync confirmed state from server
      setActivities((prev) =>
        prev.map((act) =>
          act.id === id ? { ...act, plusOnesCount: data.plusOnesCount, hasPlusOned: data.hasPlusOned } : act
        )
      );

      // Re-sync my tonight slots from server
      const myRes = await activitiesApi.getMyTonightActivities(userDate);
      if (myRes.ok) {
        setMyTonightActivities(myRes.data.activities);
      }
    } else {
      refreshActivities();
      const message = extractErrorMessage(plusRes.error, 'Failed to update plan');
      triggerToast('Could not update plan', message, ToastVariant.ERROR);
    }
  }, [token, user, activities, myTonightActivities, refreshActivities, openModal, triggerToast]);

  // Delete activity or free slot
  const deleteActivity = useCallback(async (id: number) => {
    if (!token || !user) {
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast(
        'Registration Required 🛡️',
        'Only registered accounts can manage plans.',
        ToastVariant.WARNING
      );
      return;
    }

    const delRes = await activitiesApi.deleteActivity(id);
    if (delRes.ok) {
      setMyTonightActivities((prev) => prev.filter((a) => a.id !== id));
      // Refresh feed activities to reflect updated plus-one count or transferred post
      refreshActivities();
      if (delRes.data.keptForOthers) {
        triggerToast('Slot freed 🌙', 'You left this plan. It remains active for the other planners.', ToastVariant.INFO);
      } else {
        triggerToast('Plan deleted', 'Your plan was removed from tonight.', ToastVariant.INFO);
      }
    } else {
      const message = extractErrorMessage(delRes.error, 'Failed to remove plan');
      triggerToast('Could not remove plan', message, ToastVariant.ERROR);
    }
  }, [token, user, refreshActivities, openModal, triggerToast]);


  // Adopt idea (+1 and add to my 3 activities)
  const adoptIdea = useCallback(async (activity: Activity): Promise<{ success: boolean; error?: string }> => {
    if (!token || !user) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      triggerToast(
        'Registration Required 🛡️',
        'To prevent spam, only registered accounts can adopt and post plans.',
        ToastVariant.WARNING
      );
      return { success: false, error: 'Registration required' };
    }

    if (myTonightActivities.length >= 3) {
      const error = 'You already have 3 activities planned for tonight! Delete or free one from your itinerary to add this.';
      triggerToast('Itinerary full', error, ToastVariant.WARNING);
      return { success: false, error };
    }

    // Check if already in my plans
    if (myTonightActivities.some((a) => a.title.toLowerCase() === activity.title.toLowerCase())) {
      const error = 'This activity is already locked in your tonight plans!';
      triggerToast('Already in your plans', error, ToastVariant.WARNING);
      return { success: false, error };
    }

    // Add into my personal tonight slots (server automatically joins existing trending activity with +1 if it matches)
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
  }, [token, user, myTonightActivities, addActivity, openModal, triggerToast]);

  const mySlotsUsed = myTonightActivities.length;
  const maxSlots = 3;
  const mySlotsRemaining = Math.max(0, maxSlots - mySlotsUsed);
  const slots: ActivitySlots = useMemo(
    () => ({
      used: mySlotsUsed,
      max: maxSlots,
      remaining: mySlotsRemaining,
    }),
    [mySlotsUsed, mySlotsRemaining]
  );

  const value = useMemo(
    () => ({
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
    }),
    [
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
    ]
  );

  return (
    <ActivitiesContext.Provider value={value}>
      {children}
    </ActivitiesContext.Provider>
  );
};

