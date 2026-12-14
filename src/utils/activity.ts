import { FeedTimeWindow, LocationKind, TimeSlot } from '#shared/types';
import { hasValidCoordinates } from './geo';

export const PINNED_SPOT_LABEL = 'Pinned spot';

export interface ActivityLocationDisplay {
  hasCoords: boolean;
  kind?: LocationKind;
  label?: string;
}

/**
 * Resolves consistent location kind, coordinate availability, and display label
 * across Feed cards, Tonight Itinerary slots, and Map overlays.
 */
export function resolveActivityLocationDisplay(activity: {
  venueOrPlace?: string;
  lat?: number;
  lng?: number;
  locationKind?: LocationKind;
}): ActivityLocationDisplay {
  const hasCoords = hasValidCoordinates(activity);
  const trimmedPlace = activity.venueOrPlace?.trim();

  if (hasCoords) {
    let kind: LocationKind;
    if (activity.locationKind === LocationKind.CUSTOM_PIN || activity.locationKind === LocationKind.VENUE) {
      kind = activity.locationKind;
    } else {
      kind = trimmedPlace ? LocationKind.VENUE : LocationKind.CUSTOM_PIN;
    }
    return {
      hasCoords: true,
      kind,
      label: trimmedPlace || PINNED_SPOT_LABEL,
    };
  }

  if (trimmedPlace) {
    return {
      hasCoords: false,
      kind: LocationKind.TEXT_ONLY,
      label: trimmedPlace,
    };
  }

  return { hasCoords: false };
}

/**
 * Universal helper: Resolves the display label for an at-home space or cozy nook.
 * Displays whatever custom space the user entered, falling back to 'At Home' only if omitted or empty.
 */
export const getHomeSpaceDisplay = (venueOrPlace?: string): string => {
  const trimmed = venueOrPlace?.trim();
  return trimmed || 'At Home';
};

const EARLY_TIME_SLOTS: ReadonlySet<TimeSlot> = new Set<TimeSlot>([
  TimeSlot.SLOT_6_00_PM,
  TimeSlot.SLOT_6_30_PM,
  TimeSlot.SLOT_7_00_PM,
  TimeSlot.SLOT_7_30_PM,
]);

const PRIME_TIME_SLOTS: ReadonlySet<TimeSlot> = new Set<TimeSlot>([
  TimeSlot.SLOT_8_00_PM,
  TimeSlot.SLOT_8_30_PM,
  TimeSlot.SLOT_9_00_PM,
]);

const LATE_TIME_SLOTS: ReadonlySet<TimeSlot> = new Set<TimeSlot>([TimeSlot.LATE_NIGHT, TimeSlot.MIDNIGHT]);

/**
 * Checks whether an activity's time slot falls within the selected tonight time window.
 */
export function matchesTimeWindow(timeSlot: TimeSlot | undefined, timeWindow: FeedTimeWindow | undefined): boolean {
  if (!timeWindow || timeWindow === FeedTimeWindow.ALL) {
    return true;
  }
  if (!timeSlot || timeSlot === TimeSlot.ANYTIME) {
    return false;
  }
  if (timeWindow === FeedTimeWindow.EARLY) {
    return EARLY_TIME_SLOTS.has(timeSlot);
  }
  if (timeWindow === FeedTimeWindow.PRIME) {
    return PRIME_TIME_SLOTS.has(timeSlot);
  }
  return LATE_TIME_SLOTS.has(timeSlot);
}
