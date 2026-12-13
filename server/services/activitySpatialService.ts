import {
  ActivityCategory,
  ActivityMapMode,
  ALL_FILTER,
  AvatarColor,
  CityCategory,
  FeedTimeWindow,
  GetActivitiesMapResponse,
  MAX_MAP_PINS,
  MapBounds,
  MapCategoryGroup,
  MapHexCategorySlice,
  MapHexCell,
  MapHexSliceCategory,
  MapPinItem,
  PlanScope,
  ScopeFilter,
  User,
} from '#shared/types';
import { getMapCategoryGroup, MAP_CATEGORY_GROUP_ORDER } from '#shared/data/categories';
import { parseCategoryFilterList } from '#shared/schemas/common';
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
 * Builds a lowercase city-name -> approximate coordinates map from the average
 * coordinates of pinned activities in each city.
 */
export function buildCityCoordsLookup(
  activities: readonly StoredActivity[],
): ReadonlyMap<string, { lat: number; lng: number }> {
  const lookup = new Map<string, { lat: number; lng: number }>();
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
    lookup.set(cityKey, { lat: acc.sumLat / acc.count, lng: acc.sumLng / acc.count });
  }

  return lookup;
}

const HEX_NAMED_SLICE_MIN_SHARE = 0.2;
const HEX_FALLBACK_SLICE_MIN_SHARE = 0.15;
const HEX_TAIL_MIN_SHARE = 0.1;
const HEX_LEADER_MIN_SHARE = 0.4;
const DIRECT_CATEGORY_FILTER_MAX = 4;

const CITY_CATEGORY_ORDER: readonly ActivityCategory[] = Object.values(CityCategory);

function getSliceOrderIndex(sliceKey: MapHexSliceCategory): number {
  const groupIdx = MAP_CATEGORY_GROUP_ORDER.indexOf(sliceKey as MapCategoryGroup);
  if (groupIdx !== -1) {
    return groupIdx;
  }
  const catIdx = CITY_CATEGORY_ORDER.indexOf(sliceKey as ActivityCategory);
  return catIdx !== -1 ? MAP_CATEGORY_GROUP_ORDER.length + catIdx : Number.MAX_SAFE_INTEGER;
}

export interface HexCategorySummary {
  topCategory?: MapHexSliceCategory;
  categoryMix: MapHexCategorySlice[];
}

/**
 * Computes hex pie slices and dominant leader metadata for a hex bucket:
 * - Rolls 16 city categories into 5 macro map groups (+ Mixed) when unfiltered or 5+ categories active.
 * - Uses exact selected categories directly when 1–4 categories are filtered.
 * - Keeps every >= 20% slice (no forced solid collapse on 80/20 or 85/15 splits).
 * - Promotes a single 10–19% runner-up as its own colored slice; rolls multi-group >= 10% tails into Mixed.
 * - Only assigns `topCategory` when the leader holds >= 40% share (and >= raw Mixed count).
 */
export function buildHexCategorySummary(
  categoryCounts: ReadonlyMap<ActivityCategory, number>,
  totalCount: number,
  activeCategoryFilter: readonly ActivityCategory[] = [],
): HexCategorySummary {
  if (totalCount <= 0 || categoryCounts.size === 0) {
    return { categoryMix: [] };
  }

  const useDirectCategories =
    activeCategoryFilter.length >= 1 && activeCategoryFilter.length <= DIRECT_CATEGORY_FILTER_MAX;
  const sliceCounts = new Map<MapHexSliceCategory, number>();

  for (const [cat, count] of categoryCounts.entries()) {
    if (count <= 0) {
      continue;
    }
    const key: MapHexSliceCategory = useDirectCategories ? cat : getMapCategoryGroup(cat);
    sliceCounts.set(key, (sliceCounts.get(key) ?? 0) + count);
  }

  const mixedRawCount = useDirectCategories ? 0 : (sliceCounts.get(MapCategoryGroup.MIXED) ?? 0);
  const nonMixedEntries = Array.from(sliceCounts.entries())
    .filter(([key]) => useDirectCategories || key !== MapCategoryGroup.MIXED)
    .sort((a, b) => b[1] - a[1] || getSliceOrderIndex(a[0]) - getSliceOrderIndex(b[0]));

  if (nonMixedEntries.length === 0) {
    return {
      categoryMix: mixedRawCount > 0 ? [{ category: MapCategoryGroup.MIXED, share: 1 }] : [],
    };
  }

  let selected = nonMixedEntries.filter(([, count]) => count / totalCount >= HEX_NAMED_SLICE_MIN_SHARE);

  // Safety net for balanced 5-way splits where no group reaches 20%: keep >= 15% slices instead of 100% Mixed
  if (selected.length === 0) {
    selected = nonMixedEntries.filter(([, count]) => count / totalCount >= HEX_FALLBACK_SLICE_MIN_SHARE).slice(0, 4);
    if (selected.length === 0) {
      const nonMixedTotal = nonMixedEntries.reduce((sum, [, count]) => sum + count, 0);
      if (nonMixedTotal / totalCount >= HEX_TAIL_MIN_SHARE) {
        selected = nonMixedEntries.slice(0, 2);
      }
    }
  }

  const selectedKeys = new Set<MapHexSliceCategory>(selected.map(([key]) => key));
  const remainingNonMixed = nonMixedEntries.filter(([key]) => !selectedKeys.has(key));
  const remainingNonMixedCount = remainingNonMixed.reduce((sum, [, count]) => sum + count, 0);
  const tailCount = remainingNonMixedCount + mixedRawCount;
  const tailShare = tailCount / totalCount;

  let includeMixedSlice = false;
  if (tailShare >= HEX_TAIL_MIN_SHARE) {
    if (mixedRawCount === 0 && remainingNonMixed.length === 1) {
      // Single 10–19% runner-up gets its own colored slice rather than a misleading "Mixed" label
      selected = [...selected, remainingNonMixed[0]];
    } else {
      includeMixedSlice = true;
    }
  }

  const selectedSum = selected.reduce((sum, [, count]) => sum + count, 0);
  const denominator = includeMixedSlice ? totalCount : selectedSum || 1;

  const categoryMix: MapHexCategorySlice[] = selected.map(([category, count]) => ({
    category,
    share: Number((count / denominator).toFixed(3)),
  }));

  if (includeMixedSlice) {
    categoryMix.push({
      category: MapCategoryGroup.MIXED,
      share: Number((tailCount / denominator).toFixed(3)),
    });
  }

  const leader = nonMixedEntries[0];
  const hasClearLeader =
    leader !== undefined && leader[1] / totalCount >= HEX_LEADER_MIN_SHARE && leader[1] >= mixedRawCount;
  const topCategory = hasClearLeader ? leader[0] : undefined;

  return {
    ...(topCategory !== undefined ? { topCategory } : {}),
    categoryMix,
  };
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
  const categories = parseCategoryFilterList(input.category || ALL_FILTER);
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

    if (!matchesCommonActivityFilters(activity, { categories, normalizedQuery, timeWindow: input.timeWindow })) {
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
        ...(activity.locationKind !== undefined ? { locationKind: activity.locationKind } : {}),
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

    const { topCategory, categoryMix } = buildHexCategorySummary(bucket.categoryCounts, bucket.count, categories);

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
