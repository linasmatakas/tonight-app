import { parseCategoryFilterList } from '#shared/schemas/common';
import { ALL_FILTER, type ActivityCategory, FeedTimeWindow } from '#shared/types';
import { matchesTimeWindow } from '#shared/utils/activity';
import { StoredActivity } from '../types';

export interface CommonActivityFilterInput {
  category?: string;
  categories?: readonly ActivityCategory[];
  normalizedQuery?: string;
  timeWindow?: FeedTimeWindow;
}

/**
 * Shared predicate applying category (single or comma-separated multi-select),
 * tonight time window, and free-text search filtering consistently across feed
 * and spatial map queries.
 */
export function matchesCommonActivityFilters(
  activity: StoredActivity,
  { category, categories, normalizedQuery, timeWindow }: CommonActivityFilterInput,
): boolean {
  if (!matchesTimeWindow(activity.timeSlot, timeWindow)) {
    return false;
  }

  const activeCategories = categories ?? (category && category !== ALL_FILTER ? parseCategoryFilterList(category) : []);
  if (activeCategories.length > 0 && !activeCategories.includes(activity.category)) {
    return false;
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
