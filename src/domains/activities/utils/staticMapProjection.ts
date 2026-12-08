import { haversineDistanceMeters } from '#shared/utils/geo';

const TILE_SIZE = 256;
const MIN_ZOOM = 0;
const MAX_ZOOM = 15;
const DEFAULT_CITY_ZOOM = 12;
const SINGLE_STOP_ZOOM = 14;
const MAX_LAT = 85.0511;

export interface StaticMapStopInput {
  slot: number;
  lat: number;
  lng: number;
  title: string;
}

export interface StaticMapTile {
  key: string;
  url: string;
  left: number;
  top: number;
}

export interface ProjectedMapStop {
  slot: number;
  x: number;
  y: number;
  title: string;
}

export interface StaticMapViewport {
  zoom: number;
  tiles: StaticMapTile[];
  projectedStops: ProjectedMapStop[];
  projectedRoutePoints: Array<{ x: number; y: number }>;
  totalDistanceMeters: number;
}

function clampLat(lat: number): number {
  return Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
}

function latLngToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const clamped = clampLat(lat);
  const sinLat = Math.sin((clamped * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function chooseFitZoom(stops: readonly StaticMapStopInput[], sizePx: number): number {
  if (stops.length === 0) {
    return DEFAULT_CITY_ZOOM;
  }
  if (stops.length === 1) {
    return SINGLE_STOP_ZOOM;
  }

  // Keep stops comfortably inside the inner circle of the hex (not clipped by corners)
  const usableSpan = sizePx * 0.54;
  for (let z = MAX_ZOOM; z >= MIN_ZOOM; z -= 1) {
    const pts = stops.map((s) => latLngToWorldPx(s.lat, s.lng, z));
    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y));
    const maxY = Math.max(...pts.map((p) => p.y));
    if (maxX - minX <= usableSpan && maxY - minY <= usableSpan) {
      return z;
    }
  }
  return MIN_ZOOM;
}

/**
 * Sums great-circle distances (in meters) across consecutive ordered stops.
 */
export function computeStopsDistanceMeters(stops: readonly Pick<StaticMapStopInput, 'lat' | 'lng'>[]): number {
  let total = 0;
  for (let i = 1; i < stops.length; i += 1) {
    total += haversineDistanceMeters(stops[i - 1], stops[i]);
  }
  return total;
}

function spreadOverlappingStops(stops: ProjectedMapStop[], sizePx: number): ProjectedMapStop[] {
  const spreadRadius = sizePx >= 200 ? 11 : 5;
  const result = stops.map((s) => ({ ...s }));
  const visited = new Set<number>();

  for (let i = 0; i < result.length; i += 1) {
    if (visited.has(i)) {
      continue;
    }
    const cluster = [i];
    for (let j = i + 1; j < result.length; j += 1) {
      if (visited.has(j)) {
        continue;
      }
      if (Math.hypot(result[j].x - result[i].x, result[j].y - result[i].y) < 4) {
        cluster.push(j);
        visited.add(j);
      }
    }
    if (cluster.length > 1) {
      cluster.forEach((idx, pos) => {
        const angle = (pos / cluster.length) * Math.PI * 2 - Math.PI / 2;
        result[idx].x += Math.cos(angle) * spreadRadius;
        result[idx].y += Math.sin(angle) * spreadRadius;
      });
    }
  }
  return result;
}

/**
 * Computes Web Mercator OpenStreetMap tile positions and projected stop coordinates
 * for a lightweight, Leaflet-free static minimap.
 */
export function computeStaticMapViewport(
  stops: readonly StaticMapStopInput[],
  fallbackCenter: { lat: number; lng: number },
  sizePx: number,
  routePath?: readonly [number, number][],
): StaticMapViewport {
  const zoom = chooseFitZoom(stops, sizePx);
  const worldTileCount = 2 ** zoom;

  let centerWorld: { x: number; y: number };
  if (stops.length === 0) {
    centerWorld = latLngToWorldPx(fallbackCenter.lat, fallbackCenter.lng, zoom);
  } else {
    const pts = stops.map((s) => latLngToWorldPx(s.lat, s.lng, zoom));
    centerWorld = {
      x: (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2,
      y: (Math.min(...pts.map((p) => p.y)) + Math.max(...pts.map((p) => p.y))) / 2,
    };
  }

  const originX = centerWorld.x - sizePx / 2;
  const originY = centerWorld.y - sizePx / 2;

  const minTileX = Math.floor(originX / TILE_SIZE);
  const maxTileX = Math.floor((originX + sizePx) / TILE_SIZE);
  const minTileY = Math.max(0, Math.floor(originY / TILE_SIZE));
  const maxTileY = Math.min(worldTileCount - 1, Math.floor((originY + sizePx) / TILE_SIZE));

  const tiles: StaticMapTile[] = [];
  for (let ty = minTileY; ty <= maxTileY; ty += 1) {
    for (let tx = minTileX; tx <= maxTileX; tx += 1) {
      const wrappedX = ((tx % worldTileCount) + worldTileCount) % worldTileCount;
      tiles.push({
        key: `${zoom}-${tx}-${ty}`,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
        left: tx * TILE_SIZE - originX,
        top: ty * TILE_SIZE - originY,
      });
    }
  }

  const projectedStops = spreadOverlappingStops(
    stops.map((stop) => {
      const pt = latLngToWorldPx(stop.lat, stop.lng, zoom);
      return {
        slot: stop.slot,
        x: pt.x - originX,
        y: pt.y - originY,
        title: stop.title,
      };
    }),
    sizePx,
  );

  const projectedRoutePoints =
    routePath && routePath.length >= 2
      ? routePath.map(([lat, lng]) => {
          const pt = latLngToWorldPx(lat, lng, zoom);
          return { x: pt.x - originX, y: pt.y - originY };
        })
      : [];

  return {
    zoom,
    tiles,
    projectedStops,
    projectedRoutePoints,
    totalDistanceMeters: computeStopsDistanceMeters(stops),
  };
}
