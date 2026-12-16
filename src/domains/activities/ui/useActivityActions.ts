import { useCallback, useMemo } from 'react';
import {
  Activity,
  AddActivityRequest,
  AuthPromptReason,
  FeedViewMode,
  MapBounds,
  PlanScope,
  PlusOneAction,
  ScopeFilter,
  UpdateActivityRequest,
} from '#shared/types';
import { useToast } from '#shared/store/ui';
import { requireAuth, useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useFeedFilters } from './useFeedFilters';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { useActivitiesFeed, type ActivitiesFeedFilterInput } from '../state/useActivitiesFeed';
import { useActivitiesMap, type ActivitiesMapFilterInput } from '../state/useActivitiesMap';
import { useActivityFeedMutations } from '../state/useActivityFeedMutations';
import {
  ActivityMutationErrorCode,
  resolveAddActivityFeedback,
  resolveAdoptIdeaFeedback,
  resolveDeleteActivityFeedback,
  resolveMoveSlotFeedback,
  resolveTogglePlusOneFeedback,
  resolveUpdateActivityFeedback,
  type ActivityMutationFeedback,
  type AddActivityResult,
  type DeleteActivityResult,
  type MoveSlotResult,
  type TogglePlusOneResult,
  type UpdateActivityResult,
} from '../utils/activityFeedback';

function useActivitiesFeedFiltersInput(): ActivitiesFeedFilterInput {
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { scope, categories, timeWindow, sort, q, past, unpinned, mapBoundsParam } = useFeedFilters();
  const isCityScope = scope === ScopeFilter.CITY;
  const activeCity = isCityScope ? (selectedCity?.city ?? '') : '';
  const activeRegion = isCityScope ? (selectedCity?.region ?? '') : '';

  return useMemo(
    () => ({
      scope,
      city: activeCity,
      region: activeRegion,
      categories,
      timeWindow,
      sort,
      q,
      past: Boolean(past),
      unpinned: Boolean(unpinned),
      bounds: unpinned ? mapBoundsParam : undefined,
    }),
    [scope, activeCity, activeRegion, categories, timeWindow, sort, q, past, unpinned, mapBoundsParam],
  );
}

/**
 * Private UI feed hook wiring Auth + Places City + Activity Filters into
 * the private `useActivitiesFeed` state hook for feed-rendering components.
 */
export function useActivitiesFeedView() {
  const authLoading = useAuth((s) => s.loading);
  const filters = useActivitiesFeedFiltersInput();
  const { view } = useFeedFilters();

  return useActivitiesFeed({
    authLoading,
    filters,
    enabled: view !== FeedViewMode.MAP && (filters.scope !== ScopeFilter.CITY || Boolean(filters.city)),
    paginated: true,
  });
}

/**
 * Private UI spatial map hook wiring Auth + Places City + Activity Filters
 * (excluding sort) into the private `useActivitiesMap` state hook.
 */
export function useActivitiesMapView(bounds?: MapBounds, zoom?: number) {
  const authLoading = useAuth((s) => s.loading);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { scope, categories, timeWindow, q, past, view } = useFeedFilters();
  const isCityScope = scope === ScopeFilter.CITY;
  const activeCity = isCityScope ? (selectedCity?.city ?? '') : '';
  const activeRegion = isCityScope ? (selectedCity?.region ?? '') : '';

  const filters: ActivitiesMapFilterInput = useMemo(
    () => ({
      scope,
      city: activeCity,
      region: activeRegion,
      categories,
      timeWindow,
      q,
      past: Boolean(past),
    }),
    [scope, activeCity, activeRegion, categories, timeWindow, q, past],
  );

  return useActivitiesMap({
    authLoading,
    filters,
    bounds,
    zoom,
    enabled: view === FeedViewMode.MAP && (filters.scope !== ScopeFilter.CITY || Boolean(filters.city)),
  });
}

/**
 * Private UI action controller for the `activities` domain.
 * Centralizes mutation result -> Toast + AuthModal + feed scope sync side effects
 * so individual UI components and headless stores stay cleanly decoupled.
 */
export function useActivityActions() {
  const getAuthSession = useCallback(() => {
    const { user } = useAuth.getState();
    return { user };
  }, []);
  const { scope, setScope } = useFeedFilters();
  const { myTonightActivities, addActivity, updateActivity, deleteActivity, moveSlot, isMovingSlot } =
    useTonightItinerary();
  const { togglePlusOne, adoptIdea } = useActivityFeedMutations({
    getAuthSession,
    myTonightActivities,
    addActivity,
  });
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
        void requireAuth(feedback.authPromptReason);
      }
      if (feedback.toast) {
        triggerToast(feedback.toast.title, feedback.toast.message, feedback.toast.variant);
      }
    },
    [triggerToast],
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

  const runUpdateActivity = useCallback(
    async (id: number, payload: UpdateActivityRequest): Promise<UpdateActivityResult> => {
      const res = await updateActivity(id, payload);
      dispatchFeedback(resolveUpdateActivityFeedback(res));
      return res;
    },
    [updateActivity, dispatchFeedback],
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
    async (id: number, action: PlusOneAction): Promise<TogglePlusOneResult> => {
      if (!useAuth.getState().user) {
        if (!(await requireAuth(AuthPromptReason.PLUS_ONE))) {
          return {
            ok: false,
            code: ActivityMutationErrorCode.AUTH_REQUIRED,
            error: '',
          };
        }
        const res = await togglePlusOne(id, PlusOneAction.JOIN, { skipOptimistic: true });
        dispatchFeedback(resolveTogglePlusOneFeedback(res));
        return res;
      }

      const res = await togglePlusOne(id, action);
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
    runUpdateActivity,
    runAdoptIdea,
    runTogglePlusOne,
    runDeleteActivity,
    runMoveSlot,
    isMovingSlot,
  };
}
