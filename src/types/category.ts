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

// Verb-driven categories for City & Worldwide (15 + Other = 16)
export enum CityCategory {
  EAT = 'eat',
  DRINK = 'drink',
  DANCE = 'dance',
  LISTEN = 'listen',
  WATCH = 'watch',
  WALK = 'walk',
  PLAY = 'play',
  SEE = 'see',
  HANG = 'hang',
  EXPLORE = 'explore',
  SWEAT = 'sweat',
  LAUGH = 'laugh',
  SHOP = 'shop',
  SING = 'sing',
  LEARN = 'learn',
  OTHER = 'other',
}

// Verb-driven categories for staying At Home (15 + Other = 16)
export enum HomeCategory {
  COOK = 'cook',
  EAT = 'eat',
  DRINK = 'drink',
  WATCH = 'watch',
  PLAY = 'play',
  LISTEN = 'listen',
  READ = 'read',
  MAKE = 'make',
  CHILL = 'chill',
  TALK = 'talk',
  SWEAT = 'sweat',
  LEARN = 'learn',
  WRITE = 'write',
  RESET = 'reset',
  SLEEP = 'sleep',
  OTHER = 'other',
}

export type ActivityCategory = CityCategory | HomeCategory;

export const ALL_ACTIVITY_CATEGORIES: readonly ActivityCategory[] = Array.from(
  new Set<ActivityCategory>([...Object.values(CityCategory), ...Object.values(HomeCategory)]),
);

export enum CategoryIconName {
  UTENSILS = 'Utensils',
  WINE = 'Wine',
  DISC = 'Disc3',
  MUSIC = 'Music',
  FILM = 'Film',
  FOOTPRINTS = 'Footprints',
  GAMEPAD = 'Gamepad2',
  PALETTE = 'Palette',
  USERS = 'Users',
  COMPASS = 'Compass',
  DUMBBELL = 'Dumbbell',
  LAUGH = 'Laugh',
  SHOPPING_BAG = 'ShoppingBag',
  MIC = 'Mic',
  GRADUATION_CAP = 'GraduationCap',
  SPARKLES = 'Sparkles',
  CHEF_HAT = 'ChefHat',
  HEADPHONES = 'Headphones',
  BOOK_OPEN = 'BookOpen',
  SOFA = 'Sofa',
  MESSAGE_CIRCLE = 'MessageCircle',
  PEN_LINE = 'PenLine',
  REFRESH_CW = 'RefreshCw',
  MOON = 'Moon',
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

export const ACTIVITY_VIBES = Object.values(ActivityVibe) as ActivityVibe[];
