import { TimeSlot } from '#shared/types';

/**
 * Numerical sort score for chronological ordering of evening time slots (earliest to latest).
 * Lower number = earlier in the evening.
 * Maps every active TimeSlot to its sort weight.
 */
export const TIME_SLOT_SCORES: Record<TimeSlot, number> = {
  [TimeSlot.SLOT_6_00_PM]: 1800,
  [TimeSlot.SLOT_6_30_PM]: 1830,
  [TimeSlot.SLOT_7_00_PM]: 1900,
  [TimeSlot.SLOT_7_30_PM]: 1930,
  [TimeSlot.SLOT_8_00_PM]: 2000,
  [TimeSlot.SLOT_8_30_PM]: 2030,
  [TimeSlot.SLOT_9_00_PM]: 2100,
  [TimeSlot.LATE_NIGHT]: 2350,
  [TimeSlot.MIDNIGHT]: 2400,
  [TimeSlot.ANYTIME]: 9999,
};

/**
 * Returns a chronological sort value (0-9999) for any time slot.
 * If slot is empty or 'Anytime', it returns 9999 (sorted towards the end).
 */
export const getTimeSlotSortOrder = (slot?: TimeSlot): number => {
  if (!slot || typeof slot !== 'string') {
    return TIME_SLOT_SCORES[TimeSlot.ANYTIME];
  }
  const trimmed = slot.trim();
  if (trimmed in TIME_SLOT_SCORES) {
    return TIME_SLOT_SCORES[trimmed as TimeSlot];
  }

  // Attempt 12-hour or 24-hour time parsing fallback
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const isPM = match12[3].toUpperCase() === 'PM';
    if (isPM && hours < 12) {
      hours += 12;
    }
    if (!isPM && hours === 12) {
      hours = 0;
    }
    // For overnight times like 1 AM, sort after midnight
    if (hours < 5) {
      hours += 24;
    }
    return hours * 100 + minutes;
  }

  return TIME_SLOT_SCORES[TimeSlot.ANYTIME];
};

/**
 * Cleanly formats a time slot for display in badges or labels.
 */
export const formatTimeSlotLabel = (slot?: TimeSlot): string => {
  if (!slot || typeof slot !== 'string' || slot.trim().toLowerCase() === TimeSlot.ANYTIME.toLowerCase()) {
    return 'Anytime Tonight';
  }
  return slot.trim();
};

/**
 * Determines whether a time slot has a specific pinned time (vs Anytime).
 */
export const isSpecificTimeSlot = (slot?: TimeSlot): boolean => {
  if (!slot || typeof slot !== 'string') {
    return false;
  }
  const clean = slot.trim();
  return clean !== '' && clean !== TimeSlot.ANYTIME && clean.toLowerCase() !== 'anytime';
};
