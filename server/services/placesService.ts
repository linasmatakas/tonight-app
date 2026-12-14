import { CITY_VENUE_RADIUS_METERS, formatCityDisplayName } from '#shared/utils/geo';
import type {
  GooglePlaceResult,
  GoogleSearchTextPayload,
  PhotonCityFeature,
  PhotonFeature,
  RankedCityItem,
} from '../types';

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
    if (item.planCount && item.planCount > 0) {
      score += 300;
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
    return score;
  }

  // 4. FALLBACK MATCH: ANYWHERE IN DISPLAY NAME
  if (display.includes(q)) {
    score = 800;
  }

  return score;
}

export interface SearchPlacesParams {
  query: string;
  city: string;
  lat?: number;
  lng?: number;
}

/**
 * Searches venues via Google Places API (New) with resilient OpenStreetMap Photon fallback.
 */
export async function searchPlaces(params: SearchPlacesParams) {
  const { query, city, lat, lng } = params;
  if (!query) {
    return { results: [] };
  }

  const googleApiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  const textQuery = city && !query.toLowerCase().includes(city.toLowerCase()) ? `${query} ${city}` : query;

  if (googleApiKey) {
    try {
      const payload: GoogleSearchTextPayload = {
        textQuery,
        pageSize: 8,
      };

      if (lat !== undefined && lng !== undefined && !Number.isNaN(lat) && !Number.isNaN(lng)) {
        payload.locationBias = {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: CITY_VENUE_RADIUS_METERS,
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
            return { results, source: 'google' };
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
    if (lat !== undefined && lng !== undefined && !Number.isNaN(lat) && !Number.isNaN(lng)) {
      photonUrl += `&lat=${lat}&lon=${lng}`;
    }

    const photonRes = await fetch(photonUrl, {
      headers: { 'User-Agent': 'Tonight-Activity-Planner/1.0' },
      signal: AbortSignal.timeout(4000),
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
          return { results, source: 'photon' };
        }
      }
    }
  } catch {
    // Photon fallback unavailable; returns empty results cleanly
  }

  return { results: [] };
}

/**
 * Reverse-geocodes map coordinates via OpenStreetMap Nominatim with coordinate fallback.
 */
export async function reverseGeocode(lat: number, lng: number) {
  try {
    const osmRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, {
      headers: { 'User-Agent': 'Tonight-Activity-Planner/1.0' },
      signal: AbortSignal.timeout(4000),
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
      const displayName = formatCityDisplayName(cityName, stateName, countryName);
      const fullAddress = data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

      return {
        name: placeName,
        address: fullAddress,
        neighborhood: addr.neighbourhood || addr.suburb || addr.city_district || '',
        city: cityName,
        region: stateName || cityName,
        country: countryName,
        displayName,
        lat,
        lng,
      };
    }
  } catch {
    // Upstream geocoder unavailable; falls back to coordinate placeholder
  }

  return {
    name: 'Pinned Spot',
    address: `Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    city: 'Selected Location',
    region: 'Local Area',
    country: 'Global',
    displayName: `Coordinates: (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
    lat,
    lng,
  };
}

interface OpenMeteoGeoResult {
  name?: string;
  admin1?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  population?: number;
  feature_code?: string;
}

async function fetchOpenMeteoCities(query: string): Promise<RankedCityItem[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=15&language=en&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) {
    return [];
  }
  const data = (await res.json()) as { results?: OpenMeteoGeoResult[] };
  if (!Array.isArray(data.results)) {
    return [];
  }

  return data.results
    .filter((item) => !item.feature_code || item.feature_code.startsWith('PPL'))
    .map((item): RankedCityItem | undefined => {
      const cityName = (item.name || '').trim();
      const stateName = (item.admin1 || '').trim();
      const countryName = (item.country || '').trim();
      if (!cityName || item.latitude === undefined || item.longitude === undefined) {
        return undefined;
      }
      const pop = item.population ?? 0;
      let importance = 1;
      if (pop >= 500_000) {
        importance = 4;
      } else if (pop >= 100_000) {
        importance = 3;
      } else if (pop >= 20_000) {
        importance = 2;
      }
      return {
        city: cityName,
        region: stateName || cityName,
        country: countryName || 'Global',
        displayName: formatCityDisplayName(cityName, stateName, countryName),
        lat: item.latitude,
        lng: item.longitude,
        importance,
      };
    })
    .filter((item): item is RankedCityItem => item !== undefined);
}

/**
 * Autocompletes global cities in English with city-first ranking (Open-Meteo primary + Photon OSM fallback).
 * Empty queries return live active cities from the database (`activeCities`).
 */
export async function autocompleteCities(
  rawQuery: string,
  activeCities: readonly RankedCityItem[] = [],
): Promise<{ results: RankedCityItem[] }> {
  const q = rawQuery.trim();
  if (!q || q.length < 2) {
    return { results: [...activeCities] };
  }

  const matchedActive: RankedCityItem[] = activeCities.filter((c) => computeCitySearchScore(c, q) > 0);

  let externalResults: RankedCityItem[] = [];
  try {
    externalResults = await fetchOpenMeteoCities(q);
  } catch {
    // Open-Meteo unavailable; fall back to Photon OSM below
  }

  if (externalResults.length === 0) {
    try {
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=en&limit=15`;
      const photonRes = await fetch(photonUrl, {
        headers: {
          'User-Agent': 'Tonight-Activity-Planner/1.0',
          'Accept-Language': 'en',
        },
        signal: AbortSignal.timeout(4000),
      });

      if (photonRes.ok) {
        const pData = (await photonRes.json()) as { features?: PhotonCityFeature[] };
        if (Array.isArray(pData.features) && pData.features.length > 0) {
          const validFeatures = pData.features.filter((feat: PhotonCityFeature) => {
            const props = feat.properties || {};
            const osmVal = (props.osm_value || '').toLowerCase();
            return osmVal === 'city' || osmVal === 'town' || osmVal === 'village' || osmVal === 'municipality';
          });

          externalResults = validFeatures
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
              let importance = 1;
              if (osmVal === 'city') {
                importance = 3;
              } else if (osmVal === 'town') {
                importance = 2;
              }

              const displayName = formatCityDisplayName(cityName, stateName, countryName);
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
      // Upstream geocoders unavailable; gracefully return active DB matches
    }
  }

  const seen = new Set<string>();
  const combined: RankedCityItem[] = [];

  for (const item of [...matchedActive, ...externalResults]) {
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
    const impA = a.importance || (a.planCount ? 2 : 1);
    const impB = b.importance || (b.planCount ? 2 : 1);
    return impB - impA;
  });

  return { results: combined.slice(0, 10) };
}
