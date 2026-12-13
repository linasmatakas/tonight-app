import { Coordinates, MapBounds } from '#shared/types';

const EARTH_RADIUS_METERS = 6_371_000;
const METERS_PER_DEGREE_LAT = 111_320;
const WALKING_METERS_PER_MIN = 80;
const MAX_WALK_ESTIMATE_MINUTES = 45;

/**
 * Unified city venue circumradius in meters (40 km radius = 80 km across) shared by
 * places search bias and server submit validation.
 */
export const CITY_VENUE_RADIUS_METERS = 40_000;

/**
 * Slightly inset client hex circumradius (39.5 km) so flat-Mercator hex vertices
 * stay strictly inside the 40 km spherical haversine limit even at high latitudes.
 */
export const CITY_HEX_RADIUS_METERS = 39_500;

/**
 * Builds a pointy-top regular hexagon ring (`[lat, lng][]`) centered on `center`
 * with visually uniform radius on Web Mercator maps.
 */
export function buildCityHexRing(center: Coordinates, radiusMeters = CITY_HEX_RADIUS_METERS): [number, number][] {
  const cosLat = Math.max(0.15, Math.cos((center.lat * Math.PI) / 180));
  const ring: [number, number][] = [];
  for (let i = 0; i < 6; i += 1) {
    // Pointy-top vertices: 90°, 30°, -30°, -90°, -150°, 150°
    const angleRad = ((90 - i * 60) * Math.PI) / 180;
    const dNorthMeters = Math.sin(angleRad) * radiusMeters;
    const dEastMeters = Math.cos(angleRad) * radiusMeters;
    ring.push([
      center.lat + dNorthMeters / METERS_PER_DEGREE_LAT,
      center.lng + dEastMeters / (METERS_PER_DEGREE_LAT * cosLat),
    ]);
  }
  return ring;
}

/**
 * Type guard verifying that an object carries finite numeric WGS84 coordinates.
 */
export function hasValidCoordinates<T extends { lat?: number; lng?: number }>(
  item: T,
): item is T & { lat: number; lng: number } {
  return (
    typeof item.lat === 'number' &&
    Number.isFinite(item.lat) &&
    typeof item.lng === 'number' &&
    Number.isFinite(item.lng)
  );
}

/**
 * Serializes map bounds into a compact `south,west,north,east` query string value.
 */
export function formatMapBoundsParam(bounds: MapBounds): string {
  return [bounds.south.toFixed(4), bounds.west.toFixed(4), bounds.north.toFixed(4), bounds.east.toFixed(4)].join(',');
}

/**
 * Parses a `south,west,north,east` query string value back into validated `MapBounds`.
 */
export function parseMapBoundsParam(raw: string | undefined): MapBounds | undefined {
  if (!raw) {
    return undefined;
  }
  const parts = raw.split(',').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return undefined;
  }
  const [south, west, north, east] = parts;
  if (south < -90 || north > 90 || south >= north || west < -180 || east > 180 || west === east) {
    return undefined;
  }
  return { south, west, north, east };
}

/**
 * Computes great-circle distance in meters between two WGS84 coordinates.
 */
export function haversineDistanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Formats a distance between two map stops with an approximate walking time when walkable.
 */
export function formatRouteLegDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) {
    return '0 m';
  }
  const distanceLabel = meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
  const walkMinutes = Math.max(1, Math.round(meters / WALKING_METERS_PER_MIN));
  if (walkMinutes <= MAX_WALK_ESTIMATE_MINUTES) {
    return `${distanceLabel} (~${walkMinutes} min walk)`;
  }
  return distanceLabel;
}

export enum ExternalMapProvider {
  GOOGLE = 'google',
  APPLE = 'apple',
  WAZE = 'waze',
}

export interface ExternalMapProviderLinks {
  provider: ExternalMapProvider;
  name: string;
  openUrl: string;
}

export interface BuildExternalMapLinksInput {
  lat: number;
  lng: number;
  label: string;
  query: string;
  hasPreciseCoords: boolean;
}

/**
 * Builds direct view URLs for supported external map apps.
 */
export function buildExternalMapLinks({
  lat,
  lng,
  label,
  query,
  hasPreciseCoords,
}: BuildExternalMapLinksInput): ExternalMapProviderLinks[] {
  const encodedQuery = encodeURIComponent(query);
  const encodedLabel = encodeURIComponent(label);
  const coords = `${lat},${lng}`;

  return [
    {
      provider: ExternalMapProvider.GOOGLE,
      name: 'Google Maps',
      openUrl: `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`,
    },
    {
      provider: ExternalMapProvider.APPLE,
      name: 'Apple Maps',
      openUrl: hasPreciseCoords
        ? `https://maps.apple.com/?ll=${coords}&q=${encodedLabel}`
        : `https://maps.apple.com/?q=${encodedQuery}`,
    },
    {
      provider: ExternalMapProvider.WAZE,
      name: 'Waze',
      openUrl: hasPreciseCoords ? `https://waze.com/ul?ll=${coords}&z=16` : `https://waze.com/ul?q=${encodedQuery}`,
    },
  ];
}

/**
 * Builds an RFC 5870 `geo:` URI for Android's native location app chooser (Maps, Uber, Bolt, etc.).
 */
export function buildGeoUri({ lat, lng, label, query, hasPreciseCoords }: BuildExternalMapLinksInput): string {
  if (hasPreciseCoords) {
    return `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(label)})`;
  }
  return `geo:0,0?q=${encodeURIComponent(query)}`;
}

const STANDARD_STATE_COUNTRIES = new Set([
  'united states',
  'united states of america',
  'usa',
  'us',
  'canada',
  'australia',
]);

/**
 * Formats a city's human-readable label consistently across server geocoding
 * and client account hydration (including state/province for US, Canada, and Australia).
 */
export function formatCityDisplayName(city: string, region?: string, country?: string): string {
  const c = (city || '').trim();
  const s = (region || '').trim();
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
