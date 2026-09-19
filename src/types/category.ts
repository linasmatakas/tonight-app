export const ALL_FILTER = 'all';
export type AllFilter = typeof ALL_FILTER;

export enum ScopeFilterEnum {
  HOME = 'home',
  CITY = 'city',
  WORLDWIDE = 'worldwide',
}

export type ScopeFilter = ScopeFilterEnum | `${ScopeFilterEnum}`;
export const ScopeFilter = ScopeFilterEnum;

export enum PlanScope {
  HOME = 'home',
  CITY = 'city',
}

export const SCOPE_FILTERS = [
  ScopeFilterEnum.HOME,
  ScopeFilterEnum.CITY,
  ScopeFilterEnum.WORLDWIDE,
] as const;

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

export type ActivityCategory = CityCategory | HomeCategory | `${CityCategory}` | `${HomeCategory}`;

export const ALL_ACTIVITY_CATEGORIES: readonly ActivityCategory[] = [
  ...Object.values(CityCategory),
  ...Object.values(HomeCategory),
] as const;

export interface CategoryMeta {
  id: ActivityCategory;
  name: string;
  iconName: string;
  emoji: string;
  tagline: string;
  accentColor: string; // Tailwind color classes
  bgLight: string;
  borderActive: string;
}

export type CategoryFilter = ActivityCategory | AllFilter;

export enum ActivityVibeEnum {
  CHILL = 'chill',
  SOCIAL = 'social',
  ENERGETIC = 'energetic',
  ROMANTIC = 'romantic',
  SOLO = 'solo',
}

export type ActivityVibe = ActivityVibeEnum | `${ActivityVibeEnum}`;
export const ActivityVibe = ActivityVibeEnum;

export const ACTIVITY_VIBES = [
  ActivityVibeEnum.CHILL,
  ActivityVibeEnum.SOCIAL,
  ActivityVibeEnum.ENERGETIC,
  ActivityVibeEnum.ROMANTIC,
  ActivityVibeEnum.SOLO,
] as const;
