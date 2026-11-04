import {
  ActivityCategory,
  CityCategory,
  HomeCategory,
  SuggestionItem,
  SuggestionType,
  ActivityVibe,
  CityOption,
  ScopeFilter,
  PlanScope,
  ALL_FILTER,
  AllFilter,
  CategoryMeta,
  CategoryOption,
} from '#shared/types';

// ----------------------------------------------------
// 1. MATCHING CATEGORIES FOR CITY & WORLDWIDE
// Strictly public, nocturnal, external activities.
// NO at-home sub categories here!
// ----------------------------------------------------
export const CITY_AND_WORLDWIDE_CATEGORIES: Record<CityCategory, CategoryMeta> = {
  [CityCategory.DINING]: {
    id: CityCategory.DINING,
    name: 'Dining & Food',
    iconName: 'Utensils',
    emoji: '🍜',
    tagline: 'Midnight ramen, secret supper clubs, taco runs, bakeries',
    accentColor: 'text-rose-500 bg-rose-500/10 border-rose-500/30',
    bgLight: 'bg-rose-50 dark:bg-rose-950/20',
    borderActive: 'border-rose-500 ring-rose-500/20',
  },
  [CityCategory.NIGHTLIFE]: {
    id: CityCategory.NIGHTLIFE,
    name: 'Nightlife & Bars',
    iconName: 'Wine',
    emoji: '🍸',
    tagline: 'Speakeasies, rooftop cocktails, craft taprooms, vinyl lounges',
    accentColor: 'text-violet-500 bg-violet-500/10 border-violet-500/30',
    bgLight: 'bg-violet-50 dark:bg-violet-950/20',
    borderActive: 'border-violet-500 ring-violet-500/20',
  },
  [CityCategory.MUSIC]: {
    id: CityCategory.MUSIC,
    name: 'Live Music & Gigs',
    iconName: 'Music',
    emoji: '🎷',
    tagline: 'Underground jazz, indie rock, DJ sets, electronic beats',
    accentColor: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/30',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/20',
    borderActive: 'border-cyan-500 ring-cyan-500/20',
  },
  [CityCategory.MOVIES]: {
    id: CityCategory.MOVIES,
    name: 'Movies & Cinema',
    iconName: 'Film',
    emoji: '🎬',
    tagline: '70mm IMAX, indie cinema, 35mm film revivals, open-air screenings',
    accentColor: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
    bgLight: 'bg-amber-50 dark:bg-amber-950/20',
    borderActive: 'border-amber-500 ring-amber-500/20',
  },
  [CityCategory.OUTDOORS]: {
    id: CityCategory.OUTDOORS,
    name: 'Outdoors & Sky',
    iconName: 'Sparkles',
    emoji: '🌌',
    tagline: 'Stargazing points, waterfront walks, scenic night skylines',
    accentColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/20',
    borderActive: 'border-emerald-500 ring-emerald-500/20',
  },
  [CityCategory.CULTURE]: {
    id: CityCategory.CULTURE,
    name: 'Arts & Culture',
    iconName: 'Palette',
    emoji: '🎨',
    tagline: 'Museum late nights, comedy cellars, gallery walks, poetry slams',
    accentColor: 'text-blue-500 bg-blue-500/10 border-blue-500/30',
    bgLight: 'bg-blue-50 dark:bg-blue-950/20',
    borderActive: 'border-blue-500 ring-blue-500/20',
  },
  [CityCategory.GAMING]: {
    id: CityCategory.GAMING,
    name: 'Gaming & Arcades',
    iconName: 'Gamepad2',
    emoji: '🕹️',
    tagline: 'Retro arcades, board game cafes, pinball parlors, esports bars',
    accentColor: 'text-fuchsia-500 bg-fuchsia-500/10 border-fuchsia-500/30',
    bgLight: 'bg-fuchsia-50 dark:bg-fuchsia-950/20',
    borderActive: 'border-fuchsia-500 ring-fuchsia-500/20',
  },
};

// ----------------------------------------------------
// 2. SIMPLER SUB-CATEGORIES TAILORED FOR AT HOME
// Distinct, simple, staying-in categories.
// ----------------------------------------------------
export const HOME_CATEGORIES: Record<HomeCategory, CategoryMeta> = {
  [HomeCategory.RELAX]: {
    id: HomeCategory.RELAX,
    name: 'Relax & Unwind',
    iconName: 'Home',
    emoji: '🛋️',
    tagline: 'Reading nooks, hot baths, tea rituals, quiet downtime',
    accentColor: 'text-orange-500 bg-orange-500/10 border-orange-500/30',
    bgLight: 'bg-orange-50 dark:bg-orange-950/20',
    borderActive: 'border-orange-500 ring-orange-500/20',
  },
  [CityCategory.MOVIES]: {
    id: CityCategory.MOVIES,
    name: 'Movies & Shows',
    iconName: 'Film',
    emoji: '🎬',
    tagline: 'Blanket fort marathons, anime binge, docuseries, streaming',
    accentColor: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
    bgLight: 'bg-amber-50 dark:bg-amber-950/20',
    borderActive: 'border-amber-500 ring-amber-500/20',
  },
  [HomeCategory.COOKING]: {
    id: HomeCategory.COOKING,
    name: 'Food & Cooking',
    iconName: 'Utensils',
    emoji: '🍳',
    tagline: 'Handmade pasta, skillet pizza, late-night ramen, comfort baking',
    accentColor: 'text-rose-500 bg-rose-500/10 border-rose-500/30',
    bgLight: 'bg-rose-50 dark:bg-rose-950/20',
    borderActive: 'border-rose-500 ring-rose-500/20',
  },
  [CityCategory.GAMING]: {
    id: CityCategory.GAMING,
    name: 'Gaming',
    iconName: 'Gamepad2',
    emoji: '🎮',
    tagline: 'Co-op games, tabletop campaigns, cozy Switch sessions',
    accentColor: 'text-fuchsia-500 bg-fuchsia-500/10 border-fuchsia-500/30',
    bgLight: 'bg-fuchsia-50 dark:bg-fuchsia-950/20',
    borderActive: 'border-fuchsia-500 ring-fuchsia-500/20',
  },
  [CityCategory.MUSIC]: {
    id: CityCategory.MUSIC,
    name: 'Music & Audio',
    iconName: 'Music',
    emoji: '🎧',
    tagline: 'Vinyl in the dark, lofi chillhop, acoustic jams, podcasts',
    accentColor: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/30',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/20',
    borderActive: 'border-cyan-500 ring-cyan-500/20',
  },
  [HomeCategory.CREATIVE]: {
    id: HomeCategory.CREATIVE,
    name: 'Hobbies & Crafts',
    iconName: 'Palette',
    emoji: '🎨',
    tagline: 'Watercolor painting, Lego building, creative writing, journaling',
    accentColor: 'text-blue-500 bg-blue-500/10 border-blue-500/30',
    bgLight: 'bg-blue-50 dark:bg-blue-950/20',
    borderActive: 'border-blue-500 ring-blue-500/20',
  },
  // Backward compatibility alias for 'cozy'
  [HomeCategory.COZY]: {
    id: HomeCategory.COZY,
    name: 'Relax & Unwind',
    iconName: 'Home',
    emoji: '🛋️',
    tagline: 'Reading nooks, hot baths, tea rituals, quiet downtime',
    accentColor: 'text-orange-500 bg-orange-500/10 border-orange-500/30',
    bgLight: 'bg-orange-50 dark:bg-orange-950/20',
    borderActive: 'border-orange-500 ring-orange-500/20',
  },
};

// Global unified categories map for lookup
export const CATEGORIES: Record<ActivityCategory, CategoryMeta> = {
  ...CITY_AND_WORLDWIDE_CATEGORIES,
  ...HOME_CATEGORIES,
};

/**
 * Returns the relevant list of categories for the selected scope:
 * - ScopeFilter.HOME / PlanScope.HOME: Returns simpler at-home sub categories (Relax, Movies, Cooking, Gaming, Music, Creative)
 * - City, Region, Worldwide: Returns matching 7 public categories (Dining, Nightlife, Music, Movies, Outdoors, Culture, Gaming)
 */
export function getCategoriesForScope(scope?: ScopeFilter | PlanScope): CategoryMeta[] {
  if (scope === ScopeFilter.HOME || scope === PlanScope.HOME) {
    return [
      HOME_CATEGORIES.relax,
      HOME_CATEGORIES.movies,
      HOME_CATEGORIES.cooking,
      HOME_CATEGORIES.gaming,
      HOME_CATEGORIES.music,
      HOME_CATEGORIES.creative,
    ];
  }
  // City, Region, and Worldwide match identically
  return [
    CITY_AND_WORLDWIDE_CATEGORIES.dining,
    CITY_AND_WORLDWIDE_CATEGORIES.nightlife,
    CITY_AND_WORLDWIDE_CATEGORIES.music,
    CITY_AND_WORLDWIDE_CATEGORIES.movies,
    CITY_AND_WORLDWIDE_CATEGORIES.outdoors,
    CITY_AND_WORLDWIDE_CATEGORIES.culture,
    CITY_AND_WORLDWIDE_CATEGORIES.gaming,
  ];
}

/**
 * Maps a CategoryMeta entry into a reusable selectable option contract.
 */
export function toCategoryOption(cat: CategoryMeta): CategoryOption {
  return {
    value: cat.id,
    icon: cat.emoji,
    label: cat.name,
    accentColor: cat.accentColor,
  };
}

/**
 * Returns selectable category options for the selected scope.
 */
export function getCategoryOptionsForScope(scope?: ScopeFilter | PlanScope): CategoryOption[] {
  return getCategoriesForScope(scope).map(toCategoryOption);
}

/**
 * Checks whether a given category is valid for the specified plan/filter scope.
 */
export function isCategoryValidForScope(
  category: unknown,
  scope: ScopeFilter | PlanScope
): category is ActivityCategory {
  if (typeof category !== 'string') {
    return false;
  }
  return getCategoriesForScope(scope).some(
    (cat) => cat.id === category || (scope === PlanScope.HOME && category === HomeCategory.COZY)
  );
}

/**
 * Resolves a guaranteed valid ActivityCategory for the specified scope,
 * falling back to the scope's primary default category if invalid or omitted.
 */
export function resolveCategoryForScope(
  category: unknown,
  scope: ScopeFilter | PlanScope
): ActivityCategory {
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
    if (id === HomeCategory.RELAX || id === HomeCategory.COZY) {return HOME_CATEGORIES.relax;}
    if (id === HomeCategory.COOKING || id === CityCategory.DINING) {return HOME_CATEGORIES.cooking;}
    if (id === HomeCategory.CREATIVE || id === CityCategory.CULTURE) {return HOME_CATEGORIES.creative;}
    if (id === HomeCategory.MOVIES) {return HOME_CATEGORIES.movies;}
    if (id === HomeCategory.GAMING) {return HOME_CATEGORIES.gaming;}
    if (id === HomeCategory.MUSIC) {return HOME_CATEGORIES.music;}
    return HOME_CATEGORIES.relax;
  }

  // City, Region, and Worldwide
  if (id === CityCategory.DINING || id === HomeCategory.COOKING) {return CITY_AND_WORLDWIDE_CATEGORIES.dining;}
  if (id === CityCategory.NIGHTLIFE) {return CITY_AND_WORLDWIDE_CATEGORIES.nightlife;}
  if (id === CityCategory.MUSIC) {return CITY_AND_WORLDWIDE_CATEGORIES.music;}
  if (id === CityCategory.MOVIES) {return CITY_AND_WORLDWIDE_CATEGORIES.movies;}
  if (id === CityCategory.OUTDOORS) {return CITY_AND_WORLDWIDE_CATEGORIES.outdoors;}
  if (id === CityCategory.CULTURE || id === HomeCategory.CREATIVE) {return CITY_AND_WORLDWIDE_CATEGORIES.culture;}
  if (id === CityCategory.GAMING) {return CITY_AND_WORLDWIDE_CATEGORIES.gaming;}

  return CATEGORIES[id] || CITY_AND_WORLDWIDE_CATEGORIES.dining;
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

export const POPULAR_CITIES: CityOption[] = [
  { city: 'New York', region: 'New York', country: 'United States', displayName: 'New York, New York, United States', lat: 40.7128, lng: -74.006 },
  { city: 'London', region: 'Greater London', country: 'United Kingdom', displayName: 'London, United Kingdom', lat: 51.5074, lng: -0.1278 },
  { city: 'Tokyo', region: 'Kanto', country: 'Japan', displayName: 'Tokyo, Japan', lat: 35.6762, lng: 139.6503 },
  { city: 'Paris', region: 'Île-de-France', country: 'France', displayName: 'Paris, France', lat: 48.8566, lng: 2.3522 },
  { city: 'Los Angeles', region: 'California', country: 'United States', displayName: 'Los Angeles, California, United States', lat: 34.0522, lng: -118.2437 },
  { city: 'San Francisco', region: 'California', country: 'United States', displayName: 'San Francisco, California, United States', lat: 37.7749, lng: -122.4194 },
  { city: 'Chicago', region: 'Illinois', country: 'United States', displayName: 'Chicago, Illinois, United States', lat: 41.8781, lng: -87.6298 },
  { city: 'Austin', region: 'Texas', country: 'United States', displayName: 'Austin, Texas, United States', lat: 30.2672, lng: -97.7431 },
  { city: 'Miami', region: 'Florida', country: 'United States', displayName: 'Miami, Florida, United States', lat: 25.7617, lng: -80.1918 },
  { city: 'Seattle', region: 'Washington', country: 'United States', displayName: 'Seattle, Washington, United States', lat: 47.6062, lng: -122.3321 },
  { city: 'Berlin', region: 'Berlin', country: 'Germany', displayName: 'Berlin, Germany', lat: 52.52, lng: 13.405 },
  { city: 'Toronto', region: 'Ontario', country: 'Canada', displayName: 'Toronto, Ontario, Canada', lat: 43.6532, lng: -79.3832 },
  { city: 'Sydney', region: 'New South Wales', country: 'Australia', displayName: 'Sydney, New South Wales, Australia', lat: -33.8688, lng: 151.2093 },
  { city: 'Barcelona', region: 'Catalunya', country: 'Spain', displayName: 'Barcelona, Spain', lat: 41.3851, lng: 2.1734 },
  { city: 'Amsterdam', region: 'North Holland', country: 'Netherlands', displayName: 'Amsterdam, Netherlands', lat: 52.3676, lng: 4.9041 },
  { city: 'Singapore', region: 'Central Region', country: 'Singapore', displayName: 'Singapore, Singapore', lat: 1.3521, lng: 103.8198 },
  { city: 'Kuala Lumpur', region: 'Federal Territory', country: 'Malaysia', displayName: 'Kuala Lumpur, Malaysia', lat: 3.139, lng: 101.6869 },
  { city: 'Dubai', region: 'Dubai', country: 'United Arab Emirates', displayName: 'Dubai, United Arab Emirates', lat: 25.2048, lng: 55.2708 },
];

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
    category: HomeCategory.RELAX,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Reading Nook',
    vibe: ActivityVibe.SOLO,
    description: 'No screens for 2 hours. Just warm whisked matcha, warm lamp light, and a page-turner novel.',
    badge: 'Digital Detox',
  },
  {
    id: 'sug-home-rel-2',
    title: 'Eucalyptus Hot Bath & Ambient Soundscape',
    category: HomeCategory.RELAX,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Candlelit Bathroom',
    vibe: ActivityVibe.SOLO,
    description: 'Epsom salts, cedarwood candle, deep bath soak, and Brian Eno ambient soundscapes.',
    badge: 'Self-Care Night',
  },
  {
    id: 'sug-home-rel-3',
    title: 'Slow Living: Airplane Mode & 200-Page Book Sprint',
    category: HomeCategory.RELAX,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Cozy Armchair',
    vibe: ActivityVibe.SOLO,
    description: 'Phones locked in the other room. Blankets, chamomile tea, and uninterrupted book reading.',
    badge: 'Mindfulness',
  },
  {
    id: 'sug-home-rel-4',
    title: 'Candlelit Stretching & Lavender Pillow Mist',
    category: HomeCategory.RELAX,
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
    category: HomeCategory.MOVIES,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Living Room Projector',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Spirited Away and Howl’s Moving Castle with homemade stovetop butter popcorn and craft cider.',
    badge: 'Movie Marathon',
  },
  {
    id: 'sug-home-mov-2',
    title: '90s Cult Thriller Double Feature: Seven & The Game',
    category: HomeCategory.MOVIES,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Couch & Heavy Blanket',
    vibe: ActivityVibe.CHILL,
    description: 'David Fincher neon-noir suspense, lights dimmed to zero, gourmet crisps and dark chocolate.',
    badge: 'Double Feature',
  },
  {
    id: 'sug-home-mov-3',
    title: 'Discord Synchronized Watch Party with Faraway Friends',
    category: HomeCategory.MOVIES,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Virtual Living Room',
    vibe: ActivityVibe.SOCIAL,
    description: 'Streaming a hilarious campy b-movie together with voice chat reactions and live roast commentary.',
    badge: 'Watch Party',
  },
  {
    id: 'sug-home-mov-4',
    title: 'Nordic Noir Mystery Docuseries Deep Dive',
    category: HomeCategory.MOVIES,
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
    category: HomeCategory.COOKING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Kitchen Stove & Oven',
    vibe: ActivityVibe.SOCIAL,
    description: 'Crispy blistered pan pizza from scratch, fresh mozzarella, and hot honey finish.',
    badge: 'Pizza Night',
  },
  {
    id: 'sug-home-ck-2',
    title: 'Fresh Handmade Pasta Lab: Cacio e Pepe',
    category: HomeCategory.COOKING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Kitchen Island Counter',
    vibe: ActivityVibe.SOCIAL,
    description: 'Rolling dough from scratch, toasted black pepper, aged pecorino, and a full-bodied red wine.',
    badge: 'Handmade Pasta',
  },
  {
    id: 'sug-home-ck-3',
    title: 'Midnight DIY Ramen Counter: 12-Hour Broth',
    category: HomeCategory.COOKING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Home Kitchen',
    vibe: ActivityVibe.SOLO,
    description: 'Piping hot noodles, marinated ajitama soft egg, charred scallions, and chili garlic crunch.',
    badge: 'Midnight Craving',
  },
  {
    id: 'sug-home-ck-4',
    title: 'Warm Brown Butter Apple Crumble with Vanilla Ice Cream',
    category: HomeCategory.COOKING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Home Oven',
    vibe: ActivityVibe.CHILL,
    description: 'Baking spiced cinnamon apples with an oat crumble topping, filling the apartment with scent.',
    badge: 'Comfort Baking',
  },
  {
    id: 'sug-home-ck-5',
    title: 'Botanical Craft Cocktail & Non-Alcoholic Elixir Lab',
    category: HomeCategory.COOKING,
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
    category: HomeCategory.GAMING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Console',
    vibe: ActivityVibe.SOCIAL,
    description: 'Chaotic cooperative teamwork on the big screen with salty snacks and good laughs.',
    badge: 'Co-op Gaming',
  },
  {
    id: 'sug-home-gam-2',
    title: '1,000-Piece Jigsaw Puzzle & Chillhop Stream',
    category: HomeCategory.GAMING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Dining Table',
    vibe: ActivityVibe.CHILL,
    description: 'Spreading out pieces under warm pendant lights, sipping hot tea, and matching colors.',
    badge: 'Analog Focus',
  },
  {
    id: 'sug-home-gam-3',
    title: 'Tabletop Campaign: Catan, Wingspan, or Cascadia',
    category: HomeCategory.GAMING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Coffee Table',
    vibe: ActivityVibe.SOCIAL,
    description: 'Three intense rounds of tabletop strategy with warm pretzels and craft beer.',
    badge: 'Tabletop Night',
  },
  {
    id: 'sug-home-gam-4',
    title: 'Cozy Switch RPG Session in Bed under Warm Duvet',
    category: HomeCategory.GAMING,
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
    category: HomeCategory.MUSIC,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Listening Chair',
    vibe: ActivityVibe.SOLO,
    description: 'Full play-through of Pink Floyd or Miles Davis with eyes closed and zero distractions.',
    badge: 'Deep Listen',
  },
  {
    id: 'sug-home-mus-2',
    title: 'Living Room Acoustic Guitar & Lo-Fi Chill Beats Jam',
    category: HomeCategory.MUSIC,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Rug',
    vibe: ActivityVibe.CHILL,
    description: 'Fingerpicking chords over an ambient bedroom synth loop with soft fairy lights.',
    badge: 'Acoustic Jam',
  },
  {
    id: 'sug-home-mus-3',
    title: 'Boiler Room / Tiny Desk Concert Stream on Big Speakers',
    category: HomeCategory.MUSIC,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Soundbar',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Cranking up a high-energy live performance on YouTube with mood lighting across the room.',
    badge: 'Home Concert',
  },
  {
    id: 'sug-home-mus-4',
    title: 'Ambient Drone & Tibetan Singing Bowl Bedtime Session',
    category: HomeCategory.MUSIC,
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
    category: HomeCategory.CREATIVE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Desk Studio',
    vibe: ActivityVibe.SOLO,
    description: 'Blending indigo and ochre pigments on cold-press paper with chillhop in headphones.',
    badge: 'Creative Flow',
  },
  {
    id: 'sug-home-crt-2',
    title: 'Lego Botanical or Architecture Build Session',
    category: HomeCategory.CREATIVE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Table',
    vibe: ActivityVibe.CHILL,
    description: 'Assembling miniature modular buildings or succulent plants step-by-step with podcast.',
    badge: 'Hands-On Build',
  },
  {
    id: 'sug-home-crt-3',
    title: 'Late Night Creative Writing & Dark Chocolate',
    category: HomeCategory.CREATIVE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Bedside Desk Lamp',
    vibe: ActivityVibe.SOLO,
    description: 'Freeform journaling, poetry, or drafting short fiction while the city outside is quiet.',
    badge: 'Reflection',
  },
  {
    id: 'sug-home-crt-4',
    title: 'Balcony Stargazing with Hot Spiced Chai & Binoculars',
    category: HomeCategory.CREATIVE,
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
    category: CityCategory.MUSIC,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Smalls Jazz Club / Village Vanguard',
    vibe: ActivityVibe.CHILL,
    description: 'Intimate candlelit basement with world-class trumpet and double bass solos.',
    badge: 'Live Jazz',
  },
  {
    id: 'sug-loc-mus-2',
    title: 'Underground Indie Band Showcase',
    category: CityCategory.MUSIC,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'The Echo / Baby’s All Right',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Discovering 3 rising post-punk and dream-pop bands on a Friday night.',
    badge: 'Indie Scene',
  },
  {
    id: 'sug-loc-mus-3',
    title: 'Acoustic Singer-Songwriter Listening Room',
    category: CityCategory.MUSIC,
    type: SuggestionType.PLACE,
    venueOrPlace: 'The Living Room / Local Acoustic Cafe',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Pin-drop quiet room, warm acoustic guitar harmonies, and craft cider.',
    badge: 'Acoustic Gig',
  },
  {
    id: 'sug-loc-mus-4',
    title: 'Late-Night Vinyl DJ Set in Audiophile Lounge',
    category: CityCategory.MUSIC,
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
    category: CityCategory.DINING,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Ippudo or Momofuku Noodle Bar',
    vibe: ActivityVibe.SOLO,
    description: 'Rich 16-hour broth, ajitama egg, and piping hot gyoza past midnight.',
    badge: 'Midnight Craving',
  },
  {
    id: 'sug-loc-din-2',
    title: 'Hidden Wood-Fired Neapolitan Pizza Spot',
    category: CityCategory.DINING,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Artisanal Pizzeria in the arts district',
    vibe: ActivityVibe.SOCIAL,
    description: 'Crisp leopard-spotted crust, fresh buffalo mozzarella, and spicy hot honey.',
    badge: 'Foodie Pick',
  },
  {
    id: 'sug-loc-din-3',
    title: 'Street Taco Crawl & Fresh Churros',
    category: CityCategory.DINING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Neighborhood Food Truck Plaza',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Al pastor with grilled pineapple, salsa verde, and fresh cinnamon churros.',
    badge: 'Street Food',
  },
  {
    id: 'sug-loc-din-4',
    title: 'Authentic Izakaya Skewers & Draft Beer',
    category: CityCategory.DINING,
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
    category: CityCategory.NIGHTLIFE,
    type: SuggestionType.PLACE,
    venueOrPlace: 'The Library Speakeasy',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Secret password at the door, dim amber lamps, and smoked bourbon old fashioneds.',
    badge: 'Hidden Gem',
  },
  {
    id: 'sug-loc-bar-2',
    title: 'Rooftop Cocktail Hour at Golden Hour',
    category: CityCategory.NIGHTLIFE,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Overlook Skyline Lounge',
    vibe: ActivityVibe.SOCIAL,
    description: 'Watching the city switch on its night lights with a botanical spritz and sunset views.',
    badge: 'Skyline Views',
  },
  {
    id: 'sug-loc-bar-3',
    title: 'Artisanal Mezcal & Tequila Tasting Den',
    category: CityCategory.NIGHTLIFE,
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
    category: CityCategory.MOVIES,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Lincoln Square IMAX or Arthouse Cinema',
    vibe: ActivityVibe.CHILL,
    description: 'Immersive sound and visuals on massive screen with a giant tub of warm butter popcorn.',
    badge: 'IMAX Cinema',
  },
  {
    id: 'sug-loc-mov-2',
    title: 'Spirited Away 35mm Midnight Revival',
    category: CityCategory.MOVIES,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Local Independent Arthouse Cinema',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Studio Ghibli classic remastered on film with craft sodas and retro cinema seats.',
    badge: 'Cult Classic',
  },
  {
    id: 'sug-loc-mov-3',
    title: 'Rooftop Cinema Club: 90s Neon Thriller Night',
    category: CityCategory.MOVIES,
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
    category: CityCategory.OUTDOORS,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Griffith Observatory Lawn or Twin Peaks',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Hot spiced chai, star chart app, watching constellations and twinkling city lights below.',
    badge: 'Stargazing',
  },
  {
    id: 'sug-loc-out-2',
    title: 'Late Night Waterfront Promenade Walk',
    category: CityCategory.OUTDOORS,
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
    category: CityCategory.GAMING,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Barcade / Ground Kontrol',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Tokens, classic 80s arcade cabinets, craft cider, and competitive Street Fighter II.',
    badge: 'Retro Arcade',
  },
  {
    id: 'sug-loc-gam-2',
    title: 'Board Game Cafe Campaign: Catan & Wingspan',
    category: CityCategory.GAMING,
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
    category: CityCategory.CULTURE,
    type: SuggestionType.PLACE,
    venueOrPlace: 'Modern Art Pavilion After Dark',
    vibe: ActivityVibe.CHILL,
    description: 'Art installations without daytime crowds, ambient DJ set in the sculpture courtyard.',
    badge: 'After Hours',
  },
  {
    id: 'sug-loc-cul-2',
    title: 'Underground Comedy Cellar Late Show',
    category: CityCategory.CULTURE,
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
    category: CityCategory.MUSIC,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Worldwide Stream',
    vibe: ActivityVibe.ENERGETIC,
    description: 'Tuning into cutting-edge underground Berlin, London, or Tokyo DJ sets with live chat.',
    badge: 'Global Stream',
  },
  {
    id: 'sug-ww-mus-2',
    title: 'Cercle Sunset Electronic Set from Historic World Wonder',
    category: CityCategory.MUSIC,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Cercle Worldwide Stream',
    vibe: ActivityVibe.CHILL,
    description: 'Breathtaking 4K cinematography and melodic deep house filmed at ancient monuments.',
    badge: 'Scenic Concert',
  },
  {
    id: 'sug-ww-mus-3',
    title: 'NPR Tiny Desk Concert Global Binge Marathon',
    category: CityCategory.MUSIC,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Living Room Everywhere',
    vibe: ActivityVibe.CHILL,
    description: 'Intimate acoustic sets from global artists: Mac Miller, Dua Lipa, and Stromae.',
    badge: 'Acoustic Gold',
  },
  {
    id: 'sug-ww-mov-1',
    title: 'Global Anime & Sci-Fi Simulcast World Premiere',
    category: CityCategory.MOVIES,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Global Simulcast Stream',
    vibe: ActivityVibe.SOCIAL,
    description: 'Watching the newest episode drop in real-time alongside global fan communities.',
    badge: 'World Premiere',
  },
  {
    id: 'sug-ww-mov-2',
    title: 'Wong Kar-wai World Cinema Double Feature: Neon Hong Kong',
    category: CityCategory.MOVIES,
    type: SuggestionType.MOVIE,
    venueOrPlace: 'Streaming / MUBI Worldwide',
    vibe: ActivityVibe.ROMANTIC,
    description: 'In the Mood for Love and Chungking Express with moody ambient night lighting.',
    badge: 'World Cinema',
  },
  {
    id: 'sug-ww-din-1',
    title: 'Authentic Roman Carbonara Midnight Challenge',
    category: CityCategory.DINING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Kitchen Anywhere Worldwide',
    vibe: ActivityVibe.CHILL,
    description: 'Strictly 4 ingredients: guanciale, pecorino romano, fresh egg yolks, and cracked black pepper.',
    badge: 'Global Recipe',
  },
  {
    id: 'sug-ww-din-2',
    title: 'Tokyo Street-Style Smash Burger & Crispy Fries Experiment',
    category: CityCategory.DINING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Cast Iron Skillet Worldwide',
    vibe: ActivityVibe.SOCIAL,
    description: 'Ultra-thin crispy lacy edges, kewpie miso mayo, American cheese, and toasted brioche.',
    badge: 'Street Food Lab',
  },
  {
    id: 'sug-ww-out-1',
    title: 'Perseid & Geminid Meteor Shower Dark Sky Stargazing',
    category: CityCategory.OUTDOORS,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Dark Sky Lookout Worldwide',
    vibe: ActivityVibe.ROMANTIC,
    description: 'Spotting dozens of shooting stars per hour away from light pollution under open skies.',
    badge: 'Meteor Shower',
  },
  {
    id: 'sug-ww-out-2',
    title: 'Tracking the International Space Station (ISS) Transit',
    category: CityCategory.OUTDOORS,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Open Sky Worldwide',
    vibe: ActivityVibe.SOLO,
    description: 'Watching the bright station silently glide across the stars at 17,500 mph.',
    badge: 'Satellite Pass',
  },
  {
    id: 'sug-ww-gam-1',
    title: 'Global Online Chess Blitz Arena (Lichess / Chess.com)',
    category: CityCategory.GAMING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Global Online Arena',
    vibe: ActivityVibe.SOLO,
    description: 'Adrenaline-packed 3-minute blitz tournaments against players from Oslo to São Paulo.',
    badge: 'Online Blitz',
  },
  {
    id: 'sug-ww-gam-2',
    title: 'Cross-Continental Discord Tabletop / Jackbox Party',
    category: CityCategory.GAMING,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Discord Voice & Video',
    vibe: ActivityVibe.SOCIAL,
    description: 'Laughing until 2 AM with a circle of close friends spanning four time zones.',
    badge: 'Global Party',
  },
  {
    id: 'sug-ww-cul-1',
    title: 'International Midnight Philosophy & Journaling Session',
    category: CityCategory.CULTURE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Desk by Candlelight Worldwide',
    vibe: ActivityVibe.SOLO,
    description: 'Reading Marcus Aurelius Meditations or Haruki Murakami as the hemisphere sleeps.',
    badge: 'Deep Reflection',
  },
  {
    id: 'sug-ww-cul-2',
    title: 'Virtual Global Museum Tour: Louvre & Uffizi High-Res Walk',
    category: CityCategory.CULTURE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Digital Screen Worldwide',
    vibe: ActivityVibe.CHILL,
    description: 'Exploring gigapixel Renaissance masterworks and virtual palace corridors at your own pace.',
    badge: 'Virtual Museum',
  },
  {
    id: 'sug-ww-bar-1',
    title: 'Global Virtual Speakeasy & Vinyl Listening Lounge',
    category: CityCategory.NIGHTLIFE,
    type: SuggestionType.ACTIVITY,
    venueOrPlace: 'Worldwide Nightlife Stream',
    vibe: ActivityVibe.CHILL,
    description: 'Tuning into Tokyo audiophile bar streams with botanical cocktail recipes and ambient lo-fi.',
    badge: 'Virtual Lounge',
  },
];

// Backwards-compatible default
export const STATIC_SUGGESTIONS: SuggestionItem[] = LOCATION_SUGGESTIONS;

/**
 * Returns the relevant suggestions pool according to the active scope:
 * - 'home' -> HOME_SUGGESTIONS (strictly home, relax, cooking, movies, gaming, music, creative)
 * - 'city' | 'region' -> LOCATION_SUGGESTIONS (venues, gigs, speakeasies, ramen shops)
 * - 'worldwide' -> WORLDWIDE_SUGGESTIONS (global streams, universal experiences, stargazing, nightlife)
 */
export function getSuggestionsForScope(
  scope: ScopeFilter,
  category?: ActivityCategory | AllFilter,
  typeFilter?: SuggestionType | AllFilter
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
    if (scope === ScopeFilter.HOME) {
      const target = category === HomeCategory.COZY ? HomeCategory.RELAX : category;
      pool = pool.filter((s) => s.category === target || (target === HomeCategory.RELAX && s.category === HomeCategory.COZY));
    } else {
      pool = pool.filter((s) => s.category === category);
    }
  }

  if (typeFilter && typeFilter !== ALL_FILTER) {
    pool = pool.filter((s) => s.type === typeFilter);
  }

  return pool;
}
