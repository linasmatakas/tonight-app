import type { Coordinates, MapBounds } from '#shared/types';

export const MAX_HEX_ZOOM = 17;
const MIN_HEX_ZOOM = 1;
const MAX_MERCATOR_LAT = 85.05112878;
const SQRT3 = Math.sqrt(3);

function getHexRadiusBaseForZoom(gridZoom: number): number {
  if (gridZoom <= 3) {
    return 0.16;
  }
  if (gridZoom <= 6) {
    return 0.22;
  }
  if (gridZoom <= 9) {
    return 0.28;
  }
  return 0.34;
}

export interface HexCellGeometry {
  id: string;
  q: number;
  r: number;
  gridZoom: number;
  center: Coordinates;
  bounds: MapBounds;
  polygon: [number, number][];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function latLngToMercator(lat: number, lng: number): { x: number; y: number } {
  const clampedLat = clamp(lat, -MAX_MERCATOR_LAT, MAX_MERCATOR_LAT);
  const clampedLng = clamp(lng, -180, 180);
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = (clampedLng + 180) / 360;
  const y = 0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI);
  return { x, y };
}

function mercatorToLatLng(x: number, y: number, clampLongitude: boolean = true): Coordinates {
  const clampedX = clampLongitude ? clamp(x, 0, 1) : x;
  const clampedY = clamp(y, 0, 1);
  const lng = clampedX * 360 - 180;
  const n = Math.PI - 2 * Math.PI * clampedY;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return {
    lat: Number(clamp(lat, -MAX_MERCATOR_LAT, MAX_MERCATOR_LAT).toFixed(6)),
    lng: Number((clampLongitude ? clamp(lng, -180, 180) : lng).toFixed(6)),
  };
}

export function resolveHexGridZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) {
    return MIN_HEX_ZOOM;
  }
  return clamp(Math.floor(zoom), MIN_HEX_ZOOM, MAX_HEX_ZOOM);
}

export function getHexRadiusForZoom(gridZoom: number): number {
  return getHexRadiusBaseForZoom(gridZoom) / Math.pow(2, gridZoom);
}

function axialRound(qf: number, rf: number): { q: number; r: number } {
  const sf = -qf - rf;
  let rq = Math.round(qf);
  let rr = Math.round(rf);
  const rs = Math.round(sf);

  const qDiff = Math.abs(rq - qf);
  const rDiff = Math.abs(rr - rf);
  const sDiff = Math.abs(rs - sf);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }

  return { q: rq, r: rr };
}

/**
 * Maps a geographic point and map zoom level into a deterministic world-space
 * pointy-top axial hex cell key (`z:q:r`).
 */
export function pointToHexCell(
  lat: number,
  lng: number,
  zoom: number,
): { id: string; q: number; r: number; gridZoom: number } {
  const gridZoom = resolveHexGridZoom(zoom);
  const radius = getHexRadiusForZoom(gridZoom);
  const { x, y } = latLngToMercator(lat, lng);

  const qf = ((SQRT3 / 3) * x - (1 / 3) * y) / radius;
  const rf = ((2 / 3) * y) / radius;
  const { q, r } = axialRound(qf, rf);

  return {
    id: `${gridZoom}:${q}:${r}`,
    q,
    r,
    gridZoom,
  };
}

function buildHexPolygonFromMercatorCenter(
  cx: number,
  cy: number,
  radius: number,
): { center: Coordinates; bounds: MapBounds; polygon: [number, number][] } {
  const polygon: [number, number][] = [];
  let north = -90;
  let south = 90;
  let east = -180;
  let west = 180;

  for (let i = 0; i < 6; i++) {
    const angleRad = ((60 * i - 30) * Math.PI) / 180;
    const vx = cx + radius * Math.cos(angleRad);
    const vy = cy + radius * Math.sin(angleRad);
    // Leave vertex longitude unclamped so hexes straddling ±180° keep exact 6-sided geometry
    const coord = mercatorToLatLng(vx, vy, false);
    polygon.push([coord.lat, coord.lng]);
    if (coord.lat > north) {
      north = coord.lat;
    }
    if (coord.lat < south) {
      south = coord.lat;
    }
    const clampedLng = clamp(coord.lng, -180, 180);
    if (clampedLng > east) {
      east = clampedLng;
    }
    if (clampedLng < west) {
      west = clampedLng;
    }
  }

  return {
    center: mercatorToLatLng(cx, cy),
    bounds: { north, south, east, west },
    polygon,
  };
}

/**
 * Computes the exact 6-vertex lat/lng polygon, center, and bounding box for a
 * pointy-top axial hex cell in Web Mercator space.
 */
export function buildHexCellGeometry(q: number, r: number, gridZoom: number): HexCellGeometry {
  const radius = getHexRadiusForZoom(gridZoom);
  const cx = radius * (SQRT3 * q + (SQRT3 / 2) * r);
  const cy = radius * ((3 / 2) * r);
  const { center, bounds, polygon } = buildHexPolygonFromMercatorCenter(cx, cy, radius);

  return {
    id: `${gridZoom}:${q}:${r}`,
    q,
    r,
    gridZoom,
    center,
    bounds,
    polygon,
  };
}

/**
 * Builds a same-scale pointy-top hex polygon centered directly on an isolated
 * cluster's heat center (`lat`, `lng`) so non-touching hexes sit squarely over
 * their items rather than floating off-center on a rigid grid.
 */
export function buildHexGeometryAtCenter(
  lat: number,
  lng: number,
  q: number,
  r: number,
  gridZoom: number,
): HexCellGeometry {
  const radius = getHexRadiusForZoom(gridZoom);
  const { x: cx, y: cy } = latLngToMercator(lat, lng);
  const { center, bounds, polygon } = buildHexPolygonFromMercatorCenter(cx, cy, radius);

  return {
    id: `${gridZoom}:${q}:${r}`,
    q,
    r,
    gridZoom,
    center,
    bounds,
    polygon,
  };
}
