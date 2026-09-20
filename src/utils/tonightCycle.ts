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

import { TonightCutoffRemaining } from '../types';

/**
 * Formats a Date object to YYYY-MM-DD in the user's local time.
 */
export const formatLocalDate = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Calculates the active "tonight" date string (YYYY-MM-DD) based on the user's local time,
 * accounting for the 6:00 AM sunrise cutoff.
 */
export const getUserTonightDate = (date: Date = new Date()): string => {
  const d = new Date(date);
  if (d.getHours() < 6) {
    // Before 6:00 AM: the night started yesterday evening
    d.setDate(d.getDate() - 1);
  }
  return formatLocalDate(d);
};

/**
 * Backwards compatible alias for getUserTonightDate.
 */
export const getActiveTonightDate = (date: Date = new Date()): string => {
  return getUserTonightDate(date);
};

/**
 * Checks whether an activity has passed its 6:00 AM cutoff according to the user's time.
 * Accepts Date objects for strict type safety.
 */
export const isActivityExpired = (
  activityDate: Date | string,
  userTonight: Date | string = new Date()
): boolean => {
  if (!activityDate) {
    return false;
  }

  // If activityDate is already a YYYY-MM-DD date string
  if (typeof activityDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(activityDate)) {
    const userDateStr = typeof userTonight === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(userTonight)
      ? userTonight
      : getUserTonightDate(typeof userTonight === 'string' ? new Date(userTonight) : userTonight);
    return activityDate < userDateStr;
  }

  const actDateObj = typeof activityDate === 'string' ? new Date(activityDate) : activityDate;
  const userTonightObj = typeof userTonight === 'string' ? new Date(userTonight) : userTonight;

  const actTonightDate = getUserTonightDate(actDateObj);
  const userTonightDate = getUserTonightDate(userTonightObj);

  return actTonightDate < userTonightDate;
};

/**
 * Returns hours and minutes remaining until the next 6:00 AM cutoff in user's local time,
 * along with the exact cutoff Date instance.
 */
export const getTimeUntilLocalCutoff = (now: Date = new Date()): TonightCutoffRemaining => {
  const cutoff = new Date(now);
  if (cutoff.getHours() < 6) {
    cutoff.setHours(6, 0, 0, 0);
  } else {
    cutoff.setDate(cutoff.getDate() + 1);
    cutoff.setHours(6, 0, 0, 0);
  }

  const diffMs = Math.max(0, cutoff.getTime() - now.getTime());
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  return {
    hours,
    minutes,
    cutoffDate: cutoff,
  };
};

/**
 * Backwards compatible alias for getTimeUntilLocalCutoff.
 */
export const getTimeUntilNextCutoff = (
  _timezone?: string,
  now: Date = new Date()
): TonightCutoffRemaining => {
  return getTimeUntilLocalCutoff(now);
};
