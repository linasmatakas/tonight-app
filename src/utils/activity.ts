import { FeedTimeWindow, TimeSlot } from '#shared/types';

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
