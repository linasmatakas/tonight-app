import { ALL_FILTER, FeedTimeWindow, HomeCategory } from '#shared/types';
import { matchesTimeWindow } from '#shared/utils/activity';
import { StoredActivity } from '../types';

export interface CommonActivityFilterInput {
  category?: string;
  normalizedQuery?: string;
  timeWindow?: FeedTimeWindow;
}

/**
 * Shared predicate applying category (including relax/cozy alias), tonight time window,
 * and free-text search filtering consistently across feed and spatial map queries.
 */
export function matchesCommonActivityFilters(
  activity: StoredActivity,
  { category, normalizedQuery, timeWindow }: CommonActivityFilterInput,
): boolean {
  if (!matchesTimeWindow(activity.timeSlot, timeWindow)) {
    return false;
  }

  if (category && category !== ALL_FILTER) {
    if (category === HomeCategory.RELAX || category === HomeCategory.COZY) {
      if (activity.category !== HomeCategory.RELAX && activity.category !== HomeCategory.COZY) {
        return false;
      }
    } else if (activity.category !== category) {
      return false;
    }
  }

  if (normalizedQuery) {
    const matchesText =
      activity.title.toLowerCase().includes(normalizedQuery) ||
      Boolean(activity.venueOrPlace && activity.venueOrPlace.toLowerCase().includes(normalizedQuery)) ||
      Boolean(activity.city && activity.city.toLowerCase().includes(normalizedQuery));
    if (!matchesText) {
      return false;
    }
  }

  return true;
}
