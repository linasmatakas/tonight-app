import type { CityOption, Coordinates } from '#shared/types';
import { placesApi } from './placesApi';

function pickClosestCityOption(candidates: readonly CityOption[], targetCoords?: Coordinates): CityOption | undefined {
  if (candidates.length === 0) {
    return undefined;
  }
  if (!targetCoords) {
    return candidates[0];
  }
  let best = candidates[0];
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const candidate of candidates) {
    const dLat = candidate.lat - targetCoords.lat;
    const dLng = candidate.lng - targetCoords.lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = candidate;
    }
  }
  return best;
}

/**
 * Compares two city locations by `(city, region, country)` so same-name cities in
 * different regions (e.g. Springfield, IL vs Springfield, MO) are treated as distinct.
 */
export function isSameCityLocation(
  a: { city: string; region?: string; country?: string },
  b: { city: string; region?: string; country?: string },
): boolean {
  return (
    a.city.trim().toLowerCase() === b.city.trim().toLowerCase() &&
    (a.region ?? '').trim().toLowerCase() === (b.region ?? '').trim().toLowerCase() &&
    (a.country ?? '').trim().toLowerCase() === (b.country ?? '').trim().toLowerCase()
  );
}

/**
 * Resolves a venue's city name or coordinates into a verified `CityOption`
 * (with signed `cityToken`, region/country metadata, and canonical city-center coordinates).
 */
export async function resolveCanonicalVenueCity(
  venueCity: string,
  venueCoords?: Coordinates,
): Promise<CityOption | undefined> {
  let cityName = venueCity.trim();

  if (!cityName && venueCoords) {
    const revRes = await placesApi.reverseGeocode(venueCoords.lat, venueCoords.lng);
    if (revRes.ok && revRes.data.city) {
      cityName = revRes.data.city.trim();
    }
  }

  if (!cityName) {
    return undefined;
  }

  const autoRes = await placesApi.autocompleteCities(cityName);
  if (!autoRes.ok || autoRes.data.length === 0) {
    return undefined;
  }

  const normalized = cityName.toLowerCase();
  const exactMatches = autoRes.data.filter((item) => item.city.toLowerCase() === normalized);
  return pickClosestCityOption(exactMatches.length > 0 ? exactMatches : autoRes.data, venueCoords);
}
