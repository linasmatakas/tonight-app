import type { Coordinates } from '#shared/types';

export const CITY_HEX_RADIUS_METERS = 15_000;
const METERS_PER_DEGREE_LAT = 111_320;

function metersToLatDeg(meters: number): number {
  return meters / METERS_PER_DEGREE_LAT;
}

function metersToLngDeg(meters: number, lat: number): number {
  const cosLat = Math.max(0.15, Math.cos((lat * Math.PI) / 180));
  return meters / (METERS_PER_DEGREE_LAT * cosLat);
}

/**
 * Builds a pointy-top regular hexagon ring (`[lat, lng][]`) centered on `center`
 * with visually uniform radius on Web Mercator maps.
 */
export function buildCityHexRing(center: Coordinates, radiusMeters = CITY_HEX_RADIUS_METERS): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i < 6; i += 1) {
    // Pointy-top vertices: 90°, 30°, -30°, -90°, -150°, 150°
    const angleRad = ((90 - i * 60) * Math.PI) / 180;
    const dNorthMeters = Math.sin(angleRad) * radiusMeters;
    const dEastMeters = Math.cos(angleRad) * radiusMeters;
    ring.push([center.lat + metersToLatDeg(dNorthMeters), center.lng + metersToLngDeg(dEastMeters, center.lat)]);
  }
  return ring;
}

/**
 * Standard ray-casting point-in-polygon check for `[lat, lng]` rings.
 */
export function isPointInHex(point: Coordinates, hexRing: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = hexRing.length - 1; i < hexRing.length; j = i, i += 1) {
    const [yi, xi] = hexRing[i];
    const [yj, xj] = hexRing[j];
    const intersects = yi > point.lat !== yj > point.lat && point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Clamps a dragged or dropped pin back onto the city hex boundary if it falls outside.
 */
export function clampPointToCityHex(
  point: Coordinates,
  center: Coordinates,
  hexRing: readonly [number, number][],
): { coords: Coordinates; wasClamped: boolean } {
  if (isPointInHex(point, hexRing)) {
    return { coords: point, wasClamped: false };
  }

  let lo = 0;
  let hi = 1;
  for (let iter = 0; iter < 12; iter += 1) {
    const mid = (lo + hi) / 2;
    const candidate: Coordinates = {
      lat: center.lat + (point.lat - center.lat) * mid,
      lng: center.lng + (point.lng - center.lng) * mid,
    };
    if (isPointInHex(candidate, hexRing)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return {
    coords: {
      lat: center.lat + (point.lat - center.lat) * lo,
      lng: center.lng + (point.lng - center.lng) * lo,
    },
    wasClamped: true,
  };
}

/**
 * Returns padded Leaflet `maxBounds` around the city hex so panning stays focused on the city.
 */
export function buildCityPanBounds(
  center: Coordinates,
  radiusMeters = CITY_HEX_RADIUS_METERS,
): [[number, number], [number, number]] {
  const padRadius = radiusMeters * 1.4;
  const dLat = metersToLatDeg(padRadius);
  const dLng = metersToLngDeg(padRadius, center.lat);
  return [
    [Math.max(-85, center.lat - dLat), center.lng - dLng],
    [Math.min(85, center.lat + dLat), center.lng + dLng],
  ];
}
