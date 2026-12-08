import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import {
  ALL_FILTER,
  FeedSortOrder,
  FeedTimeWindow,
  HomeCategory,
  PlanScope,
  ScopeFilter,
  TimeSlot,
  type MapBounds,
} from '#shared/types';
import type { ActivityCursorKey } from '../../utils/activityCursor';
import { activitiesTable } from '../schema';

const EARLY_TIME_SLOT_VALUES = [
  TimeSlot.SLOT_6_00_PM,
  TimeSlot.SLOT_6_30_PM,
  TimeSlot.SLOT_7_00_PM,
  TimeSlot.SLOT_7_30_PM,
] as const;

const PRIME_TIME_SLOT_VALUES = [TimeSlot.SLOT_8_00_PM, TimeSlot.SLOT_8_30_PM, TimeSlot.SLOT_9_00_PM] as const;

const LATE_TIME_SLOT_VALUES = [TimeSlot.LATE_NIGHT, TimeSlot.MIDNIGHT] as const;

function escapeLikePattern(value: string): string {
  return value.replace(/[%_\\]/g, (ch) => `\\${ch}`);
}

const TIME_SLOT_ORDER_SQL = sql<number>`CASE ${activitiesTable.timeSlot}
  WHEN ${TimeSlot.SLOT_6_00_PM} THEN 1800
  WHEN ${TimeSlot.SLOT_6_30_PM} THEN 1830
  WHEN ${TimeSlot.SLOT_7_00_PM} THEN 1900
  WHEN ${TimeSlot.SLOT_7_30_PM} THEN 1930
  WHEN ${TimeSlot.SLOT_8_00_PM} THEN 2000
  WHEN ${TimeSlot.SLOT_8_30_PM} THEN 2030
  WHEN ${TimeSlot.SLOT_9_00_PM} THEN 2100
  WHEN ${TimeSlot.LATE_NIGHT} THEN 2350
  WHEN ${TimeSlot.MIDNIGHT} THEN 2400
  ELSE 9999
END`;

export function buildCommonWhereConditions(filters: {
  scope: ScopeFilter;
  city?: string;
  category?: string;
  timeWindow?: FeedTimeWindow;
  normalizedQuery: string;
  includePast: boolean;
  userDate: string;
}): SQL[] {
  const conditions: SQL[] = [];

  if (!filters.includePast) {
    conditions.push(gte(activitiesTable.date, filters.userDate));
  }

  if (filters.scope === ScopeFilter.HOME) {
    conditions.push(eq(activitiesTable.scope, PlanScope.HOME));
  } else {
    conditions.push(eq(activitiesTable.scope, PlanScope.CITY));
    const targetCity = filters.city?.trim().toLowerCase();
    if (filters.scope === ScopeFilter.CITY && targetCity) {
      conditions.push(sql`LOWER(${activitiesTable.city}) = ${targetCity}`);
    }
  }

  if (filters.category && filters.category !== ALL_FILTER) {
    if (filters.category === HomeCategory.RELAX || filters.category === HomeCategory.COZY) {
      conditions.push(inArray(activitiesTable.category, [HomeCategory.RELAX, HomeCategory.COZY]));
    } else {
      conditions.push(eq(activitiesTable.category, filters.category));
    }
  }

  if (filters.timeWindow && filters.timeWindow !== FeedTimeWindow.ALL) {
    if (filters.timeWindow === FeedTimeWindow.EARLY) {
      conditions.push(inArray(activitiesTable.timeSlot, [...EARLY_TIME_SLOT_VALUES]));
    } else if (filters.timeWindow === FeedTimeWindow.PRIME) {
      conditions.push(inArray(activitiesTable.timeSlot, [...PRIME_TIME_SLOT_VALUES]));
    } else {
      conditions.push(inArray(activitiesTable.timeSlot, [...LATE_TIME_SLOT_VALUES]));
    }
  }

  if (filters.normalizedQuery) {
    const pattern = `%${escapeLikePattern(filters.normalizedQuery)}%`;
    const textCond = or(
      ilike(activitiesTable.title, pattern),
      ilike(activitiesTable.venueOrPlace, pattern),
      ilike(activitiesTable.city, pattern),
    );
    if (textCond) {
      conditions.push(textCond);
    }
  }

  return conditions;
}

export function buildOrderByClauses(sort: FeedSortOrder): SQL[] {
  if (sort === FeedSortOrder.TIME_SLOT) {
    return [
      asc(TIME_SLOT_ORDER_SQL),
      desc(activitiesTable.plusOnesCount),
      desc(activitiesTable.createdAt),
      desc(activitiesTable.id),
    ];
  }
  if (sort === FeedSortOrder.TRENDING) {
    return [desc(activitiesTable.plusOnesCount), desc(activitiesTable.createdAt), desc(activitiesTable.id)];
  }
  return [desc(activitiesTable.createdAt), desc(activitiesTable.id)];
}

export function buildCursorCondition(cursor: ActivityCursorKey): SQL {
  const cursorDate = new Date(cursor.createdAtMs);

  if (cursor.sort === FeedSortOrder.TIME_SLOT) {
    return sql`(${TIME_SLOT_ORDER_SQL} > ${cursor.timeSlotOrder} OR (${TIME_SLOT_ORDER_SQL} = ${cursor.timeSlotOrder} AND (${activitiesTable.plusOnesCount}, ${activitiesTable.createdAt}, ${activitiesTable.id}) < (${cursor.plusOnesCount}, ${cursorDate}, ${cursor.id})))`;
  }
  if (cursor.sort === FeedSortOrder.TRENDING) {
    return sql`(${activitiesTable.plusOnesCount}, ${activitiesTable.createdAt}, ${activitiesTable.id}) < (${cursor.plusOnesCount}, ${cursorDate}, ${cursor.id})`;
  }
  return sql`(${activitiesTable.createdAt}, ${activitiesTable.id}) < (${cursorDate}, ${cursor.id})`;
}

export function buildBoundsCondition(bounds: MapBounds): SQL {
  const latCond = and(gte(activitiesTable.lat, bounds.south), lte(activitiesTable.lat, bounds.north));
  const lngCond =
    bounds.west <= bounds.east
      ? and(gte(activitiesTable.lng, bounds.west), lte(activitiesTable.lng, bounds.east))
      : or(gte(activitiesTable.lng, bounds.west), lte(activitiesTable.lng, bounds.east));
  return and(latCond, lngCond) ?? sql`true`;
}
