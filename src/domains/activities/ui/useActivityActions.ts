import { useCallback, useMemo } from 'react';
import {
  Activity,
  AddActivityRequest,
  ModalType,
  PlanScope,
  ScopeFilter,
} from '#shared/types';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useActivityFeedFilters } from '../store/useActivityFeedFilters';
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

function useActivitiesFeedFiltersInput(): ActivitiesFeedFilterInput {
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const scope = useActivityFeedFilters((s) => s.scope);
  const selectedCategory = useActivityFeedFilters((s) => s.selectedCategory);
  const sortOrder = useActivityFeedFilters((s) => s.sortOrder);
  const searchQuery = useActivityFeedFilters((s) => s.searchQuery);
  const includePast = useActivityFeedFilters((s) => s.includePast);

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
 * Private UI feed hook wiring Auth + Places City + Activity Filters into
 * the private `useActivitiesFeed` state hook for feed-rendering components.
 */
export function useActivitiesFeedView() {
  const user = useAuth((s) => s.user);
  const authLoading = useAuth((s) => s.loading);
  const filters = useActivitiesFeedFiltersInput();

  return useActivitiesFeed({
    viewerKey: user?.id ?? 'guest',
    authLoading,
    filters,
  });
}

/**
 * Private UI action controller for the `activities` domain.
 * Centralizes mutation result -> Toast + AuthModal + feed scope sync side effects
 * so individual UI components and headless stores stay cleanly decoupled.
 */
export function useActivityActions() {
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const filters = useActivitiesFeedFiltersInput();
  const scope = useActivityFeedFilters((s) => s.scope);
  const setScope = useActivityFeedFilters((s) => s.setScope);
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
  const openModal = useModal((s) => s.openModal);
  const triggerToast = useToast((s) => s.triggerToast);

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
      if (res.ok) {
        syncScopeWithPlan(res.activity.scope ?? payload.scope);
      }
      dispatchFeedback(resolveAddActivityFeedback(res));
      return res;
    },
    [addActivity, syncScopeWithPlan, dispatchFeedback]
  );

  const runAdoptIdea = useCallback(
    async (activity: Activity): Promise<AddActivityResult> => {
      const res = await adoptIdea(activity);
      if (res.ok) {
        syncScopeWithPlan(res.activity.scope ?? activity.scope);
      }
      dispatchFeedback(resolveAdoptIdeaFeedback(res));
      return res;
    },
    [adoptIdea, syncScopeWithPlan, dispatchFeedback]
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
