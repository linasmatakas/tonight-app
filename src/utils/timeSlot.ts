import { TimeSlot } from '../types';

/**
 * Numerical sort score for chronological ordering of evening time slots (earliest to latest).
 * Lower number = earlier in the evening.
 */
const TIME_SLOT_SCORES: Record<string, number> = {
  '5:00 PM': 1700,
  '5:30 PM': 1730,
  '6:00 PM': 1800,
  '6:30 PM': 1830,
  '7:00 PM': 1900,
  '7:30 PM': 1930,
  '8:00 PM': 2000,
  '8:30 PM': 2030,
  '9:00 PM': 2100,
  '9:30 PM': 2130,
  '10:00 PM': 2200,
  '10:30 PM': 2230,
  '11:00 PM': 2300,
  '11:30 PM': 2330,
  'Late Night': 2350,
  'Midnight': 2400,
  '1:00 AM': 2500,
  '2:00 AM': 2600,
  'Anytime': 9999,
};

/**
 * Returns a chronological sort value (0-9999) for any time slot.
 * If slot is empty or 'Anytime', it returns 9999 (sorted towards the end).
 */
export function getTimeSlotSortOrder(slot?: TimeSlot | string | null): number {
  if (!slot || typeof slot !== 'string') return 9999;
  const trimmed = slot.trim();
  if (trimmed in TIME_SLOT_SCORES) {
    return TIME_SLOT_SCORES[trimmed];
  }

  // Attempt 12-hour or 24-hour time parsing fallback
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const isPM = match12[3].toUpperCase() === 'PM';
    if (isPM && hours < 12) hours += 12;
    if (!isPM && hours === 12) hours = 0;
    // For overnight times like 1 AM, sort after midnight
    if (hours < 5) hours += 24;
    return hours * 100 + minutes;
  }

  return 9999;
}

/**
 * Cleanly formats a time slot for display in badges or labels.
 */
export function formatTimeSlotLabel(slot?: TimeSlot | string | null): string {
  if (!slot || typeof slot !== 'string' || slot.trim().toLowerCase() === 'anytime') {
    return 'Anytime Tonight';
  }
  return slot.trim();
}

/**
 * Determines whether a time slot has a specific pinned time (vs Anytime).
 */
export function isSpecificTimeSlot(slot?: TimeSlot | string | null): boolean {
  if (!slot || typeof slot !== 'string') return false;
  const clean = slot.trim().toLowerCase();
  return clean !== '' && clean !== 'anytime';
}
