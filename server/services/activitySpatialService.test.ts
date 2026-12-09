import { describe, expect, it } from 'vitest';
import { getCategoriesForScope } from '#shared/data/categories';
import { parseCategoryFilterList, serializeCategoryFilter } from '#shared/schemas/common';
import { feedSearchSchema } from '#shared/schemas/routes';
import {
  ActivityCategory,
  ALL_FILTER,
  ActivityMapMode,
  CityCategory,
  HomeCategory,
  MapCategoryGroup,
  MAX_MAP_PINS,
  PlanScope,
  ScopeFilter,
} from '#shared/types';
import { generateWorldHotzoneActivities } from './activitySpatialService.fixtures';
import { buildHexCategorySummary, queryActivitiesMap } from './activitySpatialService';

const TEST_DATE = '2026-12-06';
const WORLD_BOUNDS = { north: 85, south: -85, east: 180, west: -180 };

describe('activitySpatialService', () => {
  const seededActivities = generateWorldHotzoneActivities(TEST_DATE);

  it('generates 600 deterministic world hotzone records', () => {
    expect(seededActivities).toHaveLength(600);
    for (const act of seededActivities) {
      expect(typeof act.lat).toBe('number');
      expect(typeof act.lng).toBe('number');
    }
  });

  it('returns hex grid metadata without individual pins when count exceeds MAX_MAP_PINS', () => {
    const result = queryActivitiesMap(
      { activities: seededActivities, plusOnes: {} },
      {
        bounds: WORLD_BOUNDS,
        zoom: 2,
        scope: ScopeFilter.WORLDWIDE,
        userDate: TEST_DATE,
      },
    );

    expect(result.mode).toBe(ActivityMapMode.GRID);
    expect(result.totalInBounds).toBe(600);
    expect(result.maxPins).toBe(MAX_MAP_PINS);

    if (result.mode === ActivityMapMode.GRID) {
      expect(result.cells.length).toBeGreaterThan(0);
      const cellCountSum = result.cells.reduce((sum, cell) => sum + cell.count, 0);
      expect(cellCountSum).toBe(600);
      for (const cell of result.cells) {
        expect(cell.polygon).toHaveLength(6);
        expect(cell.density).toBeGreaterThan(0);
        expect(cell.density).toBeLessThanOrEqual(1);
      }
      expect('pins' in result).toBe(false);
    }
  });

  it('strictly restricts CITY scope to the selected city even with worldwide bounds', () => {
    const result = queryActivitiesMap(
      { activities: seededActivities, plusOnes: {} },
      {
        bounds: WORLD_BOUNDS,
        zoom: 12,
        scope: ScopeFilter.CITY,
        city: 'Vilnius',
        userDate: TEST_DATE,
      },
    );

    expect(result.mode).toBe(ActivityMapMode.GRID);
    expect(result.totalInBounds).toBe(120);
  });

  it('switches to individual pins when viewport matches <= MAX_MAP_PINS', () => {
    const result = queryActivitiesMap(
      { activities: seededActivities, plusOnes: {} },
      {
        bounds: { north: 54.686, south: 54.674, east: 25.305, west: 25.28 },
        zoom: 15,
        scope: ScopeFilter.CITY,
        city: 'Vilnius',
        userDate: TEST_DATE,
      },
    );

    expect(result.mode).toBe(ActivityMapMode.PINS);
    expect(result.totalInBounds).toBeGreaterThan(0);
    expect(result.totalInBounds).toBeLessThanOrEqual(MAX_MAP_PINS);
    if (result.mode === ActivityMapMode.PINS) {
      expect(result.pins).toHaveLength(result.totalInBounds);
      for (const pin of result.pins) {
        expect(pin.city).toBe('Vilnius');
      }
    }
  });

  it('applies category filter and excludes HOME plans from physical map pins', () => {
    const withHome = [
      ...seededActivities,
      {
        ...seededActivities[0],
        id: 999999,
        scope: PlanScope.HOME,
        lat: undefined,
        lng: undefined,
      },
    ];

    const homeRes = queryActivitiesMap(
      { activities: withHome, plusOnes: {} },
      {
        bounds: WORLD_BOUNDS,
        zoom: 12,
        scope: ScopeFilter.HOME,
        userDate: TEST_DATE,
      },
    );
    expect(homeRes.mode).toBe(ActivityMapMode.PINS);
    expect(homeRes.totalInBounds).toBe(0);
    expect(homeRes.atHomeCount).toBe(1);

    const nightlifeInVilnius = queryActivitiesMap(
      { activities: seededActivities, plusOnes: {} },
      {
        bounds: WORLD_BOUNDS,
        zoom: 12,
        scope: ScopeFilter.CITY,
        city: 'Vilnius',
        category: CityCategory.DRINK,
        userDate: TEST_DATE,
      },
    );
    expect(nightlifeInVilnius.mode).toBe(ActivityMapMode.PINS);
    expect(nightlifeInVilnius.totalInBounds).toBeGreaterThan(0);
    expect(nightlifeInVilnius.totalInBounds).toBeLessThanOrEqual(MAX_MAP_PINS);
  });

  it('excludes physical plans without actual lat/lng from map pins and counts them as unpinned', () => {
    const withUnpinned = [
      ...seededActivities,
      {
        ...seededActivities[0],
        id: 999998,
        city: 'New York',
        scope: PlanScope.CITY,
        lat: undefined,
        lng: undefined,
      },
    ];

    const res = queryActivitiesMap(
      { activities: withUnpinned, plusOnes: {} },
      {
        bounds: WORLD_BOUNDS,
        zoom: 12,
        scope: ScopeFilter.CITY,
        city: 'New York',
        userDate: TEST_DATE,
      },
    );

    expect(res.unpinnedCount).toBe(1);
    expect(res.totalCount).toBe(res.totalInBounds + res.unpinnedCount);
    if (res.mode === ActivityMapMode.PINS) {
      expect(res.pins.some((pin) => pin.id === 999998)).toBe(false);
    }

    // Panning to Europe should exclude the New York unpinned plan from unpinnedCount
    const europeOnly = queryActivitiesMap(
      { activities: withUnpinned, plusOnes: {} },
      {
        bounds: { north: 60, south: 40, east: 30, west: 0 },
        zoom: 5,
        scope: ScopeFilter.WORLDWIDE,
        userDate: TEST_DATE,
      },
    );
    expect(europeOnly.unpinnedCount).toBe(0);
    expect(europeOnly.totalCount).toBe(europeOnly.totalInBounds + europeOnly.unpinnedCount);
  });

  it('switches to stacked pins at max zoom even when count exceeds maxPins', () => {
    const denseCluster = Array.from({ length: 25 }, (_, i) => ({
      ...seededActivities[0],
      id: 880000 + i,
      city: 'Vilnius',
      scope: PlanScope.CITY,
      lat: 54.6859,
      lng: 25.2877,
    }));

    const res = queryActivitiesMap(
      { activities: denseCluster, plusOnes: {} },
      {
        bounds: { north: 54.69, south: 54.68, east: 25.29, west: 25.28 },
        zoom: 17,
        scope: ScopeFilter.CITY,
        city: 'Vilnius',
        userDate: TEST_DATE,
      },
      20,
    );

    expect(res.mode).toBe(ActivityMapMode.PINS);
    if (res.mode === ActivityMapMode.PINS) {
      expect(res.pins).toHaveLength(25);
    }
  });

  it('supports comma-separated multi-category filtering in spatial map queries', () => {
    const res = queryActivitiesMap(
      { activities: seededActivities, plusOnes: {} },
      {
        bounds: WORLD_BOUNDS,
        zoom: 12,
        scope: ScopeFilter.CITY,
        city: 'Vilnius',
        category: `${CityCategory.EAT},${CityCategory.DRINK}`,
        userDate: TEST_DATE,
      },
    );

    expect(res.mode).toBe(ActivityMapMode.PINS);
    if (res.mode === ActivityMapMode.PINS) {
      expect(res.pins.length).toBeGreaterThan(0);
      expect(res.pins.every((pin) => pin.category === CityCategory.EAT || pin.category === CityCategory.DRINK)).toBe(
        true,
      );
      expect(res.pins.some((pin) => pin.category === CityCategory.EAT)).toBe(true);
      expect(res.pins.some((pin) => pin.category === CityCategory.DRINK)).toBe(true);
    }
  });

  it('parses, deduplicates, and serializes multi-category filters cleanly across URL and API boundaries', () => {
    expect(parseCategoryFilterList(undefined)).toEqual([]);
    expect(parseCategoryFilterList(ALL_FILTER)).toEqual([]);
    expect(parseCategoryFilterList(`${CityCategory.EAT},${CityCategory.DRINK},${CityCategory.EAT},bogus`)).toEqual([
      CityCategory.EAT,
      CityCategory.DRINK,
    ]);
    expect(parseCategoryFilterList([CityCategory.WATCH, CityCategory.PLAY])).toEqual([
      CityCategory.WATCH,
      CityCategory.PLAY,
    ]);
    expect(parseCategoryFilterList(`${CityCategory.EAT},${ALL_FILTER}`)).toEqual([]);

    expect(serializeCategoryFilter([])).toBe(ALL_FILTER);
    expect(serializeCategoryFilter([CityCategory.EAT, CityCategory.DRINK, CityCategory.EAT])).toBe(
      `${CityCategory.EAT},${CityCategory.DRINK}`,
    );

    expect(feedSearchSchema.parse({ category: `${CityCategory.EAT},${CityCategory.DRINK}` }).category).toBe(
      `${CityCategory.EAT},${CityCategory.DRINK}`,
    );
    expect(feedSearchSchema.parse({ category: ALL_FILTER }).category).toBeUndefined();
    expect(feedSearchSchema.parse({ category: 'bogus' }).category).toBeUndefined();
  });

  it('aggregates hex slices into 5 macro groups without forcing solid hexes on 80/20 or 85/15 splits', () => {
    const counts8020 = new Map<ActivityCategory, number>([
      [CityCategory.EAT, 5],
      [CityCategory.DRINK, 3],
      [CityCategory.LISTEN, 1],
      [CityCategory.WATCH, 1],
    ]);
    const res8020 = buildHexCategorySummary(counts8020, 10);
    expect(res8020.topCategory).toBe(MapCategoryGroup.FOOD_DRINK);
    expect(res8020.categoryMix).toEqual([
      { category: MapCategoryGroup.FOOD_DRINK, share: 0.8 },
      { category: MapCategoryGroup.SHOWS_STAGE, share: 0.2 },
    ]);

    // Single 15% runner-up gets its own colored slice instead of collapsing to solid or Mixed
    const counts8515 = new Map<ActivityCategory, number>([
      [CityCategory.EAT, 85],
      [CityCategory.LAUGH, 15],
    ]);
    const res8515 = buildHexCategorySummary(counts8515, 100);
    expect(res8515.topCategory).toBe(MapCategoryGroup.FOOD_DRINK);
    expect(res8515.categoryMix).toEqual([
      { category: MapCategoryGroup.FOOD_DRINK, share: 0.85 },
      { category: MapCategoryGroup.SHOWS_STAGE, share: 0.15 },
    ]);

    // Multi-group tail >= 10% rolls into Mixed; tiny tail < 10% is absorbed cleanly
    const countsMultiTail = new Map<ActivityCategory, number>([
      [CityCategory.EAT, 75],
      [CityCategory.LISTEN, 9],
      [CityCategory.PLAY, 8],
      [CityCategory.WALK, 8],
    ]);
    expect(buildHexCategorySummary(countsMultiTail, 100).categoryMix).toEqual([
      { category: MapCategoryGroup.FOOD_DRINK, share: 0.75 },
      { category: MapCategoryGroup.MIXED, share: 0.25 },
    ]);

    const countsTinyTail = new Map<ActivityCategory, number>([
      [CityCategory.EAT, 94],
      [CityCategory.WALK, 6],
    ]);
    expect(buildHexCategorySummary(countsTinyTail, 100).categoryMix).toEqual([
      { category: MapCategoryGroup.FOOD_DRINK, share: 1 },
    ]);
  });

  it('omits topCategory on balanced splits (< 40% leader) and preserves color on 5-way near-ties', () => {
    const balanced4 = new Map<ActivityCategory, number>([
      [CityCategory.EAT, 25],
      [CityCategory.DANCE, 25],
      [CityCategory.LISTEN, 25],
      [CityCategory.WALK, 25],
    ]);
    const res4 = buildHexCategorySummary(balanced4, 100);
    expect(res4.topCategory).toBeUndefined();
    expect(res4.categoryMix).toHaveLength(4);

    // Every group < 20% -> safety net keeps >= 15% colored groups instead of 100% Mixed
    const nearTie5 = new Map<ActivityCategory, number>([
      [CityCategory.EAT, 19],
      [CityCategory.DANCE, 19],
      [CityCategory.LISTEN, 19],
      [CityCategory.PLAY, 18],
      [CityCategory.WALK, 15],
      [CityCategory.OTHER, 10],
    ]);
    const res5 = buildHexCategorySummary(nearTie5, 100);
    expect(res5.topCategory).toBeUndefined();
    expect(res5.categoryMix.length).toBeGreaterThanOrEqual(4);
    expect(res5.categoryMix.at(-1)?.category).toBe(MapCategoryGroup.MIXED);

    // 60% Other + 40% Food & Drink should not brand the hex as Food & Drink
    const mostlyOther = new Map<ActivityCategory, number>([
      [CityCategory.OTHER, 60],
      [CityCategory.EAT, 40],
    ]);
    const resOther = buildHexCategorySummary(mostlyOther, 100);
    expect(resOther.topCategory).toBeUndefined();
    expect(resOther.categoryMix).toEqual([
      { category: MapCategoryGroup.FOOD_DRINK, share: 0.4 },
      { category: MapCategoryGroup.MIXED, share: 0.6 },
    ]);
  });

  it('bypasses macro grouping when 1–4 specific categories are filtered and rolls back at 5+', () => {
    const counts = new Map<ActivityCategory, number>([
      [CityCategory.EAT, 7],
      [CityCategory.DRINK, 3],
    ]);

    const directTwo = buildHexCategorySummary(counts, 10, [CityCategory.EAT, CityCategory.DRINK]);
    expect(directTwo.topCategory).toBe(CityCategory.EAT);
    expect(directTwo.categoryMix).toEqual([
      { category: CityCategory.EAT, share: 0.7 },
      { category: CityCategory.DRINK, share: 0.3 },
    ]);

    const groupedFive = buildHexCategorySummary(counts, 10, [
      CityCategory.EAT,
      CityCategory.DRINK,
      CityCategory.DANCE,
      CityCategory.LISTEN,
      CityCategory.WALK,
    ]);
    expect(groupedFive.topCategory).toBe(MapCategoryGroup.FOOD_DRINK);
    expect(groupedFive.categoryMix).toEqual([{ category: MapCategoryGroup.FOOD_DRINK, share: 1 }]);
  });

  it('orders City and Home categories into 4x4 silent groups', () => {
    expect(getCategoriesForScope(ScopeFilter.CITY).map((c) => c.id)).toEqual([
      CityCategory.EAT,
      CityCategory.DRINK,
      CityCategory.DANCE,
      CityCategory.HANG,
      CityCategory.LISTEN,
      CityCategory.WATCH,
      CityCategory.LAUGH,
      CityCategory.SING,
      CityCategory.PLAY,
      CityCategory.SHOP,
      CityCategory.SEE,
      CityCategory.LEARN,
      CityCategory.WALK,
      CityCategory.EXPLORE,
      CityCategory.SWEAT,
      CityCategory.OTHER,
    ]);

    expect(getCategoriesForScope(ScopeFilter.HOME).map((c) => c.id)).toEqual([
      HomeCategory.COOK,
      HomeCategory.EAT,
      HomeCategory.DRINK,
      HomeCategory.TALK,
      HomeCategory.WATCH,
      HomeCategory.PLAY,
      HomeCategory.LISTEN,
      HomeCategory.READ,
      HomeCategory.MAKE,
      HomeCategory.WRITE,
      HomeCategory.LEARN,
      HomeCategory.SWEAT,
      HomeCategory.CHILL,
      HomeCategory.RESET,
      HomeCategory.SLEEP,
      HomeCategory.OTHER,
    ]);
  });
});
