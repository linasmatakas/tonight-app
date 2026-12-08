import { CITY_COORDINATES } from '#shared/data/venues';
import {
  ActivityCategory,
  ActivityMapMode,
  ALL_FILTER,
  AvatarColor,
  FeedTimeWindow,
  GetActivitiesMapResponse,
  HEX_OTHER_CATEGORY,
  MAX_MAP_PINS,
  MapBounds,
  MapHexCategorySlice,
  MapHexCell,
  MapPinItem,
  PlanScope,
  ScopeFilter,
  User,
} from '#shared/types';
import { hasValidCoordinates } from '#shared/utils/geo';
import { stringToDate } from '#shared/utils/date';
import { getUserTonightDate, isActivityExpired } from '#shared/utils/tonightCycle';
import { StoredActivity } from '../types';
import { matchesCommonActivityFilters } from '../utils/activityFilters';
import {
  buildHexCellGeometry,
  buildHexGeometryAtCenter,
  getHexRadiusForZoom,
  latLngToMercator,
  MAX_HEX_ZOOM,
  pointToHexCell,
  resolveHexGridZoom,
} from '../utils/hexGrid';

export interface SpatialMapQueryInput {
  bounds: MapBounds;
  zoom: number;
  scope: ScopeFilter;
  city?: string;
  category?: string;
  timeWindow?: FeedTimeWindow;
  q?: string;
  includePast?: boolean;
  userDate?: string;
  currentUserId?: number;
}

export interface SpatialActivitySource {
  activities: readonly StoredActivity[];
  plusOnes: Readonly<Record<string, readonly number[]>>;
  users?: readonly User[];
}

interface PositionedActivity {
  activity: StoredActivity;
  lat: number;
  lng: number;
  isExpired: boolean;
}

export function isWithinBounds(lat: number, lng: number, bounds: MapBounds): boolean {
  if (lat < bounds.south || lat > bounds.north) {
    return false;
  }
  if (bounds.west <= bounds.east) {
    return lng >= bounds.west && lng <= bounds.east;
  }
  // Viewport spans the antimeridian (±180°)
  return lng >= bounds.west || lng <= bounds.east;
}

/**
 * Builds a lowercase city-name -> approximate coordinates map from known curated cities
 * plus the average coordinates of pinned activities in each city.
 */
export function buildCityCoordsLookup(
  activities: readonly StoredActivity[],
): ReadonlyMap<string, { lat: number; lng: number }> {
  const lookup = new Map<string, { lat: number; lng: number }>();

  for (const [cityName, coords] of Object.entries(CITY_COORDINATES)) {
    lookup.set(cityName.trim().toLowerCase(), { lat: coords.lat, lng: coords.lng });
  }

  const sums = new Map<string, { sumLat: number; sumLng: number; count: number }>();
  for (const act of activities) {
    const cityKey = (act.city || '').trim().toLowerCase();
    if (!cityKey || !hasValidCoordinates(act)) {
      continue;
    }
    const existing = sums.get(cityKey);
    if (existing) {
      existing.sumLat += act.lat;
      existing.sumLng += act.lng;
      existing.count += 1;
    } else {
      sums.set(cityKey, { sumLat: act.lat, sumLng: act.lng, count: 1 });
    }
  }

  for (const [cityKey, acc] of sums.entries()) {
    if (!lookup.has(cityKey)) {
      lookup.set(cityKey, { lat: acc.sumLat / acc.count, lng: acc.sumLng / acc.count });
    }
  }

  return lookup;
}

/**
 * Checks whether an unpinned activity's city falls inside the active map viewport bounds.
 * Falls back to true when the city has no known coordinates in CITY scope.
 */
export function isUnpinnedActivityInBounds(
  activity: StoredActivity,
  bounds: MapBounds,
  cityCoordsLookup: ReadonlyMap<string, { lat: number; lng: number }>,
  scope: ScopeFilter,
): boolean {
  const cityKey = (activity.city || '').trim().toLowerCase();
  if (!cityKey) {
    return scope === ScopeFilter.CITY;
  }
  const cityCoords = cityCoordsLookup.get(cityKey);
  if (!cityCoords) {
    return scope === ScopeFilter.CITY;
  }
  return isWithinBounds(cityCoords.lat, cityCoords.lng, bounds);
}

/**
 * Spatial query boundary for the Tonight Map.
 *
 * Isolates bounding-box filtering, hex-grid aggregation, and pin-cap enforcement
 * behind a single service interface so the backing store can later migrate from
 * in-memory JSON to SQLite/PostGIS without touching API contracts or UI code.
 */
export function queryActivitiesMap(
  source: SpatialActivitySource,
  input: SpatialMapQueryInput,
  maxPins: number = MAX_MAP_PINS,
): GetActivitiesMapResponse {
  const userTonightDate = input.userDate || getUserTonightDate();
  const referenceDate = stringToDate(userTonightDate, true);
  const category = input.category || ALL_FILTER;
  const normalizedQuery = (input.q || '').trim().toLowerCase();
  const targetCity = (input.city || '').trim().toLowerCase();

  const cityCoordsLookup = buildCityCoordsLookup(source.activities);
  let totalCount = 0;
  let atHomeCount = 0;
  let unpinnedCount = 0;
  const inBounds: PositionedActivity[] = [];

  for (const activity of source.activities) {
    const expired = isActivityExpired(stringToDate(activity.date, true), referenceDate);
    if (!input.includePast && expired) {
      continue;
    }

    if (!matchesCommonActivityFilters(activity, { category, normalizedQuery, timeWindow: input.timeWindow })) {
      continue;
    }

    if (activity.scope === PlanScope.HOME) {
      if (input.scope === ScopeFilter.HOME) {
        atHomeCount += 1;
        totalCount += 1;
      }
      continue;
    }

    if (input.scope === ScopeFilter.HOME) {
      continue;
    }

    if (activity.scope !== PlanScope.CITY) {
      continue;
    }

    if (input.scope === ScopeFilter.CITY && targetCity) {
      if ((activity.city || '').trim().toLowerCase() !== targetCity) {
        continue;
      }
    }

    if (!hasValidCoordinates(activity)) {
      if (isUnpinnedActivityInBounds(activity, input.bounds, cityCoordsLookup, input.scope)) {
        unpinnedCount += 1;
        totalCount += 1;
      }
      continue;
    }

    if (!isWithinBounds(activity.lat, activity.lng, input.bounds)) {
      continue;
    }

    totalCount += 1;
    inBounds.push({
      activity,
      lat: activity.lat,
      lng: activity.lng,
      isExpired: expired,
    });
  }

  const totalInBounds = inBounds.length;
  const gridZoom = resolveHexGridZoom(input.zoom);
  const atMaxZoom = gridZoom >= MAX_HEX_ZOOM;

  // Under/at the pin threshold, or at max zoom where hexes cannot subdivide further:
  // return lightweight pins (stacked by co-located spot on the client) capped for safety.
  if (totalInBounds <= maxPins || atMaxZoom) {
    const MAX_PINS_AT_MAX_ZOOM = 200;
    const pinCandidates =
      totalInBounds > MAX_PINS_AT_MAX_ZOOM
        ? [...inBounds]
            .sort((a, b) => b.activity.plusOnesCount - a.activity.plusOnesCount || a.activity.id - b.activity.id)
            .slice(0, MAX_PINS_AT_MAX_ZOOM)
        : inBounds;

    const usersById = new Map<number, User>();
    if (source.users) {
      for (const user of source.users) {
        usersById.set(user.id, user);
      }
    }

    const pins: MapPinItem[] = pinCandidates.map(({ activity, lat, lng, isExpired }) => {
      const userPlusOnes = source.plusOnes[String(activity.id)] || [];
      const hasPlusOned = input.currentUserId !== undefined ? userPlusOnes.includes(input.currentUserId) : false;
      const isAuthor = input.currentUserId !== undefined ? activity.userId === input.currentUserId : false;

      const authorUser = activity.userId !== undefined ? usersById.get(activity.userId) : undefined;
      const wasAliasUsed = activity.usedAlias !== false;
      let authorDisplay = activity.anonymousAuthor?.alias || 'Anonymous Owl';
      if (!wasAliasUsed && authorUser) {
        authorDisplay = authorUser.displayName || authorUser.email.split('@')[0];
      }

      return {
        id: activity.id,
        title: activity.title,
        category: activity.category,
        lat,
        lng,
        ...(activity.venueOrPlace !== undefined ? { venueOrPlace: activity.venueOrPlace } : {}),
        ...(activity.venueAddress !== undefined ? { venueAddress: activity.venueAddress } : {}),
        ...(activity.city !== undefined ? { city: activity.city } : {}),
        ...(activity.scope !== undefined ? { scope: activity.scope } : {}),
        ...(activity.timeSlot !== undefined ? { timeSlot: activity.timeSlot } : {}),
        ...(activity.vibe !== undefined ? { vibe: activity.vibe } : {}),
        plusOnesCount: activity.plusOnesCount,
        hasPlusOned,
        isAuthor,
        anonymousAuthor: {
          alias: authorDisplay,
          avatarColor:
            (authorUser && authorUser.avatarColor) || activity.anonymousAuthor?.avatarColor || AvatarColor.VIOLET,
          badgeIcon: activity.anonymousAuthor?.badgeIcon || 'Sparkles',
        },
        createdAt: activity.createdAt instanceof Date ? activity.createdAt : new Date(activity.createdAt),
        date: activity.date,
        isExpired,
      };
    });

    return {
      mode: ActivityMapMode.PINS,
      totalCount,
      totalInBounds,
      maxPins,
      atHomeCount,
      unpinnedCount,
      pins,
    };
  }

  // Over the pin threshold: aggregate into deterministic world-space hex cells (never send raw coords).

  interface HexBucket {
    id: string;
    q: number;
    r: number;
    count: number;
    totalPeople: number;
    sumLat: number;
    sumLng: number;
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
    categoryCounts: Map<ActivityCategory, number>;
    points: Array<{ lat: number; lng: number }>;
    collapsedIsolated?: boolean;
  }

  const buckets = new Map<string, HexBucket>();

  for (const item of inBounds) {
    const cell = pointToHexCell(item.lat, item.lng, gridZoom);
    const peopleCount = Math.max(1, item.activity.plusOnesCount);
    const existing = buckets.get(cell.id);
    if (existing) {
      existing.count += 1;
      existing.totalPeople += peopleCount;
      existing.sumLat += item.lat;
      existing.sumLng += item.lng;
      existing.points.push({ lat: item.lat, lng: item.lng });
      if (item.lat < existing.minLat) {
        existing.minLat = item.lat;
      }
      if (item.lat > existing.maxLat) {
        existing.maxLat = item.lat;
      }
      if (item.lng < existing.minLng) {
        existing.minLng = item.lng;
      }
      if (item.lng > existing.maxLng) {
        existing.maxLng = item.lng;
      }
      existing.categoryCounts.set(
        item.activity.category,
        (existing.categoryCounts.get(item.activity.category) ?? 0) + 1,
      );
    } else {
      buckets.set(cell.id, {
        id: cell.id,
        q: cell.q,
        r: cell.r,
        count: 1,
        totalPeople: peopleCount,
        sumLat: item.lat,
        sumLng: item.lng,
        minLat: item.lat,
        maxLat: item.lat,
        minLng: item.lng,
        maxLng: item.lng,
        categoryCounts: new Map([[item.activity.category, 1]]),
        points: [{ lat: item.lat, lng: item.lng }],
      });
    }
  }

  const AXIAL_NEIGHBOR_OFFSETS: readonly [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, -1],
    [-1, 1],
  ];

  // Generalize boundary-split islands: if an entire connected component of touching hexes
  // physically fits inside ONE hex's inscribed circle (apothem = R * sqrt(3)/2) centered at
  // their combined heat center, collapse them into one exact heat-centered hex.
  const hexInscribedRadius = getHexRadiusForZoom(gridZoom) * (Math.sqrt(3) / 2);
  const visited = new Set<string>();

  for (const startId of Array.from(buckets.keys())) {
    if (visited.has(startId) || !buckets.has(startId)) {
      continue;
    }

    const component: HexBucket[] = [];
    const queue = [startId];
    visited.add(startId);

    while (queue.length > 0) {
      const currentId = queue.shift();
      if (!currentId) {
        continue;
      }
      const bucket = buckets.get(currentId);
      if (!bucket) {
        continue;
      }
      component.push(bucket);

      for (const [dq, dr] of AXIAL_NEIGHBOR_OFFSETS) {
        const neighborId = `${gridZoom}:${bucket.q + dq}:${bucket.r + dr}`;
        if (!visited.has(neighborId) && buckets.has(neighborId)) {
          visited.add(neighborId);
          queue.push(neighborId);
        }
      }
    }

    if (component.length <= 1) {
      continue;
    }

    let totalCount = 0;
    let totalLat = 0;
    let totalLng = 0;
    for (const b of component) {
      totalCount += b.count;
      totalLat += b.sumLat;
      totalLng += b.sumLng;
    }

    const heatLat = totalLat / totalCount;
    const heatLng = totalLng / totalCount;
    const heatMerc = latLngToMercator(heatLat, heatLng);

    let fitsInSingleHex = true;
    for (const b of component) {
      for (const pt of b.points) {
        const ptMerc = latLngToMercator(pt.lat, pt.lng);
        const dist = Math.hypot(ptMerc.x - heatMerc.x, ptMerc.y - heatMerc.y);
        if (dist > hexInscribedRadius) {
          fitsInSingleHex = false;
          break;
        }
      }
      if (!fitsInSingleHex) {
        break;
      }
    }

    if (!fitsInSingleHex) {
      continue;
    }

    // Collapse the entire component into its dominant bucket, marked isolated so it renders at heat center
    component.sort((a, b) => b.count - a.count);
    const primary = component[0];
    primary.collapsedIsolated = true;

    for (let i = 1; i < component.length; i++) {
      const other = component[i];
      primary.count += other.count;
      primary.totalPeople += other.totalPeople;
      primary.sumLat += other.sumLat;
      primary.sumLng += other.sumLng;
      primary.minLat = Math.min(primary.minLat, other.minLat);
      primary.maxLat = Math.max(primary.maxLat, other.maxLat);
      primary.minLng = Math.min(primary.minLng, other.minLng);
      primary.maxLng = Math.max(primary.maxLng, other.maxLng);
      for (const [cat, catCount] of other.categoryCounts.entries()) {
        primary.categoryCounts.set(cat, (primary.categoryCounts.get(cat) ?? 0) + catCount);
      }
      buckets.delete(other.id);
    }
  }

  let maxCellPeople = 1;
  for (const bucket of buckets.values()) {
    if (bucket.totalPeople > maxCellPeople) {
      maxCellPeople = bucket.totalPeople;
    }
  }

  // With 7 city categories, an even split is ~14.3% each; 10% keeps balanced multi-category
  // hexes showing their pie mix while genuinely single-category hexes stay solid.
  const SECONDARY_CATEGORY_MIN_SHARE = 0.1;
  const cells: MapHexCell[] = [];
  for (const bucket of buckets.values()) {
    const hasNeighbors =
      !bucket.collapsedIsolated &&
      AXIAL_NEIGHBOR_OFFSETS.some(([dq, dr]) => buckets.has(`${gridZoom}:${bucket.q + dq}:${bucket.r + dr}`));

    // Touching hexes stay locked to the exact geometric tessellation;
    // isolated hexes re-center on their items' heat center (mean lat/lng).
    const geometry = hasNeighbors
      ? buildHexCellGeometry(bucket.q, bucket.r, gridZoom)
      : buildHexGeometryAtCenter(
          bucket.sumLat / bucket.count,
          bucket.sumLng / bucket.count,
          bucket.q,
          bucket.r,
          gridZoom,
        );

    const sortedCategories = Array.from(bucket.categoryCounts.entries()).sort((a, b) => b[1] - a[1]);
    const topCategory = sortedCategories[0]?.[0];
    // Always keep at least the top 3 categories (when >= 10% or top 3), plus any category >= 10%
    // up to 5 named slices; only the remaining tail rolls into `Other` so `Other` never dominates.
    const MAX_NAMED_PIE_SLICES = 5;
    const significantCategories = sortedCategories
      .filter(([, catCount], index) => index < 3 || catCount / bucket.count >= SECONDARY_CATEGORY_MIN_SHARE)
      .slice(0, MAX_NAMED_PIE_SLICES);
    const topCategories = significantCategories.slice(0, 3).map(([cat]) => cat);

    const topSum = significantCategories.reduce((sum, [, catCount]) => sum + catCount, 0);
    const otherCount = bucket.count - topSum;
    const includeOther = otherCount > 0 && otherCount / bucket.count >= 0.05;
    const denominator = includeOther ? bucket.count : topSum || 1;

    const categoryMix: MapHexCategorySlice[] = significantCategories.map(([category, catCount]) => ({
      category,
      share: Number((catCount / denominator).toFixed(3)),
    }));

    if (includeOther) {
      categoryMix.push({
        category: HEX_OTHER_CATEGORY,
        share: Number((otherCount / denominator).toFixed(3)),
      });
    }

    // Crowd-weighted log heat: areas with more people going glow hotter
    const logDensity = maxCellPeople > 1 ? Math.log1p(bucket.totalPeople) / Math.log1p(maxCellPeople) : 1;

    cells.push({
      id: geometry.id,
      count: bucket.count,
      totalPeople: bucket.totalPeople,
      density: Number(Math.min(1, Math.max(0, logDensity)).toFixed(3)),
      center: geometry.center,
      bounds: geometry.bounds,
      contentBounds: {
        north: bucket.maxLat,
        south: bucket.minLat,
        east: bucket.maxLng,
        west: bucket.minLng,
      },
      hasNeighbors,
      polygon: geometry.polygon,
      ...(topCategory !== undefined ? { topCategory } : {}),
      ...(topCategories.length > 0 ? { topCategories } : {}),
      ...(categoryMix.length > 0 ? { categoryMix } : {}),
      ...(atMaxZoom ? { atMaxZoom: true } : {}),
    });
  }

  cells.sort((a, b) => b.count - a.count);

  return {
    mode: ActivityMapMode.GRID,
    totalCount,
    totalInBounds,
    maxPins,
    atHomeCount,
    unpinnedCount,
    cells,
  };
}
