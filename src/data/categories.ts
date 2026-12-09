import {
  ActivityCategory,
  CategoryIconName,
  CityCategory,
  HomeCategory,
  MapCategoryGroup,
  MapCategoryGroupMeta,
  SuggestionItem,
  SuggestionType,
  ActivityVibe,
  ScopeFilter,
  PlanScope,
  ALL_FILTER,
  AllFilter,
  CategoryMeta,
} from '#shared/types';

// ----------------------------------------------------
// MAP MACRO GROUPS (5 high-contrast map hues + Mixed)
// Aligns with the 4x4 silent grouping in Add Activity & Filters.
// ----------------------------------------------------
export const MAP_CATEGORY_GROUPS: Record<MapCategoryGroup, MapCategoryGroupMeta> = {
  [MapCategoryGroup.FOOD_DRINK]: {
    id: MapCategoryGroup.FOOD_DRINK,
    name: 'Food & Drink',
    iconName: CategoryIconName.UTENSILS,
    colorVar: 'var(--color-rose-400)',
  },
  [MapCategoryGroup.PARTY_SOCIAL]: {
    id: MapCategoryGroup.PARTY_SOCIAL,
    name: 'Party & Social',
    iconName: CategoryIconName.DISC,
    colorVar: 'var(--color-fuchsia-400)',
  },
  [MapCategoryGroup.SHOWS_STAGE]: {
    id: MapCategoryGroup.SHOWS_STAGE,
    name: 'Shows & Stage',
    iconName: CategoryIconName.MUSIC,
    colorVar: 'var(--color-amber-400)',
  },
  [MapCategoryGroup.PLAY_BROWSE]: {
    id: MapCategoryGroup.PLAY_BROWSE,
    name: 'Play & Browse',
    iconName: CategoryIconName.GAMEPAD,
    colorVar: 'var(--color-sky-400)',
  },
  [MapCategoryGroup.OUTDOORS_ACTIVE]: {
    id: MapCategoryGroup.OUTDOORS_ACTIVE,
    name: 'Outdoors & Active',
    iconName: CategoryIconName.COMPASS,
    colorVar: 'var(--color-emerald-400)',
  },
  [MapCategoryGroup.MIXED]: {
    id: MapCategoryGroup.MIXED,
    name: 'Mixed',
    iconName: CategoryIconName.SPARKLES,
    colorVar: 'var(--color-content-muted)',
  },
};

export const MAP_CATEGORY_GROUP_ORDER: readonly MapCategoryGroup[] = [
  MapCategoryGroup.FOOD_DRINK,
  MapCategoryGroup.PARTY_SOCIAL,
  MapCategoryGroup.SHOWS_STAGE,
  MapCategoryGroup.PLAY_BROWSE,
  MapCategoryGroup.OUTDOORS_ACTIVE,
  MapCategoryGroup.MIXED,
];

const MAP_CATEGORY_GROUP_SET = new Set<string>(MAP_CATEGORY_GROUP_ORDER);

const GROUP_STYLE_ROSE = {
  accentColor: 'text-content-secondary bg-rose-500/8 border-rose-400/25',
  iconColor: 'text-rose-400/80',
} as const;

const GROUP_STYLE_FUCHSIA = {
  accentColor: 'text-content-secondary bg-fuchsia-500/8 border-fuchsia-400/25',
  iconColor: 'text-fuchsia-400/80',
} as const;

const GROUP_STYLE_AMBER = {
  accentColor: 'text-content-secondary bg-amber-500/8 border-amber-400/25',
  iconColor: 'text-amber-400/80',
} as const;

const GROUP_STYLE_SKY = {
  accentColor: 'text-content-secondary bg-sky-500/8 border-sky-400/25',
  iconColor: 'text-sky-400/80',
} as const;

const GROUP_STYLE_EMERALD = {
  accentColor: 'text-content-secondary bg-emerald-500/8 border-emerald-400/25',
  iconColor: 'text-emerald-400/80',
} as const;

const GROUP_STYLE_MUTED = {
  accentColor: 'text-content-secondary bg-surface-tertiary/60 border-line-strong',
  iconColor: 'text-content-muted',
} as const;

// ----------------------------------------------------
// 1. CITY & WORLDWIDE VERB CATEGORIES (15 + Other = 16)
// Silently grouped into a 4x4 grid (2+2 | 4 | 4 | 3+1).
// ----------------------------------------------------
export const CITY_AND_WORLDWIDE_CATEGORIES: Record<CityCategory, CategoryMeta> = {
  // Row 1: Food & Drink (Rose · 2) + Party & Social (Fuchsia · 2)
  [CityCategory.EAT]: {
    ...GROUP_STYLE_ROSE,
    id: CityCategory.EAT,
    name: 'Eat',
    iconName: CategoryIconName.UTENSILS,
    emoji: '🍜',
    tagline: 'Dining · food',
    mapGroup: MapCategoryGroup.FOOD_DRINK,
  },
  [CityCategory.DRINK]: {
    ...GROUP_STYLE_ROSE,
    id: CityCategory.DRINK,
    name: 'Drink',
    iconName: CategoryIconName.WINE,
    emoji: '🍸',
    tagline: 'Bars · cocktails · late cafés',
    mapGroup: MapCategoryGroup.FOOD_DRINK,
  },
  [CityCategory.DANCE]: {
    ...GROUP_STYLE_FUCHSIA,
    id: CityCategory.DANCE,
    name: 'Dance',
    iconName: CategoryIconName.DISC,
    emoji: '🪩',
    tagline: 'Clubs · DJs · late-night parties',
    mapGroup: MapCategoryGroup.PARTY_SOCIAL,
  },
  [CityCategory.HANG]: {
    ...GROUP_STYLE_FUCHSIA,
    id: CityCategory.HANG,
    name: 'Hang',
    iconName: CategoryIconName.USERS,
    emoji: '🌆',
    tagline: 'Rooftops · lounges · catching up',
    mapGroup: MapCategoryGroup.PARTY_SOCIAL,
  },

  // Row 2: Shows & Stage (Amber · 4)
  [CityCategory.LISTEN]: {
    ...GROUP_STYLE_AMBER,
    id: CityCategory.LISTEN,
    name: 'Listen',
    iconName: CategoryIconName.MUSIC,
    emoji: '🎷',
    tagline: 'Live music · gigs',
    mapGroup: MapCategoryGroup.SHOWS_STAGE,
  },
  [CityCategory.WATCH]: {
    ...GROUP_STYLE_AMBER,
    id: CityCategory.WATCH,
    name: 'Watch',
    iconName: CategoryIconName.FILM,
    emoji: '🎬',
    tagline: 'Movies · cinema · screenings',
    mapGroup: MapCategoryGroup.SHOWS_STAGE,
  },
  [CityCategory.LAUGH]: {
    ...GROUP_STYLE_AMBER,
    id: CityCategory.LAUGH,
    name: 'Laugh',
    iconName: CategoryIconName.LAUGH,
    emoji: '🎤',
    tagline: 'Comedy clubs · stand-up · improv',
    mapGroup: MapCategoryGroup.SHOWS_STAGE,
  },
  [CityCategory.SING]: {
    ...GROUP_STYLE_AMBER,
    id: CityCategory.SING,
    name: 'Sing',
    iconName: CategoryIconName.MIC,
    emoji: '🎙️',
    tagline: 'Karaoke · open mic',
    mapGroup: MapCategoryGroup.SHOWS_STAGE,
  },

  // Row 3: Play & Browse (Sky · 4)
  [CityCategory.PLAY]: {
    ...GROUP_STYLE_SKY,
    id: CityCategory.PLAY,
    name: 'Play',
    iconName: CategoryIconName.GAMEPAD,
    emoji: '🕹️',
    tagline: 'Games · arcades · bowling',
    mapGroup: MapCategoryGroup.PLAY_BROWSE,
  },
  [CityCategory.SHOP]: {
    ...GROUP_STYLE_SKY,
    id: CityCategory.SHOP,
    name: 'Shop',
    iconName: CategoryIconName.SHOPPING_BAG,
    emoji: '🛍️',
    tagline: 'Night markets · vinyl · late browsing',
    mapGroup: MapCategoryGroup.PLAY_BROWSE,
  },
  [CityCategory.SEE]: {
    ...GROUP_STYLE_SKY,
    id: CityCategory.SEE,
    name: 'See',
    iconName: CategoryIconName.PALETTE,
    emoji: '🎨',
    tagline: 'Art · galleries · culture',
    mapGroup: MapCategoryGroup.PLAY_BROWSE,
  },
  [CityCategory.LEARN]: {
    ...GROUP_STYLE_SKY,
    id: CityCategory.LEARN,
    name: 'Learn',
    iconName: CategoryIconName.GRADUATION_CAP,
    emoji: '🧠',
    tagline: 'Workshops · talks · tastings · trivia nights',
    mapGroup: MapCategoryGroup.PLAY_BROWSE,
  },

  // Row 4: Outdoors & Active (Emerald · 3) + Other (Muted · 1)
  [CityCategory.WALK]: {
    ...GROUP_STYLE_EMERALD,
    id: CityCategory.WALK,
    name: 'Walk',
    iconName: CategoryIconName.FOOTPRINTS,
    emoji: '🌙',
    tagline: 'Parks · waterfronts · outdoors',
    mapGroup: MapCategoryGroup.OUTDOORS_ACTIVE,
  },
  [CityCategory.EXPLORE]: {
    ...GROUP_STYLE_EMERALD,
    id: CityCategory.EXPLORE,
    name: 'Explore',
    iconName: CategoryIconName.COMPASS,
    emoji: '🧭',
    tagline: 'Night drives · viewpoints · wandering',
    mapGroup: MapCategoryGroup.OUTDOORS_ACTIVE,
  },
  [CityCategory.SWEAT]: {
    ...GROUP_STYLE_EMERALD,
    id: CityCategory.SWEAT,
    name: 'Sweat',
    iconName: CategoryIconName.DUMBBELL,
    emoji: '🏋️',
    tagline: 'Sports · gym · climbing · active nights',
    mapGroup: MapCategoryGroup.OUTDOORS_ACTIVE,
  },
  [CityCategory.OTHER]: {
    ...GROUP_STYLE_MUTED,
    id: CityCategory.OTHER,
    name: 'Other',
    iconName: CategoryIconName.SPARKLES,
    emoji: '✨',
    tagline: 'Spontaneous · off-script nights',
    mapGroup: MapCategoryGroup.MIXED,
  },
};

// ----------------------------------------------------
// 2. AT HOME VERB CATEGORIES (15 + Other = 16)
// Silently grouped into a 4x4 grid (4 | 4 | 4 | 3+1).
// ----------------------------------------------------
export const HOME_CATEGORIES: Record<HomeCategory, CategoryMeta> = {
  // Row 1: Kitchen & Company (Rose · 4)
  [HomeCategory.COOK]: {
    ...GROUP_STYLE_ROSE,
    id: HomeCategory.COOK,
    name: 'Cook',
    iconName: CategoryIconName.CHEF_HAT,
    emoji: '🍳',
    tagline: 'Recipes · baking · late-night snacks',
  },
  [HomeCategory.EAT]: {
    ...GROUP_STYLE_ROSE,
    id: HomeCategory.EAT,
    name: 'Eat',
    iconName: CategoryIconName.UTENSILS,
    emoji: '🥡',
    tagline: 'Takeout · delivery · comfort feasts',
  },
  [HomeCategory.DRINK]: {
    ...GROUP_STYLE_ROSE,
    id: HomeCategory.DRINK,
    name: 'Drink',
    iconName: CategoryIconName.WINE,
    emoji: '🍵',
    tagline: 'Tea rituals · wine · home cocktails',
  },
  [HomeCategory.TALK]: {
    ...GROUP_STYLE_ROSE,
    id: HomeCategory.TALK,
    name: 'Talk',
    iconName: CategoryIconName.MESSAGE_CIRCLE,
    emoji: '💬',
    tagline: 'Friends over · voice calls · deep chats',
  },

  // Row 2: Watch, Play & Listen (Amber · 4)
  [HomeCategory.WATCH]: {
    ...GROUP_STYLE_AMBER,
    id: HomeCategory.WATCH,
    name: 'Watch',
    iconName: CategoryIconName.FILM,
    emoji: '🎬',
    tagline: 'Movies · shows · anime binges',
  },
  [HomeCategory.PLAY]: {
    ...GROUP_STYLE_AMBER,
    id: HomeCategory.PLAY,
    name: 'Play',
    iconName: CategoryIconName.GAMEPAD,
    emoji: '🎮',
    tagline: 'Video games · co-op · board games',
  },
  [HomeCategory.LISTEN]: {
    ...GROUP_STYLE_AMBER,
    id: HomeCategory.LISTEN,
    name: 'Listen',
    iconName: CategoryIconName.HEADPHONES,
    emoji: '🎧',
    tagline: 'Vinyl · playlists · podcasts · audiobooks',
  },
  [HomeCategory.READ]: {
    ...GROUP_STYLE_AMBER,
    id: HomeCategory.READ,
    name: 'Read',
    iconName: CategoryIconName.BOOK_OPEN,
    emoji: '📖',
    tagline: 'Books · comics · late-night chapters',
  },

  // Row 3: Create & Move (Sky · 4)
  [HomeCategory.MAKE]: {
    ...GROUP_STYLE_SKY,
    id: HomeCategory.MAKE,
    name: 'Make',
    iconName: CategoryIconName.PALETTE,
    emoji: '🎨',
    tagline: 'Art · crafts · DIY · building',
  },
  [HomeCategory.WRITE]: {
    ...GROUP_STYLE_SKY,
    id: HomeCategory.WRITE,
    name: 'Write',
    iconName: CategoryIconName.PEN_LINE,
    emoji: '✍️',
    tagline: 'Journaling · notes · creative writing',
  },
  [HomeCategory.LEARN]: {
    ...GROUP_STYLE_SKY,
    id: HomeCategory.LEARN,
    name: 'Learn',
    iconName: CategoryIconName.GRADUATION_CAP,
    emoji: '💻',
    tagline: 'Courses · coding · languages · tinkering',
  },
  [HomeCategory.SWEAT]: {
    ...GROUP_STYLE_SKY,
    id: HomeCategory.SWEAT,
    name: 'Sweat',
    iconName: CategoryIconName.DUMBBELL,
    emoji: '🧘',
    tagline: 'Home workouts · yoga · stretching',
  },

  // Row 4: Unwind & Recharge (Emerald · 3) + Other (Muted · 1)
  [HomeCategory.CHILL]: {
    ...GROUP_STYLE_EMERALD,
    id: HomeCategory.CHILL,
    name: 'Chill',
    iconName: CategoryIconName.SOFA,
    emoji: '🛋️',
    tagline: 'Hot baths · lounging · doing nothing',
  },
  [HomeCategory.RESET]: {
    ...GROUP_STYLE_EMERALD,
    id: HomeCategory.RESET,
    name: 'Reset',
    iconName: CategoryIconName.REFRESH_CW,
    emoji: '🧺',
    tagline: 'Tidying · meal prep · setting up tomorrow',
  },
  [HomeCategory.SLEEP]: {
    ...GROUP_STYLE_EMERALD,
    id: HomeCategory.SLEEP,
    name: 'Sleep',
    iconName: CategoryIconName.MOON,
    emoji: '😴',
    tagline: 'Early bed · naps · full recharge',
  },
  [HomeCategory.OTHER]: {
    ...GROUP_STYLE_MUTED,
    id: HomeCategory.OTHER,
    name: 'Other',
    iconName: CategoryIconName.SPARKLES,
    emoji: '✨',
    tagline: 'Anything else at home',
  },
};

// Global unified categories map for lookup
export const CATEGORIES: Record<ActivityCategory, CategoryMeta> = {
  ...HOME_CATEGORIES,
  ...CITY_AND_WORLDWIDE_CATEGORIES,
};

const CITY_CATEGORY_LIST: CategoryMeta[] = Object.values(CITY_AND_WORLDWIDE_CATEGORIES);
const HOME_CATEGORY_LIST: CategoryMeta[] = Object.values(HOME_CATEGORIES);

export function isMapCategoryGroup(value: unknown): value is MapCategoryGroup {
  return typeof value === 'string' && MAP_CATEGORY_GROUP_SET.has(value);
}

export function getMapCategoryGroup(category: ActivityCategory): MapCategoryGroup {
  return CITY_AND_WORLDWIDE_CATEGORIES[category as CityCategory]?.mapGroup ?? MapCategoryGroup.MIXED;
}

export function getMapCategoryGroupMeta(group: MapCategoryGroup): MapCategoryGroupMeta {
  return MAP_CATEGORY_GROUPS[group] ?? MAP_CATEGORY_GROUPS[MapCategoryGroup.MIXED];
}

/**
 * Returns the 16 verb categories (15 + Other) for the selected scope.
 */
export function getCategoriesForScope(scope?: ScopeFilter | PlanScope): CategoryMeta[] {
  if (scope === ScopeFilter.HOME || scope === PlanScope.HOME) {
    return HOME_CATEGORY_LIST;
  }
  return CITY_CATEGORY_LIST;
}

/**
 * Checks whether a given category is valid for the specified plan/filter scope.
 */
export function isCategoryValidForScope(
  category: unknown,
  scope: ScopeFilter | PlanScope,
): category is ActivityCategory {
  if (typeof category !== 'string') {
    return false;
  }
  return getCategoriesForScope(scope).some((cat) => cat.id === category);
}

/**
 * Resolves a guaranteed valid ActivityCategory for the specified scope,
 * falling back to the scope's primary default category if invalid or omitted.
 */
export function resolveCategoryForScope(category: unknown, scope: ScopeFilter | PlanScope): ActivityCategory {
  const categories = getCategoriesForScope(scope);
  if (typeof category === 'string' && categories.some((cat) => cat.id === category)) {
    return category as ActivityCategory;
  }
  return categories[0].id;
}

/**
 * Returns category metadata by id and active scope.
 */
export function getCategoryMeta(id: ActivityCategory, scope?: ScopeFilter | PlanScope): CategoryMeta {
  if (scope === ScopeFilter.HOME || scope === PlanScope.HOME) {
    return HOME_CATEGORIES[id as HomeCategory] ?? HOME_CATEGORIES[HomeCategory.OTHER];
  }
  return (
    CITY_AND_WORLDWIDE_CATEGORIES[id as CityCategory] ??
    CATEGORIES[id] ??
    CITY_AND_WORLDWIDE_CATEGORIES[CityCategory.OTHER]
  );
}

const STANDARD_STATE_COUNTRIES = new Set([
  'united states',
  'united states of america',
  'usa',
  'us',
  'canada',
  'australia',
]);

export function formatPlaceDisplayName(city: string, state?: string, country?: string): string {
  const c = (city || '').trim();
  const s = (state || '').trim();
  const co = (country || '').trim();
  const lowerCountry = co.toLowerCase();
  const lowerState = s.toLowerCase();
  const lowerCity = c.toLowerCase();

  const isStandardStateCountry = STANDARD_STATE_COUNTRIES.has(lowerCountry);
  const isRedundantOrInconvenient =
    !s ||
    lowerState === lowerCity ||
    lowerState === lowerCountry ||
    lowerState.includes('region') ||
    lowerState.includes('district') ||
    lowerState.includes('administrative') ||
    lowerState.includes('county') ||
    lowerState.includes('prefecture') ||
    lowerState.includes('kraj') ||
    lowerState.includes('okres') ||
    lowerState.includes('greater ') ||
    lowerState.includes('île-de-france') ||
    lowerState.includes('ile-de-france') ||
    lowerState.includes('kanto') ||
    lowerState.includes('lazio') ||
    lowerState.includes('catalunya') ||
    lowerState.includes('north holland') ||
    lowerState.includes('leinster');

  if (isStandardStateCountry && !isRedundantOrInconvenient) {
    return co ? `${c}, ${s}, ${co}` : `${c}, ${s}`;
  }

  return co ? `${c}, ${co}` : c;
}

// ----------------------------------------------------
// AT HOME IDEAS POOL
// Simple, dedicated staying-in sub categories:
// - Relax & Unwind ('relax')
// - Movies & Shows ('movies')
// - Food & Cooking ('cooking')
// - Gaming ('gaming')
// - Music & Audio ('music')
// - Hobbies & Crafts ('creative')
// NO live gigs, clubs, or external city venues!
// ----------------------------------------------------
export const HOME_SUGGESTIONS: SuggestionItem[] = [
  // Relax & Unwind
  {
    id: 'sug-home-rel-1',
    title: 'Acoustic Vinyl Records & Warm Whisked Matcha',
    category: HomeCategory.CHILL,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Reading Nook',
    vibe: ActivityVibe.SOLO,
    description: 'No screens for 2 hours. Just warm whisked matcha, warm lamp light, and a page-turner novel.',
    badge: 'Digital Detox',
  },
  {
    id: 'sug-home-rel-2',
    title: 'Eucalyptus Hot Bath & Ambient Soundscape',
    category: HomeCategory.CHILL,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Candlelit Bathroom',
    vibe: ActivityVibe.SOLO,
    description: 'Epsom salts, cedarwood candle, deep bath soak, and Brian Eno ambient soundscapes.',
    badge: 'Self-Care Night',
  },
  {
    id: 'sug-home-rel-3',
    title: 'Slow Living: Airplane Mode & 200-Page Book Sprint',
    category: HomeCategory.CHILL,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Cozy Armchair',
    vibe: ActivityVibe.SOLO,
    description: 'Phones locked in the other room. Blankets, chamomile tea, and uninterrupted book reading.',
    badge: 'Mindfulness',
  },
  {
    id: 'sug-home-rel-4',
    title: 'Candlelit Stretching & Lavender Pillow Mist',
    category: HomeCategory.CHILL,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Soft Bedroom Rug',
    vibe: ActivityVibe.CHILL,
    description: 'Gentle 20-minute restorative yoga, dimmed lighting, and calming herbal night tea.',
    badge: 'Night Ritual',
  },

  // Movies & Shows
  {
    id: 'sug-home-mov-1',
    title: 'Studio Ghibli Blanket Fort Marathon',
    category: HomeCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Living Room Projector',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Spirited Away and Howl’s Moving Castle with homemade stovetop butter popcorn and craft cider.',
    badge: 'Movie Marathon',
  },
  {
    id: 'sug-home-mov-2',
    title: '90s Cult Thriller Double Feature: Seven & The Game',
    category: HomeCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Couch & Heavy Blanket',
    vibe: ActivityVibe.CHILL,
    description: 'David Fincher neon-noir suspense, lights dimmed to zero, gourmet crisps and dark chocolate.',
    badge: 'Double Feature',
  },
  {
    id: 'sug-home-mov-3',
    title: 'Discord Synchronized Watch Party with Faraway Friends',
    category: HomeCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Virtual Living Room',
    vibe: ActivityVibe.SOCIAL,
    description: 'Streaming a hilarious campy b-movie together with voice chat reactions and live roast commentary.',
    badge: 'Watch Party',
  },
  {
    id: 'sug-home-mov-4',
    title: 'Nordic Noir Mystery Docuseries Deep Dive',
    category: HomeCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Bed with Pillows',
    vibe: ActivityVibe.SOLO,
    description: 'Atmospheric detective mystery in the snowy fjords with warm spiced milk.',
    badge: 'Docuseries',
  },

  // Food & Cooking
  {
    id: 'sug-home-ck-1',
    title: 'Skillet Sourdough Pizza & Truffle Honey Drizzle',
    category: HomeCategory.COOK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Kitchen Stove & Oven',
    vibe: ActivityVibe.SOCIAL,
    description: 'Crispy blistered pan pizza from scratch, fresh mozzarella, and hot honey finish.',
    badge: 'Pizza Night',
  },
  {
    id: 'sug-home-ck-2',
    title: 'Fresh Handmade Pasta Lab: Cacio e Pepe',
    category: HomeCategory.COOK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Kitchen Island Counter',
    vibe: ActivityVibe.SOCIAL,
    description: 'Rolling dough from scratch, toasted black pepper, aged pecorino, and a full-bodied red wine.',
    badge: 'Handmade Pasta',
  },
  {
    id: 'sug-home-ck-3',
    title: 'Midnight DIY Ramen Counter: 12-Hour Broth',
    category: HomeCategory.COOK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Home Kitchen',
    vibe: ActivityVibe.SOLO,
    description: 'Piping hot noodles, marinated ajitama soft egg, charred scallions, and chili garlic crunch.',
    badge: 'Midnight Craving',
  },
  {
    id: 'sug-home-ck-4',
    title: 'Warm Brown Butter Apple Crumble with Vanilla Ice Cream',
    category: HomeCategory.COOK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Home Oven',
    vibe: ActivityVibe.CHILL,
    description: 'Baking spiced cinnamon apples with an oat crumble topping, filling the apartment with scent.',
    badge: 'Comfort Baking',
  },
  {
    id: 'sug-home-ck-5',
    title: 'Botanical Craft Cocktail & Non-Alcoholic Elixir Lab',
    category: HomeCategory.COOK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Home Bar Cart',
    vibe: ActivityVibe.SOCIAL,
    description: 'Muddling fresh rosemary, smoked bitters, yuzu citrus, and shaking crystal-clear ice.',
    badge: 'Mixology Lab',
  },

  // Gaming
  {
    id: 'sug-home-gam-1',
    title: 'Co-op Adventure Game Night (It Takes Two / Overcooked)',
    category: HomeCategory.PLAY,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Console',
    vibe: ActivityVibe.SOCIAL,
    description: 'Chaotic cooperative teamwork on the big screen with salty snacks and good laughs.',
    badge: 'Co-op Gaming',
  },
  {
    id: 'sug-home-gam-2',
    title: '1,000-Piece Jigsaw Puzzle & Chillhop Stream',
    category: HomeCategory.PLAY,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Dining Table',
    vibe: ActivityVibe.CHILL,
    description: 'Spreading out pieces under warm pendant lights, sipping hot tea, and matching colors.',
    badge: 'Analog Focus',
  },
  {
    id: 'sug-home-gam-3',
    title: 'Tabletop Campaign: Catan, Wingspan, or Cascadia',
    category: HomeCategory.PLAY,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Coffee Table',
    vibe: ActivityVibe.SOCIAL,
    description: 'Three intense rounds of tabletop strategy with warm pretzels and craft beer.',
    badge: 'Tabletop Night',
  },
  {
    id: 'sug-home-gam-4',
    title: 'Cozy Switch RPG Session in Bed under Warm Duvet',
    category: HomeCategory.PLAY,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Bed Nook',
    vibe: ActivityVibe.SOLO,
    description: 'Farming in Stardew Valley or exploring Zelda Hyrule until your eyelids get heavy.',
    badge: 'Cozy Gaming',
  },

  // Music & Audio
  {
    id: 'sug-home-mus-1',
    title: 'Complete Vinyl Album in the Dark with Audiophile Headphones',
    category: HomeCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Listening Chair',
    vibe: ActivityVibe.SOLO,
    description: 'Full play-through of Pink Floyd or Miles Davis with eyes closed and zero distractions.',
    badge: 'Deep Listen',
  },
  {
    id: 'sug-home-mus-2',
    title: 'Living Room Acoustic Guitar & Lo-Fi Chill Beats Jam',
    category: HomeCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Rug',
    vibe: ActivityVibe.CHILL,
    description: 'Fingerpicking chords over an ambient bedroom synth loop with soft fairy lights.',
    badge: 'Acoustic Jam',
  },
  {
    id: 'sug-home-mus-3',
    title: 'Boiler Room / Tiny Desk Concert Stream on Big Speakers',
    category: HomeCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Soundbar',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Cranking up a high-energy live performance on YouTube with mood lighting across the room.',
    badge: 'Home Concert',
  },
  {
    id: 'sug-home-mus-4',
    title: 'Ambient Drone & Tibetan Singing Bowl Bedtime Session',
    category: HomeCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Yoga Mat by Candlelight',
    vibe: ActivityVibe.CHILL,
    description: 'Meditative 432Hz sound bath and deep breathing before turning off the lights.',
    badge: 'Sound Bath',
  },

  // Hobbies & Crafts
  {
    id: 'sug-home-crt-1',
    title: 'Midnight Watercolor Painting & Lo-Fi Hip Hop',
    category: HomeCategory.MAKE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Desk Studio',
    vibe: ActivityVibe.SOLO,
    description: 'Blending indigo and ochre pigments on cold-press paper with chillhop in headphones.',
    badge: 'Creative Flow',
  },
  {
    id: 'sug-home-crt-2',
    title: 'Lego Botanical or Architecture Build Session',
    category: HomeCategory.MAKE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Table',
    vibe: ActivityVibe.CHILL,
    description: 'Assembling miniature modular buildings or succulent plants step-by-step with podcast.',
    badge: 'Hands-On Build',
  },
  {
    id: 'sug-home-crt-3',
    title: 'Late Night Creative Writing & Dark Chocolate',
    category: HomeCategory.MAKE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Bedside Desk Lamp',
    vibe: ActivityVibe.SOLO,
    description: 'Freeform journaling, poetry, or drafting short fiction while the city outside is quiet.',
    badge: 'Reflection',
  },
  {
    id: 'sug-home-crt-4',
    title: 'Balcony Stargazing with Hot Spiced Chai & Binoculars',
    category: HomeCategory.MAKE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Apartment Balcony / Porch',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Wrapped in wool throws, observing the moon craters and Orion with night sky app.',
    badge: 'Balcony Sky',
  },
];

// ----------------------------------------------------
// LOCATION / CITY IDEAS POOL
// Local venues, concerts, speakeasies, cinema, ramen spots.
// Perfect for exploring your specific city!
// ----------------------------------------------------
export const LOCATION_SUGGESTIONS: SuggestionItem[] = [
  // Live Music & Gigs
  {
    id: 'sug-loc-mus-1',
    title: 'Basement Jazz Jam Session',
    category: CityCategory.LISTEN,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Smalls Jazz Club / Village Vanguard',
    vibe: ActivityVibe.CHILL,
    description: 'Intimate candlelit basement with world-class trumpet and double bass solos.',
    badge: 'Live Jazz',
  },
  {
    id: 'sug-loc-mus-2',
    title: 'Underground Indie Band Showcase',
    category: CityCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'The Echo / Baby’s All Right',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Discovering 3 rising post-punk and dream-pop bands on a Friday night.',
    badge: 'Indie Scene',
  },
  {
    id: 'sug-loc-mus-3',
    title: 'Acoustic Singer-Songwriter Listening Room',
    category: CityCategory.LISTEN,
    type: SuggestionType.PLACE,
    venueOrPlace: 'The Living Room / Local Acoustic Cafe',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Pin-drop quiet room, warm acoustic guitar harmonies, and craft cider.',
    badge: 'Acoustic Gig',
  },
  {
    id: 'sug-loc-mus-4',
    title: 'Late-Night Vinyl DJ Set in Audiophile Lounge',
    category: CityCategory.LISTEN,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Tokyo Record Bar / Analog Lounge',
    vibe: ActivityVibe.CHILL,
    description: 'Custom vacuum-tube sound system spinning rare Japanese city-pop and funk.',
    badge: 'Vinyl Hi-Fi',
  },

  // Dining & Foodies
  {
    id: 'sug-loc-din-1',
    title: 'Late Night Tonkotsu Ramen Counter',
    category: CityCategory.EAT,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Ippudo or Momofuku Noodle Bar',
    vibe: ActivityVibe.SOLO,
    description: 'Rich 16-hour broth, ajitama egg, and piping hot gyoza past midnight.',
    badge: 'Midnight Craving',
  },
  {
    id: 'sug-loc-din-2',
    title: 'Hidden Wood-Fired Neapolitan Pizza Spot',
    category: CityCategory.EAT,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Artisanal Pizzeria in the arts district',
    vibe: ActivityVibe.SOCIAL,
    description: 'Crisp leopard-spotted crust, fresh buffalo mozzarella, and spicy hot honey.',
    badge: 'Foodie Pick',
  },
  {
    id: 'sug-loc-din-3',
    title: 'Street Taco Crawl & Fresh Churros',
    category: CityCategory.EAT,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Neighborhood Food Truck Plaza',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Al pastor with grilled pineapple, salsa verde, and fresh cinnamon churros.',
    badge: 'Street Food',
  },
  {
    id: 'sug-loc-din-4',
    title: 'Authentic Izakaya Skewers & Draft Beer',
    category: CityCategory.EAT,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Torishin / Local Charcoal Yakitori',
    vibe: ActivityVibe.SOCIAL,
    description: 'Charcoal-grilled chicken skewers, tare glaze, blistered shishito peppers, and cold Asahi.',
    badge: 'Izakaya',
  },

  // Nightlife & Bars
  {
    id: 'sug-loc-bar-1',
    title: 'Speakeasy Behind the Antique Bookcase',
    category: CityCategory.DRINK,
    type: SuggestionType.PLACE,
    venueOrPlace: 'The Library Speakeasy',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Secret password at the door, dim amber lamps, and smoked bourbon old fashioneds.',
    badge: 'Hidden Gem',
  },
  {
    id: 'sug-loc-bar-2',
    title: 'Rooftop Cocktail Hour at Golden Hour',
    category: CityCategory.DRINK,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Overlook Skyline Lounge',
    vibe: ActivityVibe.SOCIAL,
    description: 'Watching the city switch on its night lights with a botanical spritz and sunset views.',
    badge: 'Skyline Views',
  },
  {
    id: 'sug-loc-bar-3',
    title: 'Artisanal Mezcal & Tequila Tasting Den',
    category: CityCategory.DRINK,
    type: SuggestionType.PLACE,
    venueOrPlace: 'La Clandestina / Agave Room',
    vibe: ActivityVibe.SOCIAL,
    description: 'Oaxacan wild agave flights served in traditional clay copitas with orange slices.',
    badge: 'Mezcal Den',
  },

  // Movies & Cinema
  {
    id: 'sug-loc-mov-1',
    title: 'Dune: Part Two (70mm IMAX Screening)',
    category: CityCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Lincoln Square IMAX or Arthouse Cinema',
    vibe: ActivityVibe.CHILL,
    description: 'Immersive sound and visuals on massive screen with a giant tub of warm butter popcorn.',
    badge: 'IMAX Cinema',
  },
  {
    id: 'sug-loc-mov-2',
    title: 'Spirited Away 35mm Midnight Revival',
    category: CityCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Local Independent Arthouse Cinema',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Studio Ghibli classic remastered on film with craft sodas and retro cinema seats.',
    badge: 'Cult Classic',
  },
  {
    id: 'sug-loc-mov-3',
    title: 'Rooftop Cinema Club: 90s Neon Thriller Night',
    category: CityCategory.WATCH,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Skyline Open Air Cinema',
    vibe: ActivityVibe.SOCIAL,
    description: 'Deck chairs, wireless headphones, sunset skyline views and classic cinema under stars.',
    badge: 'Rooftop Movie',
  },

  // Outdoors & Sky
  {
    id: 'sug-loc-out-1',
    title: 'High-Point Stargazing with Blankets & Thermos',
    category: CityCategory.WALK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Griffith Observatory Lawn or Twin Peaks',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Hot spiced chai, star chart app, watching constellations and twinkling city lights below.',
    badge: 'Stargazing',
  },
  {
    id: 'sug-loc-out-2',
    title: 'Late Night Waterfront Promenade Walk',
    category: CityCategory.WALK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Riverfront Boardwalk / Southbank Pier',
    vibe: ActivityVibe.CHILL,
    description: 'Brisk evening air, glistening bridge reflections on the water, calm peaceful night.',
    badge: 'Serene Walk',
  },

  // Gaming & Arcades
  {
    id: 'sug-loc-gam-1',
    title: 'Retro Arcade & 80s Pinball Duel',
    category: CityCategory.PLAY,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Barcade / Ground Kontrol',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Tokens, classic 80s arcade cabinets, craft cider, and competitive Street Fighter II.',
    badge: 'Retro Arcade',
  },
  {
    id: 'sug-loc-gam-2',
    title: 'Board Game Cafe Campaign: Catan & Wingspan',
    category: CityCategory.PLAY,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'The Hex & Hop Board Game Parlor',
    vibe: ActivityVibe.SOCIAL,
    description: 'Warm salted pretzels, craft beer, and 3 intense rounds of strategy board gaming.',
    badge: 'Board Game Cafe',
  },

  // Arts & Culture
  {
    id: 'sug-loc-cul-1',
    title: 'Modern Art Museum / Gallery After Hours',
    category: CityCategory.SEE,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Modern Art Pavilion After Dark',
    vibe: ActivityVibe.CHILL,
    description: 'Art installations without daytime crowds, ambient DJ set in the sculpture courtyard.',
    badge: 'After Hours',
  },
  {
    id: 'sug-loc-cul-2',
    title: 'Underground Comedy Cellar Late Show',
    category: CityCategory.SEE,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Comedy Cellar / Upright Citizens Brigade',
    vibe: ActivityVibe.SOCIAL,
    description: 'Surprise drop-in headliners, two-drink minimum, and nonstop belly laughs.',
    badge: 'Stand-up Comedy',
  },
];

// ----------------------------------------------------
// WORLDWIDE IDEAS POOL
// Universal, global, shared evening trends & experiences.
// Accessible from anywhere across the globe!
// ----------------------------------------------------
export const WORLDWIDE_SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'sug-ww-mus-1',
    title: 'Boiler Room Global Electronic Livestream Set',
    category: CityCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Worldwide Stream',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Tuning into cutting-edge underground Berlin, London, or Tokyo DJ sets with live chat.',
    badge: 'Global Stream',
  },
  {
    id: 'sug-ww-mus-2',
    title: 'Cercle Sunset Electronic Set from Historic World Wonder',
    category: CityCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Cercle Worldwide Stream',
    vibe: ActivityVibe.CHILL,
    description: 'Breathtaking 4K cinematography and melodic deep house filmed at ancient monuments.',
    badge: 'Scenic Concert',
  },
  {
    id: 'sug-ww-mus-3',
    title: 'NPR Tiny Desk Concert Global Binge Marathon',
    category: CityCategory.LISTEN,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Everywhere',
    vibe: ActivityVibe.CHILL,
    description: 'Intimate acoustic sets from global artists: Mac Miller, Dua Lipa, and Stromae.',
    badge: 'Acoustic Gold',
  },
  {
    id: 'sug-ww-mov-1',
    title: 'Global Anime & Sci-Fi Simulcast World Premiere',
    category: CityCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Global Simulcast Stream',
    vibe: ActivityVibe.SOCIAL,
    description: 'Watching the newest episode drop in real-time alongside global fan communities.',
    badge: 'World Premiere',
  },
  {
    id: 'sug-ww-mov-2',
    title: 'Wong Kar-wai World Cinema Double Feature: Neon Hong Kong',
    category: CityCategory.WATCH,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Streaming / MUBI Worldwide',
    vibe: ActivityVibe.ROMANTIC,
    description: 'In the Mood for Love and Chungking Express with moody ambient night lighting.',
    badge: 'World Cinema',
  },
  {
    id: 'sug-ww-din-1',
    title: 'Authentic Roman Carbonara Midnight Challenge',
    category: CityCategory.EAT,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Kitchen Anywhere Worldwide',
    vibe: ActivityVibe.CHILL,
    description: 'Strictly 4 ingredients: guanciale, pecorino romano, fresh egg yolks, and cracked black pepper.',
    badge: 'Global Recipe',
  },
  {
    id: 'sug-ww-din-2',
    title: 'Tokyo Street-Style Smash Burger & Crispy Fries Experiment',
    category: CityCategory.EAT,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Cast Iron Skillet Worldwide',
    vibe: ActivityVibe.SOCIAL,
    description: 'Ultra-thin crispy lacy edges, kewpie miso mayo, American cheese, and toasted brioche.',
    badge: 'Street Food Lab',
  },
  {
    id: 'sug-ww-out-1',
    title: 'Perseid & Geminid Meteor Shower Dark Sky Stargazing',
    category: CityCategory.WALK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Dark Sky Lookout Worldwide',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Spotting dozens of shooting stars per hour away from light pollution under open skies.',
    badge: 'Meteor Shower',
  },
  {
    id: 'sug-ww-out-2',
    title: 'Tracking the International Space Station (ISS) Transit',
    category: CityCategory.WALK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Open Sky Worldwide',
    vibe: ActivityVibe.SOLO,
    description: 'Watching the bright station silently glide across the stars at 17,500 mph.',
    badge: 'Satellite Pass',
  },
  {
    id: 'sug-ww-gam-1',
    title: 'Global Online Chess Blitz Arena (Lichess / Chess.com)',
    category: CityCategory.PLAY,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Global Online Arena',
    vibe: ActivityVibe.SOLO,
    description: 'Adrenaline-packed 3-minute blitz tournaments against players from Oslo to São Paulo.',
    badge: 'Online Blitz',
  },
  {
    id: 'sug-ww-gam-2',
    title: 'Cross-Continental Discord Tabletop / Jackbox Party',
    category: CityCategory.PLAY,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Discord Voice & Video',
    vibe: ActivityVibe.SOCIAL,
    description: 'Laughing until 2 AM with a circle of close friends spanning four time zones.',
    badge: 'Global Party',
  },
  {
    id: 'sug-ww-cul-1',
    title: 'International Midnight Philosophy & Journaling Session',
    category: CityCategory.SEE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Desk by Candlelight Worldwide',
    vibe: ActivityVibe.SOLO,
    description: 'Reading Marcus Aurelius Meditations or Haruki Murakami as the hemisphere sleeps.',
    badge: 'Deep Reflection',
  },
  {
    id: 'sug-ww-cul-2',
    title: 'Virtual Global Museum Tour: Louvre & Uffizi High-Res Walk',
    category: CityCategory.SEE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Digital Screen Worldwide',
    vibe: ActivityVibe.CHILL,
    description: 'Exploring gigapixel Renaissance masterworks and virtual palace corridors at your own pace.',
    badge: 'Virtual Museum',
  },
  {
    id: 'sug-ww-bar-1',
    title: 'Global Virtual Speakeasy & Vinyl Listening Lounge',
    category: CityCategory.DRINK,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Worldwide Nightlife Stream',
    vibe: ActivityVibe.CHILL,
    description: 'Tuning into Tokyo audiophile bar streams with botanical cocktail recipes and ambient lo-fi.',
    badge: 'Virtual Lounge',
  },
];

/**
 * Returns the relevant suggestions pool according to the active scope:
 * - 'home' -> HOME_SUGGESTIONS (strictly home, relax, cooking, movies, gaming, music, creative)
 * - 'city' | 'region' -> LOCATION_SUGGESTIONS (venues, gigs, speakeasies, ramen shops)
 * - 'worldwide' -> WORLDWIDE_SUGGESTIONS (global streams, universal experiences, stargazing, nightlife)
 */
export function getSuggestionsForScope(
  scope: ScopeFilter,
  category?: ActivityCategory | AllFilter,
  typeFilter?: SuggestionType | AllFilter,
): SuggestionItem[] {
  let pool: SuggestionItem[];
  if (scope === ScopeFilter.HOME) {
    pool = HOME_SUGGESTIONS;
  } else if (scope === ScopeFilter.WORLDWIDE) {
    pool = WORLDWIDE_SUGGESTIONS;
  } else {
    pool = LOCATION_SUGGESTIONS;
  }

  if (category && category !== ALL_FILTER) {
    pool = pool.filter((s) => s.category === category);
  }

  if (typeFilter && typeFilter !== ALL_FILTER) {
    pool = pool.filter((s) => s.type === typeFilter);
  }

  return pool;
}
