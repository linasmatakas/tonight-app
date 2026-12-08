import { ActivityVibe, AvatarColor, CityCategory, PlanScope, TimeSlot } from '#shared/types';
import type { StoredActivity } from '../types';

const MAP_SEED_ID_START = 100000;

interface HotzoneHub {
  name: string;
  lat: number;
  lng: number;
  spreadDeg: number;
  weight: number;
}

interface CitySeedSpec {
  city: string;
  region: string;
  country: string;
  count: number;
  hubs: HotzoneHub[];
}

const WORLD_HOTZONE_SPECS: CitySeedSpec[] = [
  {
    city: 'Vilnius',
    region: 'Vilnius County',
    country: 'Lithuania',
    count: 120,
    hubs: [
      { name: 'Old Town', lat: 54.6795, lng: 25.2877, spreadDeg: 0.008, weight: 35 },
      { name: 'Užupis', lat: 54.6805, lng: 25.2975, spreadDeg: 0.006, weight: 22 },
      { name: 'Naujamiestis', lat: 54.6775, lng: 25.2685, spreadDeg: 0.009, weight: 25 },
      { name: 'Šnipiškės', lat: 54.6965, lng: 25.2795, spreadDeg: 0.008, weight: 20 },
      { name: 'Žvėrynas', lat: 54.694, lng: 25.252, spreadDeg: 0.007, weight: 18 },
    ],
  },
  {
    city: 'London',
    region: 'Greater London',
    country: 'United Kingdom',
    count: 110,
    hubs: [
      { name: 'Soho', lat: 51.5136, lng: -0.1365, spreadDeg: 0.01, weight: 32 },
      { name: 'Shoreditch', lat: 51.5246, lng: -0.078, spreadDeg: 0.011, weight: 30 },
      { name: 'Camden', lat: 51.539, lng: -0.1426, spreadDeg: 0.01, weight: 20 },
      { name: 'South Bank', lat: 51.5055, lng: -0.1145, spreadDeg: 0.01, weight: 16 },
      { name: 'Brixton', lat: 51.4613, lng: -0.1156, spreadDeg: 0.01, weight: 12 },
    ],
  },
  {
    city: 'Berlin',
    region: 'Berlin',
    country: 'Germany',
    count: 100,
    hubs: [
      { name: 'Kreuzberg', lat: 52.4995, lng: 13.4215, spreadDeg: 0.012, weight: 30 },
      { name: 'Friedrichshain', lat: 52.5125, lng: 13.454, spreadDeg: 0.011, weight: 24 },
      { name: 'Neukölln', lat: 52.481, lng: 13.435, spreadDeg: 0.012, weight: 20 },
      { name: 'Mitte', lat: 52.524, lng: 13.401, spreadDeg: 0.01, weight: 16 },
      { name: 'Prenzlauer Berg', lat: 52.5388, lng: 13.4244, spreadDeg: 0.01, weight: 10 },
    ],
  },
  {
    city: 'New York',
    region: 'New York',
    country: 'United States',
    count: 90,
    hubs: [
      { name: 'Lower East Side', lat: 40.7185, lng: -73.988, spreadDeg: 0.009, weight: 26 },
      { name: 'Williamsburg', lat: 40.7145, lng: -73.957, spreadDeg: 0.011, weight: 24 },
      { name: 'West Village', lat: 40.7336, lng: -74.0027, spreadDeg: 0.008, weight: 18 },
      { name: 'Bushwick', lat: 40.703, lng: -73.922, spreadDeg: 0.011, weight: 12 },
      { name: 'Midtown', lat: 40.7549, lng: -73.984, spreadDeg: 0.009, weight: 10 },
    ],
  },
  {
    city: 'Tokyo',
    region: 'Tokyo',
    country: 'Japan',
    count: 90,
    hubs: [
      { name: 'Shibuya', lat: 35.6595, lng: 139.7004, spreadDeg: 0.009, weight: 28 },
      { name: 'Shinjuku', lat: 35.6938, lng: 139.7034, spreadDeg: 0.01, weight: 24 },
      { name: 'Shimokitazawa', lat: 35.6615, lng: 139.6682, spreadDeg: 0.008, weight: 16 },
      { name: 'Roppongi', lat: 35.6627, lng: 139.7312, spreadDeg: 0.008, weight: 12 },
      { name: 'Ginza', lat: 35.6717, lng: 139.7649, spreadDeg: 0.008, weight: 10 },
    ],
  },
  {
    city: 'Barcelona',
    region: 'Catalonia',
    country: 'Spain',
    count: 60,
    hubs: [
      { name: 'El Born', lat: 41.3852, lng: 2.1833, spreadDeg: 0.006, weight: 20 },
      { name: 'El Raval', lat: 41.3795, lng: 2.1685, spreadDeg: 0.007, weight: 16 },
      { name: 'Gràcia', lat: 41.4036, lng: 2.1565, spreadDeg: 0.008, weight: 14 },
      { name: 'Barceloneta', lat: 41.3795, lng: 2.1895, spreadDeg: 0.006, weight: 10 },
    ],
  },
  {
    city: 'Paris',
    region: 'Île-de-France',
    country: 'France',
    count: 6,
    hubs: [{ name: 'Le Marais', lat: 48.8575, lng: 2.3584, spreadDeg: 0.015, weight: 1 }],
  },
  {
    city: 'Amsterdam',
    region: 'North Holland',
    country: 'Netherlands',
    count: 6,
    hubs: [{ name: 'Jordaan', lat: 52.3752, lng: 4.884, spreadDeg: 0.015, weight: 1 }],
  },
  {
    city: 'Lisbon',
    region: 'Lisbon',
    country: 'Portugal',
    count: 5,
    hubs: [{ name: 'Bairro Alto', lat: 38.7139, lng: -9.1465, spreadDeg: 0.012, weight: 1 }],
  },
  {
    city: 'Seoul',
    region: 'Seoul',
    country: 'South Korea',
    count: 5,
    hubs: [{ name: 'Hongdae', lat: 37.5563, lng: 126.9237, spreadDeg: 0.015, weight: 1 }],
  },
  {
    city: 'Warsaw',
    region: 'Masovian',
    country: 'Poland',
    count: 4,
    hubs: [{ name: 'Śródmieście', lat: 52.2297, lng: 21.0122, spreadDeg: 0.014, weight: 1 }],
  },
  {
    city: 'Sydney',
    region: 'New South Wales',
    country: 'Australia',
    count: 4,
    hubs: [{ name: 'Surry Hills', lat: -33.8845, lng: 151.2111, spreadDeg: 0.015, weight: 1 }],
  },
];

const CATEGORIES: CityCategory[] = [
  CityCategory.DINING,
  CityCategory.NIGHTLIFE,
  CityCategory.MUSIC,
  CityCategory.MOVIES,
  CityCategory.OUTDOORS,
  CityCategory.CULTURE,
  CityCategory.GAMING,
];

const VIBES: ActivityVibe[] = [
  ActivityVibe.SOCIAL,
  ActivityVibe.CHILL,
  ActivityVibe.ENERGETIC,
  ActivityVibe.ROMANTIC,
  ActivityVibe.SOLO,
];

const TIME_SLOTS: TimeSlot[] = [
  TimeSlot.SLOT_6_30_PM,
  TimeSlot.SLOT_7_00_PM,
  TimeSlot.SLOT_8_00_PM,
  TimeSlot.SLOT_9_00_PM,
  TimeSlot.LATE_NIGHT,
  TimeSlot.MIDNIGHT,
];

const AVATAR_COLORS: AvatarColor[] = [
  AvatarColor.VIOLET,
  AvatarColor.EMERALD,
  AvatarColor.ROSE,
  AvatarColor.AMBER,
  AvatarColor.CYAN,
  AvatarColor.INDIGO,
];

const PLAN_TEMPLATES: Record<CityCategory, string[]> = {
  [CityCategory.DINING]: [
    'Late-night ramen bowl',
    'Wood-fired sourdough pizza',
    'Tapas & vermouth',
    'Street taco crawl',
  ],
  [CityCategory.NIGHTLIFE]: ['Natural wine flights', 'Rooftop negronis', 'Neon rooftop DJ set', 'Candlelit mezcal bar'],
  [CityCategory.MUSIC]: [
    'Vinyl listening session',
    'Live jazz quartet',
    'Deep house warehouse set',
    'Indie acoustic gig',
  ],
  [CityCategory.MOVIES]: [
    'Midnight cult film screening',
    'Rooftop indie cinema',
    '35mm sci-fi double feature',
    'Outdoor documentary night',
  ],
  [CityCategory.OUTDOORS]: [
    'Sunset hill viewpoint',
    'Starlit park picnic',
    'Canal night walk',
    'Moonlit bridge stroll',
  ],
  [CityCategory.CULTURE]: [
    'Late gallery opening',
    'Night photography walk',
    'Spoken word & poetry slam',
    'After-hours museum tour',
  ],
  [CityCategory.GAMING]: [
    'Retro arcade high-score run',
    'Board games & craft soda',
    'Late-night chess club',
    'Co-op indie lounge session',
  ],
};

const VENUE_NAMES_BY_CATEGORY: Record<CityCategory, string[]> = {
  [CityCategory.DINING]: [
    'Kuro Ramen House',
    'Forno Antico',
    'Bar Vermut',
    'Taco Taller',
    'Bistro Nocturne',
    'Osteria Luna',
    'Sourdough & Fire',
    'Noodle Atelier',
  ],
  [CityCategory.NIGHTLIFE]: [
    'The Velvet Room',
    'Amber Wine Cellar',
    'Roofline Terrace',
    'Mezcaleria Sol',
    'Glasshouse Bar',
    'Copper & Rye',
    'Botanica Lounge',
    'Midnight Taproom',
  ],
  [CityCategory.MUSIC]: [
    'Blue Note Basement',
    'Hi-Fi Listening Club',
    'Warehouse 14',
    'Echo Chamber',
    'Vinyl & Tonic',
    'Soundstage Loft',
    'Resonance Hall',
    'The Jazz Corner',
  ],
  [CityCategory.MOVIES]: [
    'Kino Lumière',
    '35mm Picture House',
    'Rooftop Screen',
    'Cinephile Studio',
    'Reel & Velvet',
    'Starlight Cinema',
  ],
  [CityCategory.OUTDOORS]: [
    'Riverbank Promenade',
    'Hilltop Overlook',
    'Lantern Bridge',
    'Botanical Lawn',
    'Canal Terrace',
    'Twilight Pier',
  ],
  [CityCategory.CULTURE]: [
    'Gallery Nord',
    'Atelier Modern',
    'Nightwing Bookshop',
    'Studio K',
    'Old Town Courtyard',
    'The Print Room',
  ],
  [CityCategory.GAMING]: [
    'Pixel Arcade',
    'Meeple & Malt',
    'Rook & Bishop Club',
    'Neon Joystick',
    'Tabletop Haven',
    '8-Bit Lounge',
  ],
};

const STREET_SUFFIXES = ['St', 'Ave', 'Ln', 'Blvd', 'Way', 'Sq'];

const ALIAS_PREFIXES = ['Neon', 'Velvet', 'Midnight', 'Lunar', 'Cosmic', 'Amber', 'Electric', 'Quiet'];
const ALIAS_NOUNS = ['Owl', 'Fox', 'Nomad', 'Drifter', 'Stargazer', 'Vinylist', 'Comet', 'Rover'];

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeightedHub(hubs: HotzoneHub[], rand: () => number): HotzoneHub {
  const totalWeight = hubs.reduce((sum, hub) => sum + hub.weight, 0);
  let target = rand() * totalWeight;
  for (const hub of hubs) {
    target -= hub.weight;
    if (target <= 0) {
      return hub;
    }
  }
  return hubs[0];
}

/**
 * Generates deterministic tonight activities distributed across global
 * nightlife hotzones for spatial hex-grid, pin-cap, and dev DB testing.
 * Default `scale = 1` generates 600 records.
 */
export function generateWorldHotzoneActivities(date: string, scale = 1): StoredActivity[] {
  const rand = createMulberry32(20261206);
  const generated: StoredActivity[] = [];
  let nextId = MAP_SEED_ID_START;

  for (const spec of WORLD_HOTZONE_SPECS) {
    const targetCount = Math.max(1, Math.round(spec.count * scale));
    for (let i = 0; i < targetCount; i++) {
      const hub = pickWeightedHub(spec.hubs, rand);
      // Box-Muller-ish radial clustering around each neighborhood hub
      const angle = rand() * Math.PI * 2;
      const radius = Math.sqrt(rand()) * hub.spreadDeg;
      const lat = Number((hub.lat + Math.sin(angle) * radius).toFixed(6));
      const lng = Number((hub.lng + Math.cos(angle) * radius * 1.45).toFixed(6));

      const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)];
      const titles = PLAN_TEMPLATES[category];
      const baseTitle = titles[Math.floor(rand() * titles.length)];
      const venues = VENUE_NAMES_BY_CATEGORY[category];
      const venueName = venues[Math.floor(rand() * venues.length)];
      const streetNum = 4 + Math.floor(rand() * 140);
      const streetSuffix = STREET_SUFFIXES[Math.floor(rand() * STREET_SUFFIXES.length)];
      const vibe = VIBES[Math.floor(rand() * VIBES.length)];
      const timeSlot = TIME_SLOTS[Math.floor(rand() * TIME_SLOTS.length)];
      const alias = `${ALIAS_PREFIXES[Math.floor(rand() * ALIAS_PREFIXES.length)]} ${ALIAS_NOUNS[Math.floor(rand() * ALIAS_NOUNS.length)]}`;
      const avatarColor = AVATAR_COLORS[Math.floor(rand() * AVATAR_COLORS.length)];
      const plusOnesCount = 1 + Math.floor(Math.pow(rand(), 2) * 28);

      generated.push({
        id: nextId++,
        userId: 1,
        title: `${baseTitle} in ${hub.name}`,
        category,
        venueOrPlace: venueName,
        venueAddress: `${streetNum} ${hub.name} ${streetSuffix}, ${spec.city}`,
        lat,
        lng,
        city: spec.city,
        region: spec.region,
        country: spec.country,
        scope: PlanScope.CITY,
        timeSlot,
        vibe,
        plusOnesCount,
        usedAlias: true,
        anonymousAuthor: {
          alias,
          avatarColor,
          badgeIcon: 'Sparkles',
        },
        createdAt: new Date(Date.now() - Math.floor(rand() * 1000 * 60 * 300)),
        date,
      });
    }
  }

  return generated;
}
