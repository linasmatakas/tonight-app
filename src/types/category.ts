export const ALL_FILTER = 'all';
export type AllFilter = typeof ALL_FILTER;

export enum ScopeFilter {
  HOME = 'home',
  CITY = 'city',
  WORLDWIDE = 'worldwide',
}

export enum PlanScope {
  HOME = 'home',
  CITY = 'city',
}

export const SCOPE_FILTERS = [ScopeFilter.HOME, ScopeFilter.CITY, ScopeFilter.WORLDWIDE] as const;

// Matching categories for City & Worldwide (strictly public/external, no at-home categories)
export enum CityCategory {
  DINING = 'dining',
  NIGHTLIFE = 'nightlife',
  MUSIC = 'music',
  MOVIES = 'movies',
  OUTDOORS = 'outdoors',
  CULTURE = 'culture',
  GAMING = 'gaming',
}

// Simpler sub-categories tailored strictly for staying At Home
export enum HomeCategory {
  RELAX = 'relax',
  MOVIES = 'movies',
  COOKING = 'cooking',
  GAMING = 'gaming',
  MUSIC = 'music',
  CREATIVE = 'creative',
  COZY = 'cozy', // Backward compatibility alias for relax
}

export type ActivityCategory = CityCategory | HomeCategory;

export const ALL_ACTIVITY_CATEGORIES: readonly ActivityCategory[] = [
  ...Object.values(CityCategory),
  ...Object.values(HomeCategory),
] as const;

export enum CategoryIconName {
  UTENSILS = 'Utensils',
  WINE = 'Wine',
  MUSIC = 'Music',
  FILM = 'Film',
  SPARKLES = 'Sparkles',
  TREES = 'Trees',
  PALETTE = 'Palette',
  GAMEPAD = 'Gamepad2',
  HOME = 'Home',
  HEADPHONES = 'Headphones',
  SOFA = 'Sofa',
  CHEF_HAT = 'ChefHat',
}

export interface CategoryMeta {
  id: ActivityCategory;
  name: string;
  iconName: CategoryIconName;
  emoji: string;
  tagline: string;
  accentColor: string; // Tailwind color classes
  iconColor: string; // Subtle tinted icon color class
}

export type CategoryFilter = ActivityCategory | AllFilter;

export enum ActivityVibe {
  CHILL = 'chill',
  SOCIAL = 'social',
  ENERGETIC = 'energetic',
  ROMANTIC = 'romantic',
  SOLO = 'solo',
}

export const ACTIVITY_VIBES = [
  ActivityVibe.CHILL,
  ActivityVibe.SOCIAL,
  ActivityVibe.ENERGETIC,
  ActivityVibe.ROMANTIC,
  ActivityVibe.SOLO,
] as const;
