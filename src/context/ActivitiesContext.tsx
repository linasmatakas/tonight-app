import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Activity, AddActivityPayload, AuthPromptReason, ModalType } from '../types';
import { getUserTonightDate, getTimeUntilLocalCutoff } from '../utils/tonightCycle';
import { activitiesApi } from '../services/api';
import { safeCall, extractErrorMessage } from '../services/apiClient';
import { useAuth } from './AuthContext';
import { useFilters } from './FilterContext';
import { useModal } from './ModalContext';

export interface ActivitySlots {
  used: number;
  max: number;
  remaining: number;
}

interface ActivitiesContextType {
  activities: Activity[];
  myTonightActivities: Activity[];
  loading: boolean;
  activeTonightDate: string;
  cutoffHoursRemaining: number;
  slots: ActivitySlots;
  mySlotsUsed: number;
  mySlotsRemaining: number;
  maxSlots: number;
  refreshActivities: () => Promise<void>;
  addActivity: (payload: AddActivityPayload) => Promise<{ success: boolean; activity?: Activity; error?: string }>;
  togglePlusOne: (id: number) => Promise<void>;
  deleteActivity: (id: number) => Promise<void>;
  adoptIdea: (activity: Activity) => Promise<{ success: boolean; error?: string }>;
}

const ActivitiesContext = createContext<ActivitiesContextType | undefined>(undefined);

export const ActivitiesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token, loading: authLoading } = useAuth();
  const { scope, selectedCity, selectedCategory, sortOrder, searchQuery, includePast } = useFilters();
  const { openModal, triggerToast } = useModal();

  const [activities, setActivities] = useState<Activity[]>([]);
  const [myTonightActivities, setMyTonightActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTonightDate, setActiveTonightDate] = useState<string>(getUserTonightDate());
  const [cutoffHoursRemaining, setCutoffHoursRemaining] = useState<number>(getTimeUntilLocalCutoff().hours);

  // Fetch activities (waits for initial auth to resolve so duplicate fetch is eliminated)
  const fetchActivitiesData = useCallback(async () => {
    if (authLoading) {return;}
    const userDate = getUserTonightDate();
    const { data, error } = await safeCall(
      activitiesApi.getActivities({
        scope,
        city: selectedCity.city,
        region: selectedCity.region,
        category: selectedCategory,
        sort: sortOrder,
        userDate,
        q: searchQuery.trim() || undefined,
        includePast: includePast ? true : undefined,
      })
    );

    if (data) {
      setActivities(data.activities);
      if (data.activeTonightDate) {
        setActiveTonightDate(data.activeTonightDate);
      } else {
        setActiveTonightDate(userDate);
      }
      if (typeof data.cutoffHoursRemaining === 'number') {
        setCutoffHoursRemaining(data.cutoffHoursRemaining);
      } else {
        setCutoffHoursRemaining(getTimeUntilLocalCutoff().hours);
      }

      // Also refresh user's 3 tonight plans if logged in
      if (token) {
        const { data: myData } = await safeCall(activitiesApi.getMyTonightActivities(userDate));
        if (myData) {
          setMyTonightActivities(myData.activities);
        }
      }
    } else if (error) {
      console.error('Failed to fetch activities:', error.message);
    }
    setLoading(false);
  }, [authLoading, scope, selectedCity, selectedCategory, sortOrder, searchQuery, includePast, token]);

  const refreshActivities = useCallback(async () => {
    await fetchActivitiesData();
  }, [fetchActivitiesData]);

  useEffect(() => {
    if (!authLoading) {
      void fetchActivitiesData();
    }
  }, [fetchActivitiesData, authLoading]);

  // Add activity (enforces 3 per day limit)
  const addActivity = useCallback(async (payload: AddActivityPayload): Promise<{ success: boolean; activity?: Activity; error?: string }> => {
    if (!token || !user || user.isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      triggerToast('Registration Required 🛡️', 'To prevent spam and advertising, only registered accounts can create tonight plans.');
      return { success: false, error: 'Registration required: Please create a free account to post plans.' };
    }

    if (myTonightActivities.length >= 3) {
      return {
        success: false,
        error: 'Daily limit reached: You can only add 3 activities per day for tonight. Remove one to add another.',
      };
    }

    const userDate = getUserTonightDate();
    const { data, error } = await safeCall(
      activitiesApi.addActivity({
        ...payload,
        date: userDate,
        useAlias: payload.useAlias !== undefined ? payload.useAlias : (user?.useAlias !== false),
        city: payload.city || selectedCity.city,
        region: payload.region || selectedCity.region,
      })
    );

    if (error || !data) {
      const message = extractErrorMessage(error, 'Failed to add activity');
      return { success: false, error: message };
    }

    // Add to current feed and user's tonight list
    setActivities((prev) => [data.activity, ...prev]);
    setMyTonightActivities((prev) => [data.activity, ...prev]);
    triggerToast('Plan locked in for tonight! 🌙', `${3 - (myTonightActivities.length + 1)} slots remaining today.`);
    return { success: true, activity: data.activity };
  }, [token, user, myTonightActivities.length, selectedCity, openModal, triggerToast]);

  // Toggle +1 (Means "I'm doing this too!" -> joins personal tonight itinerary)
  const togglePlusOne = useCallback(async (id: number) => {
    if (!token || !user || user.isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.PLUS_ONE);
      triggerToast('Registration Required 🛡️', 'To prevent spam, only registered accounts can +1 activities.');
      return;
    }

    const targetActivity = activities.find((act) => act.id === id);

    // Past activities that have expired cannot be joined or +1'd
    if (targetActivity?.isExpired) {
      triggerToast('Plan Closed', 'This plan has ended and can no longer be joined.');
      return;
    }

    const wasPlusOned = targetActivity ? !!targetActivity.hasPlusOned : false;

    // If attempting to +1 ("I'm doing this too") and user already used all 3 slots
    if (!wasPlusOned && myTonightActivities.length >= 3) {
      triggerToast('All 3 tonight slots full!', 'Free up a slot in your itinerary to do this too.');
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
        triggerToast('Doing this too! 🔥', 'Locked into your tonight itinerary.');
      } else {
        setMyTonightActivities((prev) => prev.filter((p) => p.id !== id));
        triggerToast('Left plan', 'You freed up a slot in your tonight itinerary.');
      }
    }

    const userDate = getUserTonightDate();
    const { data, error } = await safeCall(activitiesApi.togglePlusOne(id, userDate));

    if (data) {
      // Sync confirmed state from server
      setActivities((prev) =>
        prev.map((act) =>
          act.id === id ? { ...act, plusOnesCount: data.plusOnesCount, hasPlusOned: data.hasPlusOned } : act
        )
      );

      // Re-sync my tonight slots from server
      const { data: myData } = await safeCall(activitiesApi.getMyTonightActivities(userDate));
      if (myData) {
        setMyTonightActivities(myData.activities);
      }
    } else if (error) {
      console.error('Failed to toggle +1:', error);
      refreshActivities();
      const message = extractErrorMessage(error, 'Failed to update plan');
      triggerToast('Notice', message);
    }
  }, [token, user, activities, myTonightActivities, refreshActivities, openModal, triggerToast]);

  // Delete activity or free slot
  const deleteActivity = useCallback(async (id: number) => {
    if (!token || !user || user.isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast('Registration Required 🛡️', 'Only registered accounts can manage plans.');
      return;
    }

    const { data, error } = await safeCall(activitiesApi.deleteActivity(id));
    if (data) {
      setMyTonightActivities((prev) => prev.filter((a) => a.id !== id));
      // Refresh feed activities to reflect updated plus-one count or transferred post
      refreshActivities();
      if (data.keptForOthers) {
        triggerToast('Slot freed 🌙', 'You left this plan. It remains active for the other planners.');
      } else {
        triggerToast('Plan deleted', 'Your plan was removed from tonight.');
      }
    } else if (error) {
      console.error('Failed to delete activity:', error);
      const message = extractErrorMessage(error, 'Failed to remove plan');
      triggerToast('Notice', message);
    }
  }, [token, user, refreshActivities, openModal, triggerToast]);


  // Adopt idea (+1 and add to my 3 activities)
  const adoptIdea = useCallback(async (activity: Activity): Promise<{ success: boolean; error?: string }> => {
    if (!token || !user || user.isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      triggerToast('Registration Required 🛡️', 'To prevent spam, only registered accounts can adopt and post plans.');
      return { success: false, error: 'Registration required' };
    }

    if (myTonightActivities.length >= 3) {
      return {
        success: false,
        error: 'You already have 3 activities planned for tonight! Delete or free one from your itinerary to add this.',
      };
    }

    // Check if already in my plans
    if (myTonightActivities.some((a) => a.title.toLowerCase() === activity.title.toLowerCase())) {
      return { success: false, error: 'This activity is already locked in your tonight plans!' };
    }

    // Add into my personal tonight slots (server automatically joins existing trending activity with +1 if it matches)
    return await addActivity({
      title: activity.title,
      description: activity.description,
      category: activity.category,
      venueOrPlace: activity.venueOrPlace,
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

export const useActivities = () => {
  const context = useContext(ActivitiesContext);
  if (!context) {
    throw new Error('useActivities must be used within an ActivitiesProvider');
  }
  return context;
};
