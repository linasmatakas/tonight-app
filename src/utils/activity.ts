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
 * Universal helper: Resolves the display label for an at-home space or cozy nook.
 * Displays whatever custom space the user entered, falling back to 'At Home' only if omitted or empty.
 */
export const getHomeSpaceDisplay = (venueOrPlace?: string): string => {
  const trimmed = venueOrPlace?.trim();
  return trimmed || 'At Home';
};

/**
 * Pure mapper converting validated AddActivityModal form values and active city
 * into a normalized AddActivityRequest payload.
 */
export const buildAddActivityRequest = (
  data: ActivityFormValues,
  selectedCity: Pick<CityOption, 'city' | 'region'>
): AddActivityRequest => {
  const isHome = data.scope === PlanScope.HOME;
  return {
    title: data.title,
    category: data.category as ActivityCategory,
    scope: data.scope,
    venueOrPlace: data.venueOrPlace || undefined,
    venueAddress: isHome ? undefined : (data.venueAddress || undefined),
    lat: isHome ? undefined : data.coords?.lat,
    lng: isHome ? undefined : data.coords?.lng,
    timeSlot: data.timeSlot && data.timeSlot !== TimeSlot.ANYTIME ? data.timeSlot : undefined,
    vibe: data.vibe,
    useAlias: data.useAlias,
    city: selectedCity.city,
    region: selectedCity.region,
  };
};


