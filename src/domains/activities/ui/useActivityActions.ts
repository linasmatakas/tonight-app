import { useCallback, useMemo } from 'react';
import { Activity, AddActivityRequest, ModalType } from '#shared/types';
import { useFilters, useModal, useToast } from '#shared/hooks';
import { useAuth } from '#domains/auth';
import { useTonightItinerary } from '../store/useTonightItinerary';
import {
  useActivitiesFeed,
  useActivityFeedMutations,
  type ActivitiesFeedFilterInput,
} from '../state/useActivitiesFeed';
import {
  resolveAddActivityFeedback,
  resolveAdoptIdeaFeedback,
  resolveDeleteActivityFeedback,
  resolveTogglePlusOneFeedback,
  type ActivityMutationFeedback,
  type AddActivityResult,
  type DeleteActivityResult,
  type TogglePlusOneResult,
} from '../utils/activityFeedback';

function useActivitiesFeedFilters(): ActivitiesFeedFilterInput {
  const {
    scope,
    selectedCity,
    selectedCategory,
    sortOrder,
    searchQuery,
    includePast,
  } = useFilters();

  return useMemo(
    () => ({
      scope,
      city: selectedCity.city,
      region: selectedCity.region,
      category: selectedCategory,
      sortOrder,
      searchQuery,
      includePast: Boolean(includePast),
    }),
    [
      scope,
      selectedCity.city,
      selectedCity.region,
      selectedCategory,
      sortOrder,
      searchQuery,
      includePast,
    ]
  );
}

/**
 * Private UI feed hook wiring Auth + Filters into the private `useActivitiesFeed`
 * state hook for feed-rendering components (`MainFeed`, `MatchingPlanNotice`).
 */
export function useActivitiesFeedView() {
  const { user, loading: authLoading } = useAuth();
  const filters = useActivitiesFeedFilters();

  return useActivitiesFeed({
    viewerKey: user?.id ?? 'guest',
    authLoading,
    filters,
  });
}

/**
 * Private UI action controller for the `activities` domain.
 * Centralizes mutation result -> Toast + AuthModal side effects so individual
 * UI components never duplicate result-handling branches.
 */
export function useActivityActions() {
  const { user, token } = useAuth();
  const filters = useActivitiesFeedFilters();
  const {
    myTonightActivities,
    addActivity,
    deleteActivity,
    refreshActivities,
  } = useTonightItinerary();
  const { togglePlusOne, adoptIdea } = useActivityFeedMutations({
    user,
    token,
    filters,
    myTonightActivities,
    addActivity,
    refreshActivities,
  });
  const { openModal } = useModal();
  const { triggerToast } = useToast();

  const dispatchFeedback = useCallback(
    (feedback: ActivityMutationFeedback) => {
      if (feedback.authPromptReason) {
        openModal(ModalType.AUTH, feedback.authPromptReason);
      }
      if (feedback.toast) {
        triggerToast(
          feedback.toast.title,
          feedback.toast.message,
          feedback.toast.variant
        );
      }
    },
    [openModal, triggerToast]
  );

  const runAddActivity = useCallback(
    async (payload: AddActivityRequest): Promise<AddActivityResult> => {
      const res = await addActivity(payload);
      dispatchFeedback(resolveAddActivityFeedback(res));
      return res;
    },
    [addActivity, dispatchFeedback]
  );

  const runAdoptIdea = useCallback(
    async (activity: Activity): Promise<AddActivityResult> => {
      const res = await adoptIdea(activity);
      dispatchFeedback(resolveAdoptIdeaFeedback(res));
      return res;
    },
    [adoptIdea, dispatchFeedback]
  );

  const runTogglePlusOne = useCallback(
    async (id: number): Promise<TogglePlusOneResult> => {
      const res = await togglePlusOne(id);
      dispatchFeedback(resolveTogglePlusOneFeedback(res));
      return res;
    },
    [togglePlusOne, dispatchFeedback]
  );

  const runDeleteActivity = useCallback(
    async (id: number): Promise<DeleteActivityResult> => {
      const res = await deleteActivity(id);
      dispatchFeedback(resolveDeleteActivityFeedback(res));
      return res;
    },
    [deleteActivity, dispatchFeedback]
  );

  return {
    runAddActivity,
    runAdoptIdea,
    runTogglePlusOne,
    runDeleteActivity,
  };
}
