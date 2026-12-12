import { useCallback, useMemo } from 'react';
import {
  Activity,
  AddActivityRequest,
  AuthPromptReason,
  FeedViewMode,
  MapBounds,
  ModalType,
  PlanScope,
  PlusOneAction,
  ScopeFilter,
} from '#shared/types';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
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
  type ActivityMutationFeedback,
  type AddActivityResult,
  type DeleteActivityResult,
  type MoveSlotResult,
  type TogglePlusOneResult,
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
    const { user, token } = useAuth.getState();
    return { user, token };
  }, []);
  const { scope, setScope } = useFeedFilters();
  const { myTonightActivities, addActivity, deleteActivity, moveSlot, isMovingSlot } = useTonightItinerary();
  const { togglePlusOne, adoptIdea } = useActivityFeedMutations({
    getAuthSession,
    myTonightActivities,
    addActivity,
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
        openModal(ModalType.AUTH, { reason: feedback.authPromptReason });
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
    async (id: number, action: PlusOneAction): Promise<TogglePlusOneResult> => {
      const wasGuest = !useAuth.getState().user;
      if (wasGuest) {
        let postAuthResult: TogglePlusOneResult | undefined;
        const authenticated = await useModal.getState().openAuthGate(AuthPromptReason.PLUS_ONE, {
          afterAuth: async () => {
            const res = await togglePlusOne(id, PlusOneAction.JOIN, { skipOptimistic: true });
            dispatchFeedback(resolveTogglePlusOneFeedback(res));
            postAuthResult = res;
          },
        });
        if (!authenticated) {
          return {
            ok: false,
            code: ActivityMutationErrorCode.AUTH_REQUIRED,
            error: '',
          };
        }
        return (
          postAuthResult ?? {
            ok: false,
            code: ActivityMutationErrorCode.REQUEST_FAILED,
            error: 'Could not complete +1 action.',
          }
        );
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
    runAdoptIdea,
    runTogglePlusOne,
    runDeleteActivity,
    runMoveSlot,
    isMovingSlot,
  };
}
