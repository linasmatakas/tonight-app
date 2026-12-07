import {
  Coordinates,
  RoutingSource,
  WalkIsochroneResponse,
  WalkingRouteLeg,
  WalkingRouteResponse,
} from '#shared/types';
import { tryAsync } from '#shared/utils/result';

const ORS_BASE_URL = 'https://api.heigit.org/openrouteservice/v2';
const ORS_TIMEOUT_MS = 6000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const routeCache = new Map<string, CacheEntry<WalkingRouteResponse>>();
const isochroneCache = new Map<string, CacheEntry<WalkIsochroneResponse>>();
let loggedMissingKeyWarning = false;

function resolveApiKey(explicitKey: string | undefined): string {
  const apiKey = (explicitKey ?? process.env.OPENROUTESERVICE_API_KEY ?? '').trim();
  if (!apiKey && explicitKey === undefined && !loggedMissingKeyWarning) {
    loggedMissingKeyWarning = true;
    console.warn('[OpenRouteService] OPENROUTESERVICE_API_KEY is not set; using straight-line & circle fallbacks.');
  }
  return apiKey;
}

interface OrsDirectionsGeoJson {
  features?: Array<{
    geometry?: {
      type?: string;
      coordinates?: [number, number][];
    };
    properties?: {
      segments?: Array<{
        distance?: number;
        duration?: number;
      }>;
      way_points?: number[];
    };
  }>;
}

interface OrsIsochroneGeoJson {
  features?: Array<{
    geometry?: {
      type?: string;
      coordinates?: [number, number][][];
    };
  }>;
}

export interface OpenRouteServiceOptions {
  apiKey?: string;
  fetchImpl?: typeof fetch;
  bypassCache?: boolean;
}

function getCached<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) {
    return undefined;
  }
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCached<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function roundCoord(value: number): string {
  return value.toFixed(4);
}

function buildRouteCacheKey(stops: readonly Coordinates[]): string {
  return stops.map((s) => `${roundCoord(s.lat)},${roundCoord(s.lng)}`).join('|');
}

function buildIsochroneCacheKey(lat: number, lng: number, minutes: number): string {
  return `${roundCoord(lat)},${roundCoord(lng)}:${minutes}`;
}

function pickSegmentMidpoint(
  path: readonly [number, number][],
  startIdx: number,
  endIdx: number,
  fallbackFrom: Coordinates,
  fallbackTo: Coordinates,
): [number, number] {
  const clampedStart = Math.max(0, Math.min(path.length - 1, startIdx));
  const clampedEnd = Math.max(clampedStart, Math.min(path.length - 1, endIdx));
  if (path.length === 0) {
    return [(fallbackFrom.lat + fallbackTo.lat) / 2, (fallbackFrom.lng + fallbackTo.lng) / 2];
  }
  const midIdx = Math.floor((clampedStart + clampedEnd) / 2);
  return path[midIdx];
}

/**
 * Clears in-memory OpenRouteService caches (primarily for unit tests).
 */
export function clearOpenRouteServiceCache(): void {
  routeCache.clear();
  isochroneCache.clear();
}

/**
 * Fetches a pedestrian street route connecting 2..5 stops via OpenRouteService.
 * Falls back cleanly to `{ source: RoutingSource.FALLBACK, path: [], legs: [] }`
 * when no API key is configured, stops are unroutable, or the upstream call fails.
 */
export async function fetchWalkingRoute(
  stops: readonly Coordinates[],
  options: OpenRouteServiceOptions = {},
): Promise<WalkingRouteResponse> {
  const fallback: WalkingRouteResponse = {
    source: RoutingSource.FALLBACK,
    path: [],
    legs: [],
  };

  if (stops.length < 2) {
    return fallback;
  }

  const apiKey = resolveApiKey(options.apiKey);
  if (!apiKey) {
    return fallback;
  }

  const cacheKey = buildRouteCacheKey(stops);
  if (!options.bypassCache) {
    const cached = getCached(routeCache, cacheKey);
    if (cached) {
      return cached;
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const result = await tryAsync(async () => {
    const response = await fetchImpl(`${ORS_BASE_URL}/directions/foot-walking/geojson`, {
      method: 'POST',
      headers: {
        Authorization: apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/geo+json, application/json',
      },
      body: JSON.stringify({
        coordinates: stops.map((s) => [s.lng, s.lat]),
      }),
      signal: AbortSignal.timeout(ORS_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorText = typeof response.text === 'function' ? await response.text().catch(() => '') : '';
      console.warn(`[OpenRouteService] directions failed (${response.status}): ${errorText.slice(0, 200)}`);
      return undefined;
    }

    const payload = (await response.json()) as OrsDirectionsGeoJson;
    const feature = payload.features?.[0];
    const rawCoords = feature?.geometry?.coordinates;
    if (!Array.isArray(rawCoords) || rawCoords.length < 2) {
      return undefined;
    }

    const path: [number, number][] = rawCoords.map(([lng, lat]) => [lat, lng]);
    const rawSegments = feature?.properties?.segments ?? [];
    const wayPoints = feature?.properties?.way_points ?? [];

    const legs: WalkingRouteLeg[] = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const seg = rawSegments[i];
      const startIdx = wayPoints[i] ?? 0;
      const endIdx = wayPoints[i + 1] ?? path.length - 1;
      legs.push({
        distanceMeters: typeof seg?.distance === 'number' && Number.isFinite(seg.distance) ? seg.distance : 0,
        durationSeconds: typeof seg?.duration === 'number' && Number.isFinite(seg.duration) ? seg.duration : 0,
        midpoint: pickSegmentMidpoint(path, startIdx, endIdx, stops[i], stops[i + 1]),
      });
    }

    return {
      source: RoutingSource.OPENROUTESERVICE,
      path,
      legs,
    } satisfies WalkingRouteResponse;
  });

  if (!result.ok) {
    console.warn(
      '[OpenRouteService] directions request error:',
      result.error instanceof Error ? result.error.message : String(result.error),
    );
    return fallback;
  }
  if (!result.data) {
    return fallback;
  }

  if (!options.bypassCache) {
    setCached(routeCache, cacheKey, result.data);
  }
  return result.data;
}

/**
 * Fetches a pedestrian walking-time isochrone polygon via OpenRouteService.
 * Falls back cleanly to `{ source: RoutingSource.FALLBACK, minutes }` when
 * no API key is configured or the upstream call fails.
 */
export async function fetchWalkIsochrone(
  lat: number,
  lng: number,
  minutes = 15,
  options: OpenRouteServiceOptions = {},
): Promise<WalkIsochroneResponse> {
  const clampedMinutes = Math.max(5, Math.min(30, Math.round(minutes)));
  const fallback: WalkIsochroneResponse = {
    source: RoutingSource.FALLBACK,
    minutes: clampedMinutes,
  };

  const apiKey = resolveApiKey(options.apiKey);
  if (!apiKey) {
    return fallback;
  }

  const cacheKey = buildIsochroneCacheKey(lat, lng, clampedMinutes);
  if (!options.bypassCache) {
    const cached = getCached(isochroneCache, cacheKey);
    if (cached) {
      return cached;
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const result = await tryAsync(async () => {
    const response = await fetchImpl(`${ORS_BASE_URL}/isochrones/foot-walking`, {
      method: 'POST',
      headers: {
        Authorization: apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/geo+json, application/json',
      },
      body: JSON.stringify({
        locations: [[lng, lat]],
        range: [clampedMinutes * 60],
        range_type: 'time',
        smoothing: 25,
      }),
      signal: AbortSignal.timeout(ORS_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorText = typeof response.text === 'function' ? await response.text().catch(() => '') : '';
      console.warn(`[OpenRouteService] isochrones failed (${response.status}): ${errorText.slice(0, 200)}`);
      return undefined;
    }

    const payload = (await response.json()) as OrsIsochroneGeoJson;
    const outerRing = payload.features?.[0]?.geometry?.coordinates?.[0];
    if (!Array.isArray(outerRing) || outerRing.length < 3) {
      return undefined;
    }

    const polygon: [number, number][] = outerRing.map(([ringLng, ringLat]) => [ringLat, ringLng]);
    return {
      source: RoutingSource.OPENROUTESERVICE,
      minutes: clampedMinutes,
      polygon,
    } satisfies WalkIsochroneResponse;
  });

  if (!result.ok) {
    console.warn(
      '[OpenRouteService] isochrones request error:',
      result.error instanceof Error ? result.error.message : String(result.error),
    );
    return fallback;
  }
  if (!result.data) {
    return fallback;
  }

  if (!options.bypassCache) {
    setCached(isochroneCache, cacheKey, result.data);
  }
  return result.data;
}
