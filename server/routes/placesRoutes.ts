import { Router } from 'express';
import { placesContracts } from '#shared/schemas/places';
import { bindContractRoute } from '../middleware/contractMiddleware';
import { fetchWalkIsochrone, fetchWalkingRoute } from '../services/openRouteService';
import { RankedCityItem, GoogleSearchTextPayload, GooglePlaceResult, PhotonFeature, PhotonCityFeature } from '../types';

export const placesRouter = Router();

const STANDARD_STATE_COUNTRIES = new Set([
  'united states',
  'united states of america',
  'usa',
  'us',
  'canada',
  'australia',
]);

function formatCityStateCountry(city: string, state?: string, country?: string): string {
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

// Curated global cities formatted cleanly in English
const CURATED_CITIES_AUTOCOMPLETE = [
  {
    city: 'New York',
    region: 'New York',
    country: 'United States',
    displayName: 'New York, New York, United States',
    lat: 40.7128,
    lng: -74.006,
    isCurated: true,
  },
  {
    city: 'London',
    region: 'Greater London',
    country: 'United Kingdom',
    displayName: 'London, United Kingdom',
    lat: 51.5074,
    lng: -0.1278,
    isCurated: true,
  },
  {
    city: 'Tokyo',
    region: 'Kanto',
    country: 'Japan',
    displayName: 'Tokyo, Japan',
    lat: 35.6762,
    lng: 139.6503,
    isCurated: true,
  },
  {
    city: 'Paris',
    region: 'Île-de-France',
    country: 'France',
    displayName: 'Paris, France',
    lat: 48.8566,
    lng: 2.3522,
    isCurated: true,
  },
  {
    city: 'Los Angeles',
    region: 'California',
    country: 'United States',
    displayName: 'Los Angeles, California, United States',
    lat: 34.0522,
    lng: -118.2437,
    isCurated: true,
  },
  {
    city: 'San Francisco',
    region: 'California',
    country: 'United States',
    displayName: 'San Francisco, California, United States',
    lat: 37.7749,
    lng: -122.4194,
    isCurated: true,
  },
  {
    city: 'Chicago',
    region: 'Illinois',
    country: 'United States',
    displayName: 'Chicago, Illinois, United States',
    lat: 41.8781,
    lng: -87.6298,
    isCurated: true,
  },
  {
    city: 'Austin',
    region: 'Texas',
    country: 'United States',
    displayName: 'Austin, Texas, United States',
    lat: 30.2672,
    lng: -97.7431,
    isCurated: true,
  },
  {
    city: 'Miami',
    region: 'Florida',
    country: 'United States',
    displayName: 'Miami, Florida, United States',
    lat: 25.7617,
    lng: -80.1918,
    isCurated: true,
  },
  {
    city: 'Seattle',
    region: 'Washington',
    country: 'United States',
    displayName: 'Seattle, Washington, United States',
    lat: 47.6062,
    lng: -122.3321,
    isCurated: true,
  },
  {
    city: 'Washington',
    region: 'District of Columbia',
    country: 'United States',
    displayName: 'Washington, District of Columbia, United States',
    lat: 38.9072,
    lng: -77.0369,
    isCurated: true,
  },
  {
    city: 'Berlin',
    region: 'Berlin',
    country: 'Germany',
    displayName: 'Berlin, Germany',
    lat: 52.52,
    lng: 13.405,
    isCurated: true,
  },
  {
    city: 'Toronto',
    region: 'Ontario',
    country: 'Canada',
    displayName: 'Toronto, Ontario, Canada',
    lat: 43.6532,
    lng: -79.3832,
    isCurated: true,
  },
  {
    city: 'Vancouver',
    region: 'British Columbia',
    country: 'Canada',
    displayName: 'Vancouver, British Columbia, Canada',
    lat: 49.2827,
    lng: -123.1207,
    isCurated: true,
  },
  {
    city: 'Sydney',
    region: 'New South Wales',
    country: 'Australia',
    displayName: 'Sydney, New South Wales, Australia',
    lat: -33.8688,
    lng: 151.2093,
    isCurated: true,
  },
  {
    city: 'Melbourne',
    region: 'Victoria',
    country: 'Australia',
    displayName: 'Melbourne, Victoria, Australia',
    lat: -37.8136,
    lng: 144.9631,
    isCurated: true,
  },
  {
    city: 'Barcelona',
    region: 'Catalunya',
    country: 'Spain',
    displayName: 'Barcelona, Spain',
    lat: 41.3851,
    lng: 2.1734,
    isCurated: true,
  },
  {
    city: 'Madrid',
    region: 'Community of Madrid',
    country: 'Spain',
    displayName: 'Madrid, Spain',
    lat: 40.4168,
    lng: -3.7038,
    isCurated: true,
  },
  {
    city: 'Amsterdam',
    region: 'North Holland',
    country: 'Netherlands',
    displayName: 'Amsterdam, Netherlands',
    lat: 52.3676,
    lng: 4.9041,
    isCurated: true,
  },
  {
    city: 'Rome',
    region: 'Lazio',
    country: 'Italy',
    displayName: 'Rome, Italy',
    lat: 41.9028,
    lng: 12.4964,
    isCurated: true,
  },
  {
    city: 'York',
    region: 'England',
    country: 'United Kingdom',
    displayName: 'York, United Kingdom',
    lat: 53.959,
    lng: -1.0815,
    isCurated: true,
  },
  {
    city: 'Dublin',
    region: 'Leinster',
    country: 'Ireland',
    displayName: 'Dublin, Ireland',
    lat: 53.3498,
    lng: -6.2603,
    isCurated: true,
  },
  {
    city: 'Singapore',
    region: 'Central Region',
    country: 'Singapore',
    displayName: 'Singapore, Singapore',
    lat: 1.3521,
    lng: 103.8198,
    isCurated: true,
  },
  {
    city: 'Kuala Lumpur',
    region: 'Federal Territory',
    country: 'Malaysia',
    displayName: 'Kuala Lumpur, Malaysia',
    lat: 3.139,
    lng: 101.6869,
    isCurated: true,
  },
  {
    city: 'Bangkok',
    region: 'Bangkok',
    country: 'Thailand',
    displayName: 'Bangkok, Thailand',
    lat: 13.7563,
    lng: 100.5018,
    isCurated: true,
  },
  {
    city: 'Jakarta',
    region: 'Jakarta',
    country: 'Indonesia',
    displayName: 'Jakarta, Indonesia',
    lat: -6.2088,
    lng: 106.8456,
    isCurated: true,
  },
  {
    city: 'Dubai',
    region: 'Dubai',
    country: 'United Arab Emirates',
    displayName: 'Dubai, United Arab Emirates',
    lat: 25.2048,
    lng: 55.2708,
    isCurated: true,
  },
  {
    city: 'Mexico City',
    region: 'CDMX',
    country: 'Mexico',
    displayName: 'Mexico City, Mexico',
    lat: 19.4326,
    lng: -99.1332,
    isCurated: true,
  },
  {
    city: 'Seoul',
    region: 'Gyeonggi',
    country: 'South Korea',
    displayName: 'Seoul, South Korea',
    lat: 37.5665,
    lng: 126.978,
    isCurated: true,
  },
  {
    city: 'Boston',
    region: 'Massachusetts',
    country: 'United States',
    displayName: 'Boston, Massachusetts, United States',
    lat: 42.3601,
    lng: -71.0589,
    isCurated: true,
  },
  {
    city: 'Denver',
    region: 'Colorado',
    country: 'United States',
    displayName: 'Denver, Colorado, United States',
    lat: 39.7392,
    lng: -104.9903,
    isCurated: true,
  },
  {
    city: 'Atlanta',
    region: 'Georgia',
    country: 'United States',
    displayName: 'Atlanta, Georgia, United States',
    lat: 33.749,
    lng: -84.388,
    isCurated: true,
  },
];

function normalizeSearchText(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function computeCitySearchScore(item: RankedCityItem, rawQuery: string): number {
  const q = normalizeSearchText(rawQuery);
  if (!q) {
    return 0;
  }

  const city = normalizeSearchText(item.city);
  const region = normalizeSearchText(item.region);
  const country = normalizeSearchText(item.country);
  const display = normalizeSearchText(item.displayName);

  let score = 0;

  // 1. PRIMARY MATCH: CITY NAME
  if (city === q) {
    score = 10000;
  } else if (city.startsWith(q)) {
    score = 8500 - Math.min((city.length - q.length) * 10, 400);
  } else {
    const words = city.split(/[\s,.-]+/);
    const wordIndex = words.findIndex((w) => w.startsWith(q) || w === q);
    if (wordIndex !== -1) {
      score = 7500 - wordIndex * 50 - Math.min((city.length - q.length) * 10, 400);
    } else if (city.includes(q)) {
      score = 6500 - Math.min((city.length - q.length) * 10, 400);
    }
  }

  if (score > 0) {
    if (item.isCurated) {
      score += 500;
    }
    if (item.importance) {
      score += Math.min(item.importance * 50, 150);
    }
    return score;
  }

  // 2. SECONDARY MATCH: STATE / REGION
  if (region === q) {
    score = 4500;
  } else if (region.startsWith(q)) {
    score = 4000 - Math.min((region.length - q.length) * 10, 300);
  } else {
    const rWords = region.split(/[\s,.-]+/);
    if (rWords.some((w) => w.startsWith(q))) {
      score = 3500;
    } else if (region.includes(q)) {
      score = 3000;
    }
  }

  if (score > 0) {
    if (item.isCurated) {
      score += 50;
    }
    return score;
  }

  // 3. TERTIARY MATCH: COUNTRY
  if (country === q) {
    score = 2500;
  } else if (country.startsWith(q)) {
    score = 2000 - Math.min((country.length - q.length) * 10, 200);
  } else {
    const cWords = country.split(/[\s,.-]+/);
    if (cWords.some((w) => w.startsWith(q))) {
      score = 1600;
    } else if (country.includes(q)) {
      score = 1200;
    }
  }

  if (score > 0) {
    if (item.isCurated) {
      score += 50;
    }
    return score;
  }

  // 4. FALLBACK MATCH: ANYWHERE IN DISPLAY NAME
  if (display.includes(q)) {
    score = 800;
  }

  return score;
}

// Places Search: Google Places API (New) with resilient OpenStreetMap Photon fallback
bindContractRoute(placesRouter, placesContracts.searchPlaces, async (_req, res, { query: parsedQuery }) => {
  const query = (parsedQuery.query || '').trim();
  const city = (parsedQuery.city || '').trim();
  const lat =
    typeof parsedQuery.lat === 'number' ? parsedQuery.lat : parsedQuery.lat ? parseFloat(parsedQuery.lat) : undefined;
  const lng =
    typeof parsedQuery.lng === 'number' ? parsedQuery.lng : parsedQuery.lng ? parseFloat(parsedQuery.lng) : undefined;

  if (!query) {
    return res.json({ results: [] });
  }

  const googleApiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  const textQuery = city && !query.toLowerCase().includes(city.toLowerCase()) ? `${query} ${city}` : query;

  if (googleApiKey) {
    try {
      const payload: GoogleSearchTextPayload = {
        textQuery,
        pageSize: 8,
      };

      if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
        payload.locationBias = {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: 25000.0,
          },
        };
      }

      const gResponse = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleApiKey,
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.types,places.primaryTypeDisplayName',
        },
        body: JSON.stringify(payload),
      });

      if (gResponse.ok) {
        const data = (await gResponse.json()) as { places?: GooglePlaceResult[] };
        if (Array.isArray(data.places) && data.places.length > 0) {
          const results = data.places
            .map((p) => ({
              id: p.id || `gplace-${Math.random().toString(36).substring(2, 9)}`,
              name: p.displayName?.text || query,
              address: p.formattedAddress || (city ? `${city}` : ''),
              lat: p.location?.latitude,
              lng: p.location?.longitude,
              rating: p.rating,
              userRatingCount: p.userRatingCount,
              category: p.primaryTypeDisplayName?.text || (p.types?.[0]?.replace(/_/g, ' ') ?? 'Place'),
              source: 'google',
            }))
            .filter(
              (item): item is typeof item & { lat: number; lng: number } =>
                item.lat !== undefined && item.lng !== undefined,
            );

          if (results.length > 0) {
            return res.json({ results, source: 'google' });
          }
        }
      }
    } catch {
      // Google Places API unavailable or failed; seamlessly fall back to Photon OSM
    }
  }

  // OpenStreetMap Photon Geocoding fallback
  try {
    let photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(textQuery)}&limit=8`;
    if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
      photonUrl += `&lat=${lat}&lon=${lng}`;
    }

    const photonRes = await fetch(photonUrl, {
      headers: { 'User-Agent': 'Tonight-Activity-Planner/1.0' },
    });

    if (photonRes.ok) {
      const pData = (await photonRes.json()) as { features?: PhotonFeature[] };
      if (Array.isArray(pData.features) && pData.features.length > 0) {
        const results = pData.features
          .map((feat: PhotonFeature, idx: number) => {
            const props = feat.properties || {};
            const coords = feat.geometry?.coordinates || [];
            const lon = coords[0];
            const latitude = coords[1];

            const name = props.name || props.street || query;
            const addressParts = [
              props.housenumber ? `${props.housenumber} ${props.street || ''}`.trim() : props.street,
              props.locality || props.district,
              props.city,
              props.state,
              props.country,
            ].filter(Boolean);

            return {
              id: `osm-${props.osm_id || idx}`,
              name,
              address: addressParts.join(', ') || (city ? `${city}` : ''),
              lat: latitude,
              lng: lon,
              category: props.osm_value ? props.osm_value.replace(/_/g, ' ') : 'Place',
              source: 'photon',
            };
          })
          .filter(
            (item): item is typeof item & { lat: number; lng: number } =>
              item.lat !== undefined && item.lng !== undefined,
          );

        if (results.length > 0) {
          return res.json({ results, source: 'photon' });
        }
      }
    }
  } catch {
    // Photon fallback unavailable; returns empty results cleanly
  }

  res.json({ results: [] });
});

// Reverse geocoding for dropped map pins & location detection
bindContractRoute(placesRouter, placesContracts.reverseGeocode, async (_req, res, { query: { lat, lng } }) => {
  try {
    const osmRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, {
      headers: { 'User-Agent': 'Tonight-Activity-Planner/1.0' },
    });

    if (osmRes.ok) {
      const data = await osmRes.json();
      const addr = data.address || {};
      const placeName =
        data.name ||
        addr.amenity ||
        addr.building ||
        addr.leisure ||
        addr.shop ||
        addr.tourism ||
        (addr.road ? `${addr.house_number ? addr.house_number + ' ' : ''}${addr.road}` : '') ||
        'Pinned Spot';

      const cityName = addr.city || addr.town || addr.village || addr.municipality || 'Nearby Location';
      const stateName = addr.state || addr.province || addr.county || '';
      const countryName = addr.country || 'Global';

      const displayName = formatCityStateCountry(cityName, stateName, countryName);

      const fullAddress = data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      return res.json({
        name: placeName,
        address: fullAddress,
        neighborhood: addr.neighbourhood || addr.suburb || addr.city_district || '',
        city: cityName,
        region: stateName || cityName,
        country: countryName,
        displayName,
        lat,
        lng,
      });
    }
  } catch {
    // Upstream geocoder unavailable; falls back to coordinate placeholder
  }

  res.json({
    name: 'Pinned Spot',
    address: `Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    city: 'Selected Location',
    region: 'Local Area',
    country: 'Global',
    displayName: `Coordinates: (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
    lat,
    lng,
  });
});

// Dedicated Cities & Locations Autocomplete endpoint - English only, city-first ranking
bindContractRoute(placesRouter, placesContracts.autocompleteCities, async (_req, res, { query: parsedQuery }) => {
  const q = (parsedQuery.q || '').trim();

  if (!q || q.length < 2) {
    return res.json({ results: CURATED_CITIES_AUTOCOMPLETE });
  }

  const matchedCurated: RankedCityItem[] = CURATED_CITIES_AUTOCOMPLETE.filter((c) => computeCitySearchScore(c, q) > 0);

  let osmResults: RankedCityItem[] = [];
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=en&osm_tag=place&limit=20`;
    const photonRes = await fetch(photonUrl, {
      headers: {
        'User-Agent': 'Tonight-Activity-Planner/1.0',
        'Accept-Language': 'en',
      },
    });

    if (photonRes.ok) {
      const pData = (await photonRes.json()) as { features?: PhotonCityFeature[] };
      if (Array.isArray(pData.features) && pData.features.length > 0) {
        const validFeatures = pData.features.filter((feat: PhotonCityFeature) => {
          const props = feat.properties || {};
          const osmVal = (props.osm_value || '').toLowerCase();
          if (osmVal === 'square' || osmVal === 'locality' || osmVal === 'neighbourhood' || osmVal === 'quarter') {
            return false;
          }
          return true;
        });

        osmResults = validFeatures
          .map((feat: PhotonCityFeature): RankedCityItem | undefined => {
            const props = feat.properties || {};
            const coords = feat.geometry?.coordinates || [];
            const lat = coords[1];
            const lng = coords[0];
            const cityName = props['name:en'] || props.name || props.city || '';
            const stateName = props['state:en'] || props.state || '';
            const countryName = props['country:en'] || props.country || '';
            if (!cityName || lat === undefined || lng === undefined) {
              return undefined;
            }

            const osmVal = (props.osm_value || '').toLowerCase();
            const osmType = (props.type || '').toLowerCase();
            let importance = 1;
            if (osmVal === 'city' || osmType === 'city' || osmVal === 'state') {
              importance = 3;
            } else if (osmVal === 'town') {
              importance = 2;
            }

            const displayName = formatCityStateCountry(cityName, stateName, countryName);
            return {
              city: cityName,
              region: stateName || cityName,
              country: countryName || 'Global',
              displayName,
              lat,
              lng,
              importance,
            };
          })
          .filter((item): item is RankedCityItem => item !== undefined);
      }
    }
  } catch {
    // Upstream query failed; gracefully rely on curated city matching
  }

  const seen = new Set<string>();
  const combined: RankedCityItem[] = [];

  for (const item of [...matchedCurated, ...osmResults]) {
    const key = item.displayName.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(item);
    }
  }

  combined.sort((a, b) => {
    const scoreA = computeCitySearchScore(a, q);
    const scoreB = computeCitySearchScore(b, q);
    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }
    const impA = a.importance || (a.isCurated ? 2 : 1);
    const impB = b.importance || (b.isCurated ? 2 : 1);
    return impB - impA;
  });

  res.json({ results: combined.slice(0, 10) });
});

// Pedestrian street routing between itinerary stops (OpenRouteService with graceful fallback)
bindContractRoute(placesRouter, placesContracts.walkingRoute, async (_req, res, { body }) => {
  const result = await fetchWalkingRoute(body.stops);
  res.json(result);
});

// 15-minute pedestrian walking isochrone polygon (OpenRouteService with graceful fallback)
bindContractRoute(placesRouter, placesContracts.walkIsochrone, async (_req, res, { query }) => {
  const result = await fetchWalkIsochrone(query.lat, query.lng, query.minutes);
  res.json(result);
});
