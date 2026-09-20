import { VenueSuggestion, ALL_FILTER, ActivityVibe, CityCategory } from '../types';

export const CITY_COORDINATES: Record<string, { lat: number; lng: number; zoom: number }> = {
  'New York': { lat: 40.7128, lng: -74.006, zoom: 12 },
  'London': { lat: 51.5074, lng: -0.1278, zoom: 12 },
  'Tokyo': { lat: 35.6762, lng: 139.6503, zoom: 12 },
  'Paris': { lat: 48.8566, lng: 2.3522, zoom: 12 },
  'Los Angeles': { lat: 34.0522, lng: -118.2437, zoom: 11 },
  'San Francisco': { lat: 37.7749, lng: -122.4194, zoom: 12 },
  'Berlin': { lat: 52.52, lng: 13.405, zoom: 12 },
  'Toronto': { lat: 43.6532, lng: -79.3832, zoom: 12 },
  'Austin': { lat: 30.2672, lng: -97.7431, zoom: 12 },
  'Sydney': { lat: -33.8688, lng: 151.2093, zoom: 12 },
  'Singapore': { lat: 1.3521, lng: 103.8198, zoom: 12 },
  'Kuala Lumpur': { lat: 3.139, lng: 101.6869, zoom: 12 },
  'Dubai': { lat: 25.2048, lng: 55.2708, zoom: 12 },
  'Barcelona': { lat: 41.3851, lng: 2.1734, zoom: 12 },
  'Amsterdam': { lat: 52.3676, lng: 4.9041, zoom: 12 },
  'Rome': { lat: 41.9028, lng: 12.4964, zoom: 12 },
};

export const CURATED_VENUES: VenueSuggestion[] = [
  // --- NEW YORK ---
  {
    id: 'nyc-1',
    name: 'AMC Lincoln Square IMAX',
    category: CityCategory.MOVIES,
    city: 'New York',
    address: '1998 Broadway, New York, NY 10023',
    neighborhood: 'Upper West Side',
    lat: 40.7753,
    lng: -73.9822,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Watching Dune or latest blockbuster in 70mm Dual Laser IMAX with large popcorn',
    popularFor: 'Largest 15/70mm IMAX screen in the US',
    rating: 4.8,
  },
  {
    id: 'nyc-2',
    name: 'Nitehawk Cinema Williamsburg',
    category: CityCategory.MOVIES,
    city: 'New York',
    address: '136 Metropolitan Ave, Brooklyn, NY 11249',
    neighborhood: 'Williamsburg',
    lat: 40.7161,
    lng: -73.9626,
    vibe: ActivityVibe.ROMANTIC,
    recommendedPlan: 'Indie late-night thriller screening with craft cocktails & truffle popcorn served to your seat',
    popularFor: 'Dine-in Arthouse Cinema',
    rating: 4.7,
  },
  {
    id: 'nyc-3',
    name: 'Ippudo NY East Village',
    category: CityCategory.DINING,
    city: 'New York',
    address: '65 4th Ave, New York, NY 10003',
    neighborhood: 'East Village',
    lat: 40.7309,
    lng: -73.9904,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Steaming Shiromaru ramen counter session with pork buns and cold Sapporo',
    popularFor: 'Legendary Hakata Tonkotsu Ramen',
    rating: 4.6,
  },
  {
    id: 'nyc-3b',
    name: 'Ippudo East Village',
    category: CityCategory.DINING,
    city: 'New York',
    address: '65 4th Ave, New York, NY 10003',
    neighborhood: 'East Village',
    lat: 40.7309,
    lng: -73.9904,
    vibe: ActivityVibe.SOLO,
    recommendedPlan: 'Late night Tonkotsu ramen with extra chashu',
    popularFor: 'World famous Hakata ramen',
    rating: 4.6,
  },
  {
    id: 'nyc-highline',
    name: 'The High Line',
    category: CityCategory.OUTDOORS,
    city: 'New York',
    address: '820 Washington St, New York, NY 10014',
    neighborhood: 'Chelsea & Meatpacking',
    lat: 40.748,
    lng: -74.0048,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Golden hour walk along the elevated park & Chelsea Market bites',
    popularFor: 'Iconic elevated linear rail park & Hudson sunset views',
    rating: 4.8,
  },
  {
    id: 'nyc-ifc',
    name: 'IFC Center',
    category: CityCategory.MOVIES,
    city: 'New York',
    address: '323 6th Ave, New York, NY 10014',
    neighborhood: 'Greenwich Village',
    lat: 40.7312,
    lng: -74.001,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Watching classic cinema on 35mm followed by cortados',
    popularFor: 'Independent & 35mm repertory cinema',
    rating: 4.7,
  },
  {
    id: 'nyc-smalls',
    name: 'Smalls Jazz Club',
    category: CityCategory.MUSIC,
    city: 'New York',
    address: '183 W 10th St, New York, NY 10014',
    neighborhood: 'Greenwich Village',
    lat: 40.7339,
    lng: -74.0028,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Acoustic jazz set & espresso in intimate basement club',
    popularFor: 'Historic basement Greenwich Village jazz venue',
    rating: 4.7,
  },
  {
    id: 'nyc-moma',
    name: 'Museum of Modern Art (MoMA)',
    category: CityCategory.CULTURE,
    city: 'New York',
    address: '11 W 53rd St, New York, NY 10019',
    neighborhood: 'Midtown Manhattan',
    lat: 40.7614,
    lng: -73.9776,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Evening modern art browsing & sculpture garden walk',
    popularFor: 'World-renowned modern art collection',
    rating: 4.8,
  },
  {
    id: 'nyc-4',
    name: 'Katz’s Delicatessen',
    category: CityCategory.DINING,
    city: 'New York',
    address: '205 E Houston St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    lat: 40.7223,
    lng: -73.9874,
    vibe: ActivityVibe.ENERGETIC,
    recommendedPlan: 'Late-night hot pastrami on rye with sour pickles and cream soda',
    popularFor: 'Iconic NY Deli & Pastrami since 1888',
    rating: 4.6,
  },
  {
    id: 'nyc-5',
    name: 'Please Don’t Tell (PDT)',
    category: CityCategory.NIGHTLIFE,
    city: 'New York',
    address: '113 St Marks Pl, New York, NY 10009',
    neighborhood: 'East Village',
    lat: 40.7271,
    lng: -73.9837,
    vibe: ActivityVibe.ROMANTIC,
    recommendedPlan: 'Hidden phone booth speakeasy entry for bespoke bourbon and mezcal cocktails',
    popularFor: 'Classic Speakeasy hidden behind phone booth',
    rating: 4.7,
  },
  {
    id: 'nyc-6',
    name: 'Blue Note Jazz Club',
    category: CityCategory.MUSIC,
    city: 'New York',
    address: '131 W 3rd St, New York, NY 10012',
    neighborhood: 'Greenwich Village',
    lat: 40.7305,
    lng: -74.0007,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: '10:30 PM acoustic jazz set with Old Fashioneds in intimate booth',
    popularFor: 'World famous jazz venue',
    rating: 4.6,
  },
  {
    id: 'nyc-7',
    name: 'Brooklyn Bridge Park Pier 1',
    category: CityCategory.OUTDOORS,
    city: 'New York',
    address: '334 Furman St, Brooklyn, NY 11201',
    neighborhood: 'DUMBO',
    lat: 40.7024,
    lng: -73.9972,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Evening skyline stroll under the stars looking out over illuminated Lower Manhattan',
    popularFor: 'Waterfront sunset and skyline panorama',
    rating: 4.9,
  },
  {
    id: 'nyc-8',
    name: 'Barcade Brooklyn',
    category: CityCategory.GAMING,
    city: 'New York',
    address: '388 Union Ave, Brooklyn, NY 11211',
    neighborhood: 'Williamsburg',
    lat: 40.7121,
    lng: -73.9514,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Retro 80s arcade marathon (Pac-Man, Galaga, Street Fighter II) with local draft IPAs',
    popularFor: 'Original Arcade & Craft Beer bar',
    rating: 4.5,
  },
  {
    id: 'nyc-9',
    name: 'The Comedy Cellar',
    category: CityCategory.CULTURE,
    city: 'New York',
    address: '117 MacDougal St, New York, NY 10012',
    neighborhood: 'Greenwich Village',
    lat: 40.7301,
    lng: -74.0006,
    vibe: ActivityVibe.ENERGETIC,
    recommendedPlan: 'Late night stand-up comedy showcase with surprise celebrity drops',
    popularFor: 'America’s premier comedy cellar club',
    rating: 4.8,
  },

  // --- LONDON ---
  {
    id: 'lon-1',
    name: 'BFI Southbank',
    category: CityCategory.MOVIES,
    city: 'London',
    address: 'Belvedere Rd, London SE1 8XT',
    neighborhood: 'South Bank',
    lat: 51.5065,
    lng: -0.1162,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Rare 35mm film retrospective along the Thames with riverside craft beer',
    popularFor: 'British Film Institute flagship cinema',
    rating: 4.7,
  },
  {
    id: 'lon-2',
    name: 'Dishoom Shoreditch',
    category: CityCategory.DINING,
    city: 'London',
    address: '7 Boundary St, London E2 7JE',
    neighborhood: 'Shoreditch',
    lat: 51.5255,
    lng: -0.0766,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Black Daal, spicy lamb chops, and house chai cocktails in Bombay cafe style',
    popularFor: 'Bombay comfort dining and Permit Room',
    rating: 4.7,
  },
  {
    id: 'lon-3',
    name: 'Nightjar Shoreditch',
    category: CityCategory.NIGHTLIFE,
    city: 'London',
    address: '129 City Rd, London EC1V 1JB',
    neighborhood: 'Old Street',
    lat: 51.5273,
    lng: -0.0877,
    vibe: ActivityVibe.ROMANTIC,
    recommendedPlan: 'Speakeasy cocktail flight with live jazz & blues quintet',
    popularFor: 'Award-winning prohibition-era cocktails',
    rating: 4.6,
  },
  {
    id: 'lon-4',
    name: 'Ronnie Scott’s Jazz Club',
    category: CityCategory.MUSIC,
    city: 'London',
    address: '47 Frith St, London W1D 4HT',
    neighborhood: 'Soho',
    lat: 51.5132,
    lng: -0.1319,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Midnight late-late show jazz jam with espresso martinis',
    popularFor: 'Historic Soho jazz institution since 1959',
    rating: 4.7,
  },
  {
    id: 'lon-5',
    name: 'Primrose Hill Viewpoint',
    category: CityCategory.OUTDOORS,
    city: 'London',
    address: 'Primrose Hill Rd, London NW1 4NR',
    neighborhood: 'Camden',
    lat: 51.5394,
    lng: -0.1607,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Blanket picnic with thermos tea watching London skyline light up',
    popularFor: 'Panoramic London night view',
    rating: 4.8,
  },

  // --- TOKYO ---
  {
    id: 'tyo-1',
    name: 'TOHO Cinemas Shinjuku',
    category: CityCategory.MOVIES,
    city: 'Tokyo',
    address: '1-19-1 Kabukicho, Shinjuku, Tokyo 160-0021',
    neighborhood: 'Kabukicho',
    lat: 35.6953,
    lng: 139.7022,
    vibe: ActivityVibe.ENERGETIC,
    recommendedPlan: 'Late IMAX screening underneath the giant Godzilla head in Kabukicho',
    popularFor: 'Godzilla Head & Premier IMAX theatre',
    rating: 4.5,
  },
  {
    id: 'tyo-2',
    name: 'Ichiran Ramen Shibuya',
    category: CityCategory.DINING,
    city: 'Tokyo',
    address: '1-22-7 Jinnan, Shibuya, Tokyo 150-0041',
    neighborhood: 'Shibuya',
    lat: 35.6617,
    lng: 139.7003,
    vibe: ActivityVibe.SOLO,
    recommendedPlan: 'Customized spicy rich tonkotsu ramen in individual flavor-focus booth',
    popularFor: 'Solo ramen dining experience',
    rating: 4.6,
  },
  {
    id: 'tyo-3',
    name: 'Bar Trench Ebisu',
    category: CityCategory.NIGHTLIFE,
    city: 'Tokyo',
    address: '1-5-8 Ebisunishi, Shibuya, Tokyo 150-0021',
    neighborhood: 'Ebisu',
    lat: 35.6477,
    lng: 139.7078,
    vibe: ActivityVibe.ROMANTIC,
    recommendedPlan: 'Intimate absinthe & herbal cocktail tasting session with master bartenders',
    popularFor: 'World top 50 craft cocktail bar',
    rating: 4.7,
  },
  {
    id: 'tyo-4',
    name: 'Blue Note Tokyo Aoyama',
    category: CityCategory.MUSIC,
    city: 'Tokyo',
    address: '6-3-16 Minamiaoyama, Minato, Tokyo 107-0062',
    neighborhood: 'Minato / Omotesando',
    lat: 35.6599,
    lng: 139.7153,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'World-class international jazz live performance with French bistro tapas',
    popularFor: 'Tokyo’s premier jazz club',
    rating: 4.7,
  },
  {
    id: 'tyo-5',
    name: 'Roppongi Hills Mori Tower Sky Deck',
    category: CityCategory.OUTDOORS,
    city: 'Tokyo',
    address: '6-10-1 Roppongi, Minato, Tokyo 106-0032',
    neighborhood: 'Roppongi',
    lat: 35.6605,
    lng: 139.7292,
    vibe: ActivityVibe.ROMANTIC,
    recommendedPlan: 'Open-air observation deck with 360 degree twinkling Tokyo Tower view',
    popularFor: 'Rooftop night observatory',
    rating: 4.7,
  },
  {
    id: 'tyo-6',
    name: 'Omoide Yokocho (Memory Lane)',
    category: CityCategory.DINING,
    city: 'Tokyo',
    address: '1-2 Nishishinjuku, Shinjuku, Tokyo 160-0023',
    neighborhood: 'Shinjuku',
    lat: 35.6933,
    lng: 139.6997,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Yakitori skewers hot off the charcoal grill with cold draft beer in lantern alley',
    popularFor: 'Historic post-war yakitori alley',
    rating: 4.5,
  },

  // --- PARIS ---
  {
    id: 'par-1',
    name: 'Le Grand Rex',
    category: CityCategory.MOVIES,
    city: 'Paris',
    address: '1 Bd Poissonnière, 75002 Paris',
    neighborhood: '2nd Arrondissement',
    lat: 48.8704,
    lng: 2.3482,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Classic film screening in Europe’s largest Art Deco movie palace with starry ceiling',
    popularFor: 'Historic grand cinema & Art Deco auditorium',
    rating: 4.6,
  },
  {
    id: 'par-2',
    name: 'Bouillon Chartier',
    category: CityCategory.DINING,
    city: 'Paris',
    address: '7 Rue du Faubourg Montmartre, 75009 Paris',
    neighborhood: 'Grands Boulevards',
    lat: 48.8718,
    lng: 2.3432,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Confit de canard, steak frites and carafe of red wine written directly on the paper tablecloth',
    popularFor: 'Historic 1896 Belle Époque brasserie',
    rating: 4.4,
  },
  {
    id: 'par-3',
    name: 'Little Red Door',
    category: CityCategory.NIGHTLIFE,
    city: 'Paris',
    address: '60 Rue Charlot, 75003 Paris',
    neighborhood: 'Le Marais',
    lat: 48.8637,
    lng: 2.3638,
    vibe: ActivityVibe.ROMANTIC,
    recommendedPlan: 'Farm-to-glass creative cocktails guided by poetic flavor menus',
    popularFor: 'Pioneering Marais cocktail lounge',
    rating: 4.6,
  },
  {
    id: 'par-4',
    name: 'Pont des Arts & Seine Riverbanks',
    category: CityCategory.OUTDOORS,
    city: 'Paris',
    address: 'Pont des Arts, 75006 Paris',
    neighborhood: 'Saint-Germain',
    lat: 48.8584,
    lng: 2.3375,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Moonlit walk along the Seine watching boats pass with warm crêpes',
    popularFor: 'Panoramic Seine evening views and romantic atmosphere',
    rating: 4.8,
  },

  // --- LOS ANGELES ---
  {
    id: 'la-1',
    name: 'New Beverly Cinema',
    category: CityCategory.MOVIES,
    city: 'Los Angeles',
    address: '7165 Beverly Blvd, Los Angeles, CA 90036',
    neighborhood: 'Fairfax',
    lat: 34.0763,
    lng: -118.346,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Quentin Tarantino owned 35mm double feature with vintage trailers and vegan popcorn',
    popularFor: 'Dedicated 35mm film screenings',
    rating: 4.8,
  },
  {
    id: 'la-2',
    name: 'Griffith Observatory & Lawn',
    category: CityCategory.OUTDOORS,
    city: 'Los Angeles',
    address: '2800 E Observatory Rd, Los Angeles, CA 90027',
    neighborhood: 'Los Feliz',
    lat: 34.1184,
    lng: -118.3004,
    vibe: ActivityVibe.ROMANTIC,
    recommendedPlan: 'Looking through historic Zeiss telescopes at Jupiter and gazing over LA city lights',
    popularFor: 'Stargazing and panoramic Los Angeles basin view',
    rating: 4.9,
  },
  {
    id: 'la-3',
    name: 'Guelaguetza Restaurant',
    category: CityCategory.DINING,
    city: 'Los Angeles',
    address: '3014 W Olympic Blvd, Los Angeles, CA 90006',
    neighborhood: 'Koreatown',
    lat: 34.0532,
    lng: -118.3013,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Oaxacan black mole tlayudas with mezcal copitas and live marimba music',
    popularFor: 'James Beard Award winning Oaxacan institution',
    rating: 4.7,
  },

  // --- SAN FRANCISCO ---
  {
    id: 'sf-1',
    name: 'Castro Theatre',
    category: CityCategory.MOVIES,
    city: 'San Francisco',
    address: '429 Castro St, San Francisco, CA 94114',
    neighborhood: 'The Castro',
    lat: 37.7621,
    lng: -122.4349,
    vibe: ActivityVibe.ENERGETIC,
    recommendedPlan: 'Sing-along movie musical with mighty Wurlitzer pipe organ opening',
    popularFor: 'Historic cinema palace and pipe organ',
    rating: 4.8,
  },
  {
    id: 'sf-2',
    name: 'Smuggler’s Cove',
    category: CityCategory.NIGHTLIFE,
    city: 'San Francisco',
    address: '650 Gough St, San Francisco, CA 94102',
    neighborhood: 'Hayes Valley',
    lat: 37.7794,
    lng: -122.4231,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Exotic multi-level tiki hideaway with flaming cocktails and 700+ rare rums',
    popularFor: 'World’s most celebrated tiki cocktail lounge',
    rating: 4.7,
  },
  {
    id: 'sf-3',
    name: 'Twin Peaks Overlook',
    category: CityCategory.OUTDOORS,
    city: 'San Francisco',
    address: '501 Twin Peaks Blvd, San Francisco, CA 94114',
    neighborhood: 'Twin Peaks',
    lat: 37.7544,
    lng: -122.4477,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Windy night view over the glowing grid of Market Street and the Bay Bridge',
    popularFor: '360 degree panoramic SF city view',
    rating: 4.8,
  },

  // --- BERLIN ---
  {
    id: 'ber-1',
    name: 'Kino International',
    category: CityCategory.MOVIES,
    city: 'Berlin',
    address: 'Karl-Marx-Allee 33, 10178 Berlin',
    neighborhood: 'Mitte',
    lat: 52.5204,
    lng: 13.4216,
    vibe: ActivityVibe.CHILL,
    recommendedPlan: 'Berlinale festival premiere screening in iconic 1960s socialist modernist theater',
    popularFor: 'Iconic architecture and cinema history',
    rating: 4.7,
  },
  {
    id: 'ber-2',
    name: 'Klunkerkranich Rooftop',
    category: CityCategory.NIGHTLIFE,
    city: 'Berlin',
    address: 'Karl-Marx-Str. 66, 12043 Berlin',
    neighborhood: 'Neukölln',
    lat: 52.4828,
    lng: 13.4338,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Sunset beers on parking garage rooftop garden with live DJ sets and pizza',
    popularFor: 'Alternative rooftop garden over Berlin',
    rating: 4.6,
  },
  {
    id: 'ber-3',
    name: 'Mustafa’s Gemüse Kebap',
    category: CityCategory.DINING,
    city: 'Berlin',
    address: 'Mehringdamm 32, 10961 Berlin',
    neighborhood: 'Kreuzberg',
    lat: 52.4939,
    lng: 13.3882,
    vibe: ActivityVibe.SOCIAL,
    recommendedPlan: 'Late-night toasted pita döner stuffed with roasted vegetables, feta and lemon juice',
    popularFor: 'World famous Berlin vegetable döner kebap',
    rating: 4.6,
  }
];

export function getVenuesForCity(city: string, category?: string): VenueSuggestion[] {
  return CURATED_VENUES.filter((v) => {
    const cityMatch = v.city.toLowerCase() === city.toLowerCase();
    if (!cityMatch) {return false;}
    if (category && category !== ALL_FILTER) {
      return v.category === category;
    }
    return true;
  });
}

export function searchVenues(query: string, city: string, category?: string): VenueSuggestion[] {
  const normalizedQuery = query.toLowerCase().trim();
  const cityVenues = CURATED_VENUES.filter(
    (v) => v.city.toLowerCase() === city.toLowerCase() || city.toLowerCase() === ALL_FILTER
  );

  if (!normalizedQuery) {
    if (category && category !== ALL_FILTER) {
      return cityVenues.filter((v) => v.category === category).slice(0, 8);
    }
    return cityVenues.slice(0, 8);
  }

  return cityVenues
    .filter((v) => {
      const matchName = v.name.toLowerCase().includes(normalizedQuery);
      const matchNeighborhood = v.neighborhood.toLowerCase().includes(normalizedQuery);
      const matchPlan = v.recommendedPlan.toLowerCase().includes(normalizedQuery);
      const matchAddress = v.address.toLowerCase().includes(normalizedQuery);
      const matchCat = v.category.toLowerCase().includes(normalizedQuery);
      return matchName || matchNeighborhood || matchPlan || matchAddress || matchCat;
    })
    .slice(0, 8);
}

export function findMatchingVenue(nameOrQuery: string, city: string): VenueSuggestion | undefined {
  if (!nameOrQuery || !nameOrQuery.trim()) {return undefined;}
  const q = nameOrQuery.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
  const qTokens = q.split(/\s+/).filter((t) => t.length > 2 && t !== 'the' && t !== 'and' && t !== 'club' && t !== 'bar');

  const cityVenues = CURATED_VENUES.filter(
    (v) => !city || v.city.toLowerCase() === city.toLowerCase() || city.toLowerCase() === ALL_FILTER
  );

  // Exact or direct inclusion match
  const directMatch = cityVenues.find((v) => {
    const cleanVn = v.name.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
    return cleanVn.includes(q) || q.includes(cleanVn);
  });
  if (directMatch) {return directMatch;}

  // Token overlap match
  if (qTokens.length > 0) {
    const scored = cityVenues
      .map((v) => {
        const vn = v.name.toLowerCase().replace(/[^a-z0-9]/g, ' ');
        const score = qTokens.reduce((acc, token) => (vn.includes(token) ? acc + 1 : acc), 0);
        return { venue: v, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scored.length > 0 && scored[0].score >= Math.min(2, qTokens.length)) {
      return scored[0].venue;
    }
  }

  return undefined;
}
