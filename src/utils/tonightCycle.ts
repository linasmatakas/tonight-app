/**
 * Tonight Cycle & 6:00 AM Cutoff Management
 *
 * In nightlife and evening planning, a "tonight" cycle spans the evening through the night
 * and extends past midnight until 6:00 AM sunrise in the user's local time.
 *
 * User Local Cutoff Rule:
 * - 00:00:00 to 05:59:59 (Late night / Wee hours):
 *   The active "tonight" cycle is the night that started yesterday evening.
 *   Activities from yesterday evening remain live and valid until 6:00 AM.
 *
 * - 06:00:00 and beyond (Morning through late evening):
 *   Yesterday's night has officially ended (6:00 AM cutoff passed).
 *   The active "tonight" cycle transitions to today's date.
 *   Yesterday's activities expire and are archived.
 *
 * Note: We intentionally avoid arbitrary hardcoded city-to-timezone mappings (which only
 * partially solve US cities and break global users). Instead, we align directly with the user's
 * local clock.
 */

/**
 * Formats a Date object to YYYY-MM-DD in the user's local time.
 */
export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calculates the active "tonight" date string (YYYY-MM-DD) based on the user's local time,
 * accounting for the 6:00 AM sunrise cutoff.
 */
export function getUserTonightDate(date: Date = new Date()): string {
  const d = new Date(date);
  if (d.getHours() < 6) {
    // Before 6:00 AM: the night started yesterday evening
    d.setDate(d.getDate() - 1);
  }
  return formatLocalDate(d);
}

/**
 * Backwards compatible alias for getUserTonightDate.
 */
export function getActiveTonightDate(date: Date = new Date()): string {
  return getUserTonightDate(date);
}

/**
 * Checks whether an activity has passed its 6:00 AM cutoff according to the user's time.
 */
export function isActivityExpired(
  activityDate: string,
  userTonightDate: string = getUserTonightDate()
): boolean {
  if (!activityDate) return false;
  return activityDate < userTonightDate;
}

/**
 * Returns hours and minutes remaining until the next 6:00 AM cutoff in user's local time.
 */
export function getTimeUntilLocalCutoff(now: Date = new Date()): {
  hours: number;
  minutes: number;
} {
  const hours = now.getHours();
  const minutes = now.getMinutes();
  let hoursUntil: number;
  if (hours < 6) {
    hoursUntil = 5 - hours;
  } else {
    hoursUntil = 24 - hours + 5;
  }
  const minutesUntil = 60 - minutes;
  return {
    hours: Math.max(0, hoursUntil + (minutesUntil === 60 ? 1 : 0)),
    minutes: minutesUntil === 60 ? 0 : minutesUntil,
  };
}

/**
 * Backwards compatible alias for getTimeUntilLocalCutoff.
 */
export function getTimeUntilNextCutoff(_timezone?: string, now: Date = new Date()): {
  hours: number;
  minutes: number;
} {
  return getTimeUntilLocalCutoff(now);
}
