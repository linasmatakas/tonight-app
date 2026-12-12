import {
  ActivityCategory,
  ActivityVibe,
  AddActivityRequest,
  CityOption,
  Coordinates,
  PlanScope,
  TimeSlot,
} from '#shared/types';

export interface ActivityFormValues {
  title: string;
  category?: ActivityCategory;
  scope: PlanScope;
  venueOrPlace?: string;
  venueAddress?: string;
  coords?: Coordinates;
  timeSlot?: TimeSlot;
  vibe: ActivityVibe;
  useAlias: boolean;
}

/**
 * Pure mapper converting validated AddActivityModal form values and active city
 * into a normalized AddActivityRequest payload.
 */
export const buildAddActivityRequest = (
  data: ActivityFormValues,
  selectedCity?: Pick<CityOption, 'city' | 'region' | 'country'>,
): AddActivityRequest => {
  const isHome = data.scope === PlanScope.HOME;
  return {
    title: data.title,
    category: data.category as ActivityCategory,
    scope: data.scope,
    venueOrPlace: data.venueOrPlace || undefined,
    venueAddress: isHome ? undefined : data.venueAddress || undefined,
    lat: isHome ? undefined : data.coords?.lat,
    lng: isHome ? undefined : data.coords?.lng,
    timeSlot: data.timeSlot && data.timeSlot !== TimeSlot.ANYTIME ? data.timeSlot : undefined,
    vibe: data.vibe,
    useAlias: data.useAlias,
    city: isHome ? undefined : selectedCity?.city,
    region: isHome ? undefined : selectedCity?.region,
    country: isHome ? undefined : selectedCity?.country || undefined,
  };
};
