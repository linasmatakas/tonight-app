import { Router } from 'express';
import { placesContracts } from '#shared/schemas/places';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { getStore } from '../db';
import { bindContractRoute } from '../middleware/contractMiddleware';
import { fetchWalkIsochrone, fetchWalkingRoute } from '../services/openRouteService';
import { autocompleteCities, reverseGeocode, searchPlaces } from '../services/placesService';
import { signCityToken } from '../utils/cityToken';
import type { RankedCityItem } from '../types';

const ACTIVE_CITIES_CACHE_TTL_MS = 60_000;
let activeCitiesCache: { date: string; expiresAt: number; cities: RankedCityItem[] } | undefined;

async function getCachedActiveCities(): Promise<RankedCityItem[]> {
  const today = getUserTonightDate();
  const now = Date.now();
  if (activeCitiesCache && activeCitiesCache.date === today && activeCitiesCache.expiresAt > now) {
    return activeCitiesCache.cities;
  }
  try {
    const cities = await getStore().activities.listActiveCities(today);
    activeCitiesCache = { date: today, expiresAt: now + ACTIVE_CITIES_CACHE_TTL_MS, cities };
    return cities;
  } catch {
    return activeCitiesCache?.cities ?? [];
  }
}

export const placesRouter = Router();

// Places Search: Google Places API (New) with resilient OpenStreetMap Photon fallback
bindContractRoute(placesRouter, placesContracts.searchPlaces, async (_req, res, { query: parsedQuery }) => {
  const lat =
    typeof parsedQuery.lat === 'number' ? parsedQuery.lat : parsedQuery.lat ? parseFloat(parsedQuery.lat) : undefined;
  const lng =
    typeof parsedQuery.lng === 'number' ? parsedQuery.lng : parsedQuery.lng ? parseFloat(parsedQuery.lng) : undefined;

  const payload = await searchPlaces({
    query: (parsedQuery.query || '').trim(),
    city: (parsedQuery.city || '').trim(),
    lat,
    lng,
  });

  res.json(payload);
});

// Reverse geocoding for dropped map pins & location detection
bindContractRoute(placesRouter, placesContracts.reverseGeocode, async (_req, res, { query: { lat, lng } }) => {
  const payload = await reverseGeocode(lat, lng);
  res.json(payload);
});

// Dedicated Cities & Locations Autocomplete endpoint - English only, live active cities + Open-Meteo/Photon
bindContractRoute(placesRouter, placesContracts.autocompleteCities, async (_req, res, { query: parsedQuery }) => {
  const activeCities = await getCachedActiveCities();
  const payload = await autocompleteCities(parsedQuery.q || '', activeCities);
  const results = payload.results.map((item) => ({
    ...item,
    cityToken: signCityToken({
      city: item.city,
      region: item.region,
      country: item.country,
      lat: item.lat,
      lng: item.lng,
    }),
  }));
  res.json({ results });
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
