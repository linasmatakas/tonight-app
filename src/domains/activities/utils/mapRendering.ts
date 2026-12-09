import L from 'leaflet';
import {
  CategoryIconName,
  CityCategory,
  HexDensityTier,
  MapBounds,
  MapCategoryGroup,
  MapHexCategorySlice,
  MapHexSliceCategory,
  MapPinItem,
  ScopeFilter,
  WalkingRouteLeg,
} from '#shared/types';
import {
  getCategoryMeta,
  getMapCategoryGroup,
  getMapCategoryGroupMeta,
  isMapCategoryGroup,
} from '#shared/data/categories';
import { formatRouteLegDistance, haversineDistanceMeters } from '#shared/utils/geo';

export enum MapPaneName {
  CRAWL_ROUTE = 'crawlRoutePane',
  CRAWL_STOPS = 'crawlStopsPane',
}

export const WORLDWIDE_INITIAL_VIEW = { lat: 22, lng: 10, zoom: 1.8 } as const;
export const FOCUS_HEX_HOLD_MS = 1200;
export const FOCUS_HEX_FADE_MS = 950;
export const WORLD_WRAP_MAX_ZOOM = 5;
export const WALK_HALO_RADIUS_METERS = 1200;

/**
 * Computes the minimum zoom level where a single 360° Web Mercator world copy
 * fills the container width, preventing duplicate countries/hexes on wide screens.
 */
export function computeSingleWorldMinZoom(containerWidthPx: number): number {
  if (!Number.isFinite(containerWidthPx) || containerWidthPx <= 0) {
    return 1.5;
  }
  const exact = Math.log2(containerWidthPx / 256);
  return Math.max(1.5, Math.ceil(exact * 10) / 10);
}

export interface ViewportSnapshot {
  bounds: MapBounds;
  zoom: number;
}

export interface PinSpotGroup {
  spotKey: string;
  lat: number;
  lng: number;
  pins: MapPinItem[];
}

export function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function getViewportDebounceMs(zoom: number): number {
  if (zoom >= 13) {
    // Street level: snappy updates while exploring neighborhoods & pins
    return 90;
  }
  if (zoom >= 9) {
    // City / regional level
    return 260;
  }
  // Continental / worldwide level: calmer updates while sweeping across the globe
  return 450;
}

export function clampCoord(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeLng(lng: number): number {
  if (!Number.isFinite(lng)) {
    return 0;
  }
  const wrapped = ((((lng + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 && lng > 0 ? 180 : wrapped;
}

export function readMapViewport(map: L.Map): ViewportSnapshot {
  const b = map.getBounds();
  const lngSpan = b.getEast() - b.getWest();
  const spansWholeWorld = lngSpan >= 359;

  return {
    bounds: {
      north: clampCoord(b.getNorth(), -85, 85),
      south: clampCoord(b.getSouth(), -85, 85),
      east: spansWholeWorld ? 180 : normalizeLng(b.getEast()),
      west: spansWholeWorld ? -180 : normalizeLng(b.getWest()),
    },
    zoom: map.getZoom(),
  };
}

export function getHexDensityTier(density: number): HexDensityTier {
  if (density >= 0.7) {
    return HexDensityTier.HOT;
  }
  if (density >= 0.35) {
    return HexDensityTier.MID;
  }
  return HexDensityTier.LOW;
}

/**
 * Keeps a hex cell's count badge visible on screen when the hex is partially
 * cut off by the viewport edge, clamped within both the viewport and the hex's
 * own visible polygon footprint. Returns `undefined` if the polygon is fully
 * off-screen (e.g. a mirrored world copy outside the current view).
 */
export function resolveVisibleHexBadgePosition(
  map: L.Map,
  center: [number, number],
  polygon: [number, number][],
): [number, number] | undefined {
  const size = map.getSize();
  if (size.x <= 80 || size.y <= 60) {
    return center;
  }

  const padX = 34;
  const padY = 22;
  const minX = padX;
  const maxX = size.x - padX;
  const minY = padY;
  const maxY = size.y - padY;

  let hexMinX = Number.POSITIVE_INFINITY;
  let hexMaxX = Number.NEGATIVE_INFINITY;
  let hexMinY = Number.POSITIVE_INFINITY;
  let hexMaxY = Number.NEGATIVE_INFINITY;

  for (const [lat, lng] of polygon) {
    const pt = map.latLngToContainerPoint([lat, lng]);
    if (pt.x < hexMinX) {
      hexMinX = pt.x;
    }
    if (pt.x > hexMaxX) {
      hexMaxX = pt.x;
    }
    if (pt.y < hexMinY) {
      hexMinY = pt.y;
    }
    if (pt.y > hexMaxY) {
      hexMaxY = pt.y;
    }
  }

  // Skip badges for off-screen world copies so they don't pile up on the edge
  if (hexMaxX < 0 || hexMinX > size.x || hexMaxY < 0 || hexMinY > size.y) {
    return undefined;
  }

  const centerPt = map.latLngToContainerPoint(center);
  if (centerPt.x >= minX && centerPt.x <= maxX && centerPt.y >= minY && centerPt.y <= maxY) {
    return center;
  }

  const visMinX = Math.max(minX, hexMinX);
  const visMaxX = Math.min(maxX, hexMaxX);
  const visMinY = Math.max(minY, hexMinY);
  const visMaxY = Math.min(maxY, hexMaxY);

  const clampedX = visMinX <= visMaxX ? clampCoord(centerPt.x, visMinX, visMaxX) : clampCoord(centerPt.x, minX, maxX);
  const clampedY = visMinY <= visMaxY ? clampCoord(centerPt.y, visMinY, visMaxY) : clampCoord(centerPt.y, minY, maxY);

  const resolved = map.containerPointToLatLng(L.point(clampedX, clampedY));
  return [resolved.lat, resolved.lng];
}

const CATEGORY_MARKER_SVG_INNER: Partial<Record<CategoryIconName, string>> = {
  [CategoryIconName.UTENSILS]:
    '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  [CategoryIconName.WINE]:
    '<path d="M8 22h8"/><path d="M7 10h10"/><path d="M12 15v7"/><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"/>',
  [CategoryIconName.DISC]:
    '<circle cx="12" cy="12" r="10"/><path d="M6 12c0-1.7.7-3.2 1.8-4.2"/><circle cx="12" cy="12" r="2"/><path d="M18 12c0 1.7-.7 3.2-1.8 4.2"/>',
  [CategoryIconName.MUSIC]: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  [CategoryIconName.FILM]:
    '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
  [CategoryIconName.FOOTPRINTS]:
    '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/>',
  [CategoryIconName.GAMEPAD]:
    '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
  [CategoryIconName.PALETTE]:
    '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
  [CategoryIconName.USERS]:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  [CategoryIconName.COMPASS]:
    '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  [CategoryIconName.DUMBBELL]:
    '<path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>',
  [CategoryIconName.LAUGH]:
    '<circle cx="12" cy="12" r="10"/><path d="M18 13a6 6 0 0 1-6 5 6 6 0 0 1-6-5h12Z"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
  [CategoryIconName.SHOPPING_BAG]:
    '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  [CategoryIconName.MIC]:
    '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  [CategoryIconName.GRADUATION_CAP]:
    '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  [CategoryIconName.SPARKLES]:
    '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
};

// Same-family shade contrast used only when 2–4 explicitly filtered categories share a macro group color
const DIRECT_FILTER_SLICE_COLOR: Partial<Record<CityCategory, string>> = {
  [CityCategory.EAT]: 'var(--color-rose-400)',
  [CityCategory.DRINK]: 'var(--color-pink-400)',
  [CityCategory.DANCE]: 'var(--color-fuchsia-400)',
  [CityCategory.HANG]: 'var(--color-violet-400)',
  [CityCategory.LISTEN]: 'var(--color-amber-400)',
  [CityCategory.WATCH]: 'var(--color-orange-400)',
  [CityCategory.LAUGH]: 'var(--color-yellow-300)',
  [CityCategory.SING]: 'var(--color-amber-200)',
  [CityCategory.PLAY]: 'var(--color-sky-400)',
  [CityCategory.SHOP]: 'var(--color-cyan-300)',
  [CityCategory.SEE]: 'var(--color-blue-400)',
  [CityCategory.LEARN]: 'var(--color-indigo-300)',
  [CityCategory.WALK]: 'var(--color-emerald-400)',
  [CityCategory.EXPLORE]: 'var(--color-teal-400)',
  [CityCategory.SWEAT]: 'var(--color-lime-400)',
  [CityCategory.OTHER]: 'var(--color-content-muted)',
};

export function getMapColorGroup(category: MapHexSliceCategory): MapCategoryGroup {
  return isMapCategoryGroup(category) ? category : getMapCategoryGroup(category);
}

export function formatCompactCount(value: number): string {
  if (value >= 10_000) {
    return `${Math.round(value / 1000)}k`;
  }
  if (value >= 1000) {
    const scaled = (value / 1000).toFixed(1).replace(/\.0$/, '');
    return `${scaled}k`;
  }
  return String(value);
}

export function resolveCssColorToken(tokenExpr: string, rootStyle?: CSSStyleDeclaration): string {
  if (typeof window === 'undefined') {
    return tokenExpr;
  }
  const match = tokenExpr.match(/var\((--[^)]+)\)/);
  if (!match) {
    return tokenExpr;
  }
  const style = rootStyle ?? getComputedStyle(document.documentElement);
  const computed = style.getPropertyValue(match[1]).trim();
  return computed || tokenExpr;
}

export function resolveCategoryColorValue(
  category: MapHexSliceCategory,
  rootStyle?: CSSStyleDeclaration,
  useDirectFilterShade = false,
): string {
  const tokenExpr =
    (useDirectFilterShade ? DIRECT_FILTER_SLICE_COLOR[category as CityCategory] : undefined) ??
    getMapCategoryGroupMeta(getMapColorGroup(category)).colorVar;
  return resolveCssColorToken(tokenExpr, rootStyle);
}

export function getMapHexSliceLabel(category: MapHexSliceCategory): string {
  if (isMapCategoryGroup(category)) {
    return getMapCategoryGroupMeta(category).name;
  }
  return getCategoryMeta(category).name;
}

/**
 * Converts normalized slice shares into integer percentages summing to 100
 * using largest-remainder rounding so hex tooltips never show 99% or 101%.
 */
export function formatHexSlicePercentages(slices: readonly MapHexCategorySlice[]): number[] {
  if (slices.length === 0) {
    return [];
  }
  const totalShare = slices.reduce((sum, slice) => sum + Math.max(0, slice.share), 0);
  if (totalShare <= 0) {
    return slices.map(() => 0);
  }
  const exact = slices.map((slice) => (Math.max(0, slice.share) / totalShare) * 100);
  const floored = exact.map((val) => Math.floor(val));
  const remainder = 100 - floored.reduce((sum, val) => sum + val, 0);

  const byFraction = exact
    .map((val, index) => ({ index, frac: val - floored[index] }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);

  for (let i = 0; i < remainder && i < byFraction.length; i++) {
    floored[byFraction[i].index] += 1;
  }

  return floored;
}

export function getHexPieFillOpacity(tier: HexDensityTier): number {
  if (tier === HexDensityTier.HOT) {
    return 0.36;
  }
  if (tier === HexDensityTier.MID) {
    return 0.27;
  }
  return 0.19;
}

/**
 * Splits a convex hexagon polygon into exact radial pie-chart wedge polygons
 * radiating clockwise from 12 o'clock according to `slices` shares.
 */
export function buildHexPieWedges(
  center: [number, number],
  vertices: readonly [number, number][],
  slices: readonly MapHexCategorySlice[],
): Array<{ category: MapHexSliceCategory; share: number; polygon: [number, number][]; iconPoint: [number, number] }> {
  if (vertices.length < 3 || slices.length < 2) {
    return [];
  }

  const [cLat, cLng] = center;
  const cosLat = Math.max(0.1, Math.cos((cLat * Math.PI) / 180));
  const TWO_PI = Math.PI * 2;

  const toLocal = ([lat, lng]: [number, number]): [number, number] => [(lng - cLng) * cosLat, lat - cLat];
  const fromLocal = ([x, y]: [number, number]): [number, number] => [cLat + y, cLng + x / cosLat];

  // Clockwise angle in [0, 2π) starting at 12 o'clock (north = +y)
  const angleFromNorth = ([x, y]: [number, number]): number => {
    const raw = Math.atan2(x, y);
    return raw < 0 ? raw + TWO_PI : raw;
  };

  const orderedVerts = vertices
    .map((v) => {
      const local = toLocal(v);
      return { local, coord: v, angle: angleFromNorth(local) };
    })
    .sort((a, b) => a.angle - b.angle);

  const intersectRayAtAngle = (theta: number): [number, number] => {
    const dx = Math.sin(theta);
    const dy = Math.cos(theta);
    const n = orderedVerts.length;

    for (let i = 0; i < n; i++) {
      const a = orderedVerts[i];
      const b = orderedVerts[(i + 1) % n];
      const aAngle = a.angle;
      const bAngle = i === n - 1 ? b.angle + TWO_PI : b.angle;
      const testTheta = theta < aAngle && i === n - 1 ? theta + TWO_PI : theta;

      if (testTheta >= aAngle - 1e-9 && testTheta <= bAngle + 1e-9) {
        const [ax, ay] = a.local;
        const [bx, by] = b.local;
        const sx = bx - ax;
        const sy = by - ay;
        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) > 1e-12) {
          const t = (ax * sy - ay * sx) / denom;
          if (t >= 0) {
            return fromLocal([dx * t, dy * t]);
          }
        }
        return a.coord;
      }
    }

    return orderedVerts[0].coord;
  };

  const wedges: Array<{
    category: MapHexSliceCategory;
    share: number;
    polygon: [number, number][];
    iconPoint: [number, number];
  }> = [];
  let cursor = 0;

  slices.forEach((slice, idx) => {
    const startAngle = cursor;
    const endAngle = idx === slices.length - 1 ? TWO_PI : Math.min(TWO_PI, cursor + slice.share * TWO_PI);
    cursor = endAngle;

    if (endAngle - startAngle <= 1e-4) {
      return;
    }

    const poly: [number, number][] = [center, intersectRayAtAngle(startAngle)];
    for (const vert of orderedVerts) {
      if (vert.angle > startAngle + 1e-6 && vert.angle < endAngle - 1e-6) {
        poly.push(vert.coord);
      }
    }
    poly.push(intersectRayAtAngle(endAngle));

    const midAngle = (startAngle + endAngle) / 2;
    const edgePt = intersectRayAtAngle(midAngle);
    const iconPoint: [number, number] = [cLat + (edgePt[0] - cLat) * 0.62, cLng + (edgePt[1] - cLng) * 0.62];

    wedges.push({ category: slice.category, share: slice.share, polygon: poly, iconPoint });
  });

  return wedges;
}

export const GOERS_MINI_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

export function getCategoryMarkerSvg(category: MapHexSliceCategory): string {
  const iconName = isMapCategoryGroup(category)
    ? getMapCategoryGroupMeta(category).iconName
    : getCategoryMeta(category).iconName;
  const inner = CATEGORY_MARKER_SVG_INNER[iconName] ?? CATEGORY_MARKER_SVG_INNER[CategoryIconName.SPARKLES] ?? '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

export function getPinSpotKey(lat: number, lng: number): string {
  // ~11m bucket so plans at the exact same venue/spot stack cleanly instead of hiding underneath
  return `${lat.toFixed(4)}:${lng.toFixed(4)}`;
}

export function groupCoLocatedPins(pins: readonly MapPinItem[]): PinSpotGroup[] {
  const groups = new Map<string, PinSpotGroup>();
  for (const pin of pins) {
    const spotKey = getPinSpotKey(pin.lat, pin.lng);
    const existing = groups.get(spotKey);
    if (existing) {
      existing.pins.push(pin);
    } else {
      groups.set(spotKey, {
        spotKey,
        lat: pin.lat,
        lng: pin.lng,
        pins: [pin],
      });
    }
  }
  return Array.from(groups.values());
}

export function getMapViewStorageKey(scope: ScopeFilter, city: string): string {
  return scope === ScopeFilter.WORLDWIDE ? 'worldwide' : `city:${city.trim().toLowerCase()}`;
}

export function formatRoutedLegLabel(distanceMeters: number, durationSeconds?: number): string {
  const distanceLabel =
    distanceMeters < 1000 ? `${Math.round(distanceMeters / 10) * 10} m` : `${(distanceMeters / 1000).toFixed(1)} km`;
  if (durationSeconds !== undefined && Number.isFinite(durationSeconds) && durationSeconds > 0) {
    const minutes = Math.max(1, Math.round(durationSeconds / 60));
    if (minutes <= 60) {
      return `${distanceLabel} (~${minutes} min walk)`;
    }
    return distanceLabel;
  }
  return formatRouteLegDistance(distanceMeters);
}

export function buildCrawlRouteLegsSummary(
  stops: ReadonlyArray<{ lat: number; lng: number; slot?: number }>,
  routedLegs?: readonly WalkingRouteLeg[],
): string | undefined {
  if (stops.length < 2) {
    return undefined;
  }
  const legs: string[] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i];
    const to = stops[i + 1];
    const fromSlot = from.slot ?? i + 1;
    const toSlot = to.slot ?? i + 2;
    const routedLeg = routedLegs?.[i];
    if (routedLeg && routedLeg.distanceMeters > 0) {
      legs.push(
        `${fromSlot} → ${toSlot}: ${formatRoutedLegLabel(routedLeg.distanceMeters, routedLeg.durationSeconds)}`,
      );
    } else {
      const meters = haversineDistanceMeters(from, to);
      legs.push(`${fromSlot} → ${toSlot}: ${formatRouteLegDistance(meters)}`);
    }
  }
  return legs.join(' · ');
}
