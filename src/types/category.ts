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

// Verb-driven categories for City & Worldwide (15 + Other = 16), ordered in 4x4 silent groups:
// Row 1: Food & Drink (2) + Party & Social (2)
// Row 2: Shows & Stage (4)
// Row 3: Play & Browse (4)
// Row 4: Outdoors & Active (3) + Other (1)
export enum CityCategory {
  EAT = 'eat',
  DRINK = 'drink',
  DANCE = 'dance',
  HANG = 'hang',
  LISTEN = 'listen',
  WATCH = 'watch',
  LAUGH = 'laugh',
  SING = 'sing',
  PLAY = 'play',
  SHOP = 'shop',
  SEE = 'see',
  LEARN = 'learn',
  WALK = 'walk',
  EXPLORE = 'explore',
  SWEAT = 'sweat',
  OTHER = 'other',
}

// Verb-driven categories for staying At Home (15 + Other = 16), ordered in 4x4 silent groups:
// Row 1: Kitchen & Company (4)
// Row 2: Watch, Play & Listen (4)
// Row 3: Create & Move (4)
// Row 4: Unwind & Recharge (3) + Other (1)
export enum HomeCategory {
  COOK = 'cook',
  EAT = 'eat',
  DRINK = 'drink',
  TALK = 'talk',
  WATCH = 'watch',
  PLAY = 'play',
  LISTEN = 'listen',
  READ = 'read',
  MAKE = 'make',
  WRITE = 'write',
  LEARN = 'learn',
  SWEAT = 'sweat',
  CHILL = 'chill',
  RESET = 'reset',
  SLEEP = 'sleep',
  OTHER = 'other',
}

export enum MapCategoryGroup {
  FOOD_DRINK = 'food_drink',
  PARTY_SOCIAL = 'party_social',
  SHOWS_STAGE = 'shows_stage',
  PLAY_BROWSE = 'play_browse',
  OUTDOORS_ACTIVE = 'outdoors_active',
  MIXED = 'mixed',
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

export interface MapCategoryGroupMeta {
  id: MapCategoryGroup;
  name: string;
  iconName: CategoryIconName;
  colorVar: string;
}

export interface CategoryMeta {
  id: ActivityCategory;
  name: string;
  iconName: CategoryIconName;
  emoji: string;
  tagline: string;
  accentColor: string; // Tailwind color classes
  iconColor: string; // Subtle tinted icon color class
  mapGroup?: MapCategoryGroup;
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
