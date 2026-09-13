import {
  HomeCategory,
  ScopeFilterEnum,
  ScopeFilter,
} from '../types';

const HOME_CATEGORY_VALUES: string[] = [
  HomeCategory.RELAX,
  HomeCategory.COZY,
  HomeCategory.COOKING,
  HomeCategory.CREATIVE,
];

/**
 * Universal helper: Detects whether an activity is an "At Home" idea.
 * Home ideas should never display physical location, city or Google Maps links.
 */
export const isHomeActivity = (act: {
  category?: string;
  venueOrPlace?: string;
  venueAddress?: string;
  city?: string;
  scope?: ScopeFilter | string;
}): boolean => {
  if (!act) return false;
  if (act.scope === ScopeFilterEnum.HOME) return true;
  const cat = (act.category || '').toLowerCase();
  if (HOME_CATEGORY_VALUES.some((c) => c.toLowerCase() === cat)) return true;
  const venue = (act.venueOrPlace || '').trim().toLowerCase();
  const address = (act.venueAddress || '').trim().toLowerCase();
  const city = (act.city || '').trim().toLowerCase();

  if (city === ScopeFilterEnum.HOME || city === 'at home') {
    return true;
  }
  if (
    venue.includes(ScopeFilterEnum.HOME) ||
    venue.includes('living room') ||
    venue.includes('kitchen') ||
    venue.includes('reading nook') ||
    venue.includes('bedroom')
  ) {
    return true;
  }
  if (
    address.includes(ScopeFilterEnum.HOME) ||
    address.includes('at home')
  ) {
    return true;
  }
  return false;
};

/**
 * Universal helper: Resolves the display label for an at-home space or cozy nook.
 * Displays whatever custom space the user entered, falling back to 'At Home' only if omitted or empty.
 */
export const getHomeSpaceDisplay = (venueOrPlace?: string | null): string => {
  const trimmed = venueOrPlace?.trim();
  return trimmed || 'At Home';
};
