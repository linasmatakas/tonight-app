import { useCallback, useMemo } from 'react';
import {
  Activity,
  AddActivityRequest,
  Breakpoint,
  FeedViewMode,
  ModalType,
  PlanScope,
  ScopeFilter,
} from '#shared/types';
import { useBreakpoint } from '#shared/hooks/ui';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useFeedFilters } from './useFeedFilters';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { FEED_WAVE_PAGE_SIZE_DESKTOP, FEED_WAVE_PAGE_SIZE_MOBILE } from '../utils/feedWaveConfig';
import {
  useActivitiesFeed,
  useActivityFeedMutations,
  type ActivitiesFeedFilterInput,
} from '../state/useActivitiesFeed';
import {
  resolveAddActivityFeedback,
  resolveAdoptIdeaFeedback,
  resolveDeleteActivityFeedback,
  resolveMoveSlotFeedback,
  resolveTogglePlusOneFeedback,
  type ActivityMutationFeedback,
  type AddActivityResult,
  type DeleteActivityResult,
  type MoveSlotResult,
  type TogglePlusOneResult,
} from '../utils/activityFeedback';

function useActivitiesFeedFiltersInput(): ActivitiesFeedFilterInput {
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { scope, category, sort, q, past } = useFeedFilters();

  return useMemo(
    () => ({
      scope,
      city: selectedCity.city,
      region: selectedCity.region,
      category,
      sort,
      q,
      past: Boolean(past),
    }),
    [scope, selectedCity.city, selectedCity.region, category, sort, q, past],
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
  const { view } = useFeedFilters();
  const isDesktop = useBreakpoint(Breakpoint.LG);

  return useActivitiesFeed({
    viewerKey: user?.id ?? 'guest',
    authLoading,
    filters,
    paginated: view !== FeedViewMode.MAP,
    pageSize: isDesktop ? FEED_WAVE_PAGE_SIZE_DESKTOP : FEED_WAVE_PAGE_SIZE_MOBILE,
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
  const { scope, setScope } = useFeedFilters();
  const {
    myTonightActivities,
    addActivity,
    deleteActivity,
    moveSlot,
    isMovingSlot,
    deletingActivityId,
    refreshActivities,
  } = useTonightItinerary();
  const { togglePlusOne, adoptIdea } = useActivityFeedMutations({
    user,
    token,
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
      } else if (targetScope === PlanScope.CITY && scope === ScopeFilter.HOME) {
        setScope(ScopeFilter.CITY);
      }
    },
    [scope, setScope],
  );

  const dispatchFeedback = useCallback(
    (feedback: ActivityMutationFeedback) => {
      if (feedback.authPromptReason) {
        openModal(ModalType.AUTH, feedback.authPromptReason);
      }
      if (feedback.toast) {
        triggerToast(feedback.toast.title, feedback.toast.message, feedback.toast.variant);
      }
    },
    [openModal, triggerToast],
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
    [addActivity, syncScopeWithPlan, dispatchFeedback],
  );

  const runAdoptIdea = useCallback(
    async (activity: Activity, slot?: number): Promise<AddActivityResult> => {
      const res = await adoptIdea(activity, slot);
      if (res.ok) {
        syncScopeWithPlan(res.activity.scope ?? activity.scope);
      }
      dispatchFeedback(resolveAdoptIdeaFeedback(res));
      return res;
    },
    [adoptIdea, syncScopeWithPlan, dispatchFeedback],
  );

  const runTogglePlusOne = useCallback(
    async (id: number): Promise<TogglePlusOneResult> => {
      const res = await togglePlusOne(id);
      dispatchFeedback(resolveTogglePlusOneFeedback(res));
      return res;
    },
    [togglePlusOne, dispatchFeedback],
  );

  const runDeleteActivity = useCallback(
    async (id: number): Promise<DeleteActivityResult> => {
      const res = await deleteActivity(id);
      dispatchFeedback(resolveDeleteActivityFeedback(res));
      return res;
    },
    [deleteActivity, dispatchFeedback],
  );

  const runMoveSlot = useCallback(
    async (fromSlot: number, toSlot: number): Promise<MoveSlotResult> => {
      const res = await moveSlot(fromSlot, toSlot);
      dispatchFeedback(resolveMoveSlotFeedback(res));
      return res;
    },
    [moveSlot, dispatchFeedback],
  );

  return {
    runAddActivity,
    runAdoptIdea,
    runTogglePlusOne,
    runDeleteActivity,
    runMoveSlot,
    isMovingSlot,
    deletingActivityId,
  };
}
