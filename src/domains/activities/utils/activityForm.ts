import type { z } from 'zod';
import {
  Activity,
  ActivityCategory,
  ActivityVibe,
  AddActivityRequest,
  AddModalInitialData,
  Coordinates,
  LocationKind,
  PlanScope,
  TimeSlot,
  User,
  type UserLocation,
} from '#shared/types';
import { resolveCategoryForScope } from '#shared/data/categories';
import type { createActivityFormSchema } from '#shared/schemas/activities';
import { hasValidCoordinates } from '#shared/utils/geo';

export enum ActivityEditState {
  HIDDEN = 'hidden',
  EDITABLE = 'editable',
  LOCKED = 'locked',
  WRONG_CITY = 'wrong_city',
}

export const EDIT_PLAN_TOOLTIP = 'Edit plan details';
export const EDIT_LOCKED_TOOLTIP = 'Locked — details can’t be edited once someone else joins';

export function getActivityEditState(
  activity: Pick<Activity, 'isAuthor' | 'isExpired' | 'plusOnesCount' | 'scope' | 'city' | 'region'>,
  currentLocation?: Pick<UserLocation, 'city' | 'region'>,
): ActivityEditState {
  if (!activity.isAuthor || activity.isExpired) {
    return ActivityEditState.HIDDEN;
  }
  if (activity.plusOnesCount > 1) {
    return ActivityEditState.LOCKED;
  }
  if (activity.scope !== PlanScope.HOME && activity.city && currentLocation?.city) {
    const sameCity = activity.city.trim().toLowerCase() === currentLocation.city.trim().toLowerCase();
    const sameRegion =
      !activity.region ||
      !currentLocation.region ||
      activity.region.trim().toLowerCase() === currentLocation.region.trim().toLowerCase();
    if (!sameCity || !sameRegion) {
      return ActivityEditState.WRONG_CITY;
    }
  }
  return ActivityEditState.EDITABLE;
}

export function getActivityEditTooltip(editState: ActivityEditState, activityCity?: string): string {
  if (editState === ActivityEditState.LOCKED) {
    return EDIT_LOCKED_TOOLTIP;
  }
  if (editState === ActivityEditState.WRONG_CITY && activityCity) {
    return `Switch back to ${activityCity} to edit this plan`;
  }
  return EDIT_PLAN_TOOLTIP;
}

export interface ActivityFormValues {
  title: string;
  category: ActivityCategory;
  scope: PlanScope;
  venueOrPlace: string;
  venueAddress: string;
  locationKind?: LocationKind;
  coords?: Coordinates;
  timeSlot: TimeSlot;
  vibe: ActivityVibe;
  useAlias: boolean;
}

export interface ResolvedActivityModalState {
  editActivityId?: number;
  targetSlot?: number;
  defaultValues: ActivityFormValues;
}

/**
 * Pure boundary mapper turning a discriminated create/edit modal payload
 * into normalized `AddActivityModal` form defaults and target identifiers.
 */
export function resolveActivityModalState(
  payload: AddModalInitialData | undefined,
  user: User | undefined,
): ResolvedActivityModalState {
  if (payload?.editActivity) {
    const activity = payload.editActivity;
    const scope = activity.scope ?? PlanScope.CITY;
    return {
      editActivityId: activity.id,
      targetSlot: payload.slot ?? activity.slot,
      defaultValues: {
        title: activity.title,
        category: resolveCategoryForScope(activity.category, scope),
        scope,
        venueOrPlace: activity.venueOrPlace ?? '',
        venueAddress: activity.venueAddress ?? '',
        locationKind: activity.locationKind,
        coords: hasValidCoordinates(activity) ? { lat: activity.lat, lng: activity.lng } : undefined,
        timeSlot: activity.timeSlot ?? TimeSlot.ANYTIME,
        vibe: activity.vibe ?? ActivityVibe.CHILL,
        useAlias: activity.usedAlias !== false,
      },
    };
  }

  const scope = payload?.scope ?? PlanScope.CITY;
  return {
    editActivityId: undefined,
    targetSlot: payload?.slot,
    defaultValues: {
      title: payload?.title ?? '',
      category: resolveCategoryForScope(payload?.category, scope),
      scope,
      venueOrPlace: payload?.venueOrPlace ?? '',
      venueAddress: payload?.venueAddress ?? '',
      locationKind: payload?.locationKind,
      coords: payload?.coords,
      timeSlot: TimeSlot.ANYTIME,
      vibe: ActivityVibe.CHILL,
      useAlias: user?.useAlias !== false,
    },
  };
}

type ValidatedActivityFormData = z.infer<typeof createActivityFormSchema>;

/**
 * Pure mapper converting validated AddActivityModal form values
 * into a normalized AddActivityRequest payload (city metadata is server-derived).
 */
export const buildAddActivityRequest = (data: ValidatedActivityFormData): AddActivityRequest => {
  const isHome = data.scope === PlanScope.HOME;
  return {
    title: data.title,
    category: data.category,
    scope: data.scope,
    venueOrPlace: data.venueOrPlace,
    venueAddress: isHome ? undefined : data.venueAddress,
    locationKind: isHome ? undefined : data.locationKind,
    lat: isHome ? undefined : data.coords?.lat,
    lng: isHome ? undefined : data.coords?.lng,
    timeSlot: data.timeSlot && data.timeSlot !== TimeSlot.ANYTIME ? data.timeSlot : undefined,
    vibe: data.vibe,
    useAlias: data.useAlias,
  };
};
