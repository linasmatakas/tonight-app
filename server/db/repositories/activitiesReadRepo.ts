import { and, count, eq, ilike, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { CITY_COORDINATES } from '#shared/data/venues';
import type { User } from '#shared/types';
import { isUnpinnedActivityInBounds } from '../../services/activitySpatialService';
import type { StoredActivity } from '../../types';
import { encodeActivityCursor, isActivityAfterCursor } from '../../utils/activityCursor';
import { mapActivityRow, mapUserRow, type DrizzleDb } from '../client';
import { activitiesTable, activityPlusOnesTable, userSlotsTable, usersTable } from '../schema';
import {
  TONIGHT_SLOTS,
  type ActivityDetailBundle,
  type ActivityFeedQueryParams,
  type ActivityFeedQueryResult,
  type ActivityMapQueryParams,
  type ActivityStatsCounts,
  type TonightSlotActivity,
} from '../storeTypes';
import {
  buildBoundsCondition,
  buildCommonWhereConditions,
  buildCursorCondition,
  buildOrderByClauses,
} from './activitySqlBuilders';

export class ActivitiesReadRepository {
  constructor(private readonly orm: DrizzleDb) {}

  private async fetchPageMetadata(
    pageItems: readonly StoredActivity[],
    currentUserId: number | undefined,
  ): Promise<{ plusOnes: Record<string, number[]>; usersById: Map<number, User> }> {
    if (pageItems.length === 0) {
      return { plusOnes: {}, usersById: new Map() };
    }

    const pageIds = pageItems.map((a) => a.id);
    const authorIds = Array.from(new Set(pageItems.map((a) => a.userId)));

    const [plusOneRows, authorRows] = await Promise.all([
      currentUserId !== undefined
        ? this.orm
            .select({ activityId: activityPlusOnesTable.activityId, userId: activityPlusOnesTable.userId })
            .from(activityPlusOnesTable)
            .where(
              and(inArray(activityPlusOnesTable.activityId, pageIds), eq(activityPlusOnesTable.userId, currentUserId)),
            )
        : Promise.resolve([]),
      this.orm.select().from(usersTable).where(inArray(usersTable.id, authorIds)),
    ]);

    const plusOnes: Record<string, number[]> = {};
    for (const row of plusOneRows) {
      const key = String(row.activityId);
      (plusOnes[key] ??= []).push(row.userId);
    }

    const usersById = new Map<number, User>();
    for (const row of authorRows) {
      usersById.set(row.id, mapUserRow(row));
    }

    return { plusOnes, usersById };
  }

  private async buildSqlCityCoordsLookup(): Promise<ReadonlyMap<string, { lat: number; lng: number }>> {
    const lookup = new Map<string, { lat: number; lng: number }>();
    for (const [cityName, coords] of Object.entries(CITY_COORDINATES)) {
      lookup.set(cityName.trim().toLowerCase(), { lat: coords.lat, lng: coords.lng });
    }

    const rows = await this.orm
      .select({
        cityKey: sql<string>`LOWER(TRIM(${activitiesTable.city}))`,
        avgLat: sql<number>`AVG(${activitiesTable.lat})`,
        avgLng: sql<number>`AVG(${activitiesTable.lng})`,
      })
      .from(activitiesTable)
      .where(and(isNotNull(activitiesTable.city), isNotNull(activitiesTable.lat), isNotNull(activitiesTable.lng)))
      .groupBy(sql`LOWER(TRIM(${activitiesTable.city}))`);

    for (const row of rows) {
      if (row.cityKey && !lookup.has(row.cityKey)) {
        lookup.set(row.cityKey, { lat: Number(row.avgLat), lng: Number(row.avgLng) });
      }
    }

    return lookup;
  }

  /**
   * Executes filtered, deterministically sorted, keyset-paginated feed queries in SQL,
   * fetching plus-ones and authors strictly for the returned page.
   */
  async queryFeed(params: ActivityFeedQueryParams): Promise<ActivityFeedQueryResult> {
    const baseConditions = buildCommonWhereConditions({
      scope: params.scope,
      city: params.city,
      category: params.category,
      timeWindow: params.timeWindow,
      normalizedQuery: params.normalizedQuery,
      includePast: params.includePast,
      userDate: params.userTonightDate,
    });

    if (params.unpinnedOnly) {
      const unpinnedCond = or(isNull(activitiesTable.lat), isNull(activitiesTable.lng));
      if (unpinnedCond) {
        baseConditions.push(unpinnedCond);
      }
    }

    const orderByClauses = buildOrderByClauses(params.sort);

    // Unpinned + viewport bounds requires city-level coordinate resolution
    if (params.unpinnedOnly && params.bounds) {
      const [rows, cityCoordsLookup] = await Promise.all([
        this.orm
          .select()
          .from(activitiesTable)
          .where(and(...baseConditions))
          .orderBy(...orderByClauses),
        this.buildSqlCityCoordsLookup(),
      ]);

      const inBounds = rows
        .map((row) => mapActivityRow(row))
        .filter((act) => isUnpinnedActivityInBounds(act, params.bounds!, cityCoordsLookup, params.scope));

      const totalCount = inBounds.length;
      const remaining = params.cursor ? inBounds.filter((act) => isActivityAfterCursor(act, params.cursor!)) : inBounds;

      let pageItems = remaining;
      let hasMore = false;
      let nextCursor: string | undefined;

      if (params.limit !== undefined) {
        hasMore = remaining.length > params.limit;
        pageItems = remaining.slice(0, params.limit);
        const lastItem = pageItems[pageItems.length - 1];
        if (hasMore && lastItem) {
          nextCursor = encodeActivityCursor(lastItem, params.sort);
        }
      }

      const { plusOnes, usersById } = await this.fetchPageMetadata(pageItems, params.currentUserId);
      return { activities: pageItems, totalCount, hasMore, nextCursor, plusOnes, usersById };
    }

    // Primary SQL path: COUNT(*) + keyset-paginated SELECT in parallel
    const pageConditions = params.cursor ? [...baseConditions, buildCursorCondition(params.cursor)] : baseConditions;
    const basePageQuery = this.orm
      .select()
      .from(activitiesTable)
      .where(and(...pageConditions))
      .orderBy(...orderByClauses);

    const [countRows, pageRows] = await Promise.all([
      this.orm
        .select({ total: count() })
        .from(activitiesTable)
        .where(and(...baseConditions)),
      params.limit !== undefined ? basePageQuery.limit(params.limit + 1) : basePageQuery,
    ]);

    const totalCount = Number(countRows[0]?.total ?? 0);
    const mapped = pageRows.map((row) => mapActivityRow(row));

    let pageItems = mapped;
    let hasMore = false;
    let nextCursor: string | undefined;

    if (params.limit !== undefined) {
      hasMore = mapped.length > params.limit;
      pageItems = mapped.slice(0, params.limit);
      const lastItem = pageItems[pageItems.length - 1];
      if (hasMore && lastItem) {
        nextCursor = encodeActivityCursor(lastItem, params.sort);
      }
    }

    const { plusOnes, usersById } = await this.fetchPageMetadata(pageItems, params.currentUserId);
    return { activities: pageItems, totalCount, hasMore, nextCursor, plusOnes, usersById };
  }

  /**
   * Queries spatial map candidates in SQL (applying date, scope, city, category, timeWindow,
   * search, and bounding box filters) and fetches current user's plus-ones only for matched IDs.
   */
  async queryMapCandidates(
    params: ActivityMapQueryParams,
  ): Promise<{ activities: StoredActivity[]; plusOnes: Record<string, number[]> }> {
    const conditions = buildCommonWhereConditions({
      scope: params.scope,
      city: params.city,
      category: params.category,
      timeWindow: params.timeWindow,
      normalizedQuery: params.normalizedQuery,
      includePast: params.includePast,
      userDate: params.userDate,
    });

    const spatialOrUnpinned = or(
      buildBoundsCondition(params.bounds),
      isNull(activitiesTable.lat),
      isNull(activitiesTable.lng),
    );
    if (spatialOrUnpinned) {
      conditions.push(spatialOrUnpinned);
    }

    const rows = await this.orm
      .select()
      .from(activitiesTable)
      .where(and(...conditions));

    const activities = rows.map((row) => mapActivityRow(row));
    if (activities.length === 0 || params.currentUserId === undefined) {
      return { activities, plusOnes: {} };
    }

    const plusOneRows = await this.orm
      .select({ activityId: activityPlusOnesTable.activityId, userId: activityPlusOnesTable.userId })
      .from(activityPlusOnesTable)
      .where(
        and(
          inArray(
            activityPlusOnesTable.activityId,
            activities.map((a) => a.id),
          ),
          eq(activityPlusOnesTable.userId, params.currentUserId),
        ),
      );

    const plusOnes: Record<string, number[]> = {};
    for (const row of plusOneRows) {
      const key = String(row.activityId);
      (plusOnes[key] ??= []).push(row.userId);
    }

    return { activities, plusOnes };
  }

  async listTestUsersWithPlans(): Promise<Array<{ user: User; plans: StoredActivity[] }>> {
    const testUserRows = await this.orm.select().from(usersTable).where(ilike(usersTable.email, 'test-user-%'));
    if (testUserRows.length === 0) {
      return [];
    }

    const testUserIds = testUserRows.map((u) => u.id);
    const planRows = await this.orm.select().from(activitiesTable).where(inArray(activitiesTable.userId, testUserIds));

    const plansByUserId = new Map<number, StoredActivity[]>();
    for (const row of planRows) {
      const mapped = mapActivityRow(row);
      const list = plansByUserId.get(mapped.userId) ?? [];
      list.push(mapped);
      plansByUserId.set(mapped.userId, list);
    }

    return testUserRows.map((row) => ({
      user: mapUserRow(row),
      plans: plansByUserId.get(row.id) ?? [],
    }));
  }

  async getDetail(activityId: number): Promise<ActivityDetailBundle | undefined> {
    const [activityRow] = await this.orm
      .select()
      .from(activitiesTable)
      .where(eq(activitiesTable.id, activityId))
      .limit(1);

    if (!activityRow) {
      return undefined;
    }

    const [plusOneRows, authorRows] = await Promise.all([
      this.orm
        .select({ userId: activityPlusOnesTable.userId })
        .from(activityPlusOnesTable)
        .where(eq(activityPlusOnesTable.activityId, activityId)),
      this.orm.select().from(usersTable).where(eq(usersTable.id, activityRow.userId)).limit(1),
    ]);

    return {
      activity: mapActivityRow(activityRow),
      plusOneUserIds: plusOneRows.map((r) => r.userId),
      authorUser: authorRows[0] ? mapUserRow(authorRows[0]) : undefined,
    };
  }

  async getUserTonightSlots(userId: number, userDate: string): Promise<TonightSlotActivity[]> {
    const rows = await this.orm
      .select({
        slot: userSlotsTable.slot,
        activity: activitiesTable,
      })
      .from(userSlotsTable)
      .innerJoin(activitiesTable, eq(userSlotsTable.activityId, activitiesTable.id))
      .where(
        and(eq(userSlotsTable.userId, userId), eq(userSlotsTable.date, userDate), eq(activitiesTable.date, userDate)),
      );

    if (rows.length === 0) {
      return [];
    }

    const activityIds = rows.map((r) => r.activity.id);
    const authorIds = Array.from(new Set(rows.map((r) => r.activity.userId)));

    const [plusOneRows, authorRows] = await Promise.all([
      this.orm.select().from(activityPlusOnesTable).where(inArray(activityPlusOnesTable.activityId, activityIds)),
      this.orm.select().from(usersTable).where(inArray(usersTable.id, authorIds)),
    ]);

    const plusOnesByActId = new Map<number, number[]>();
    for (const row of plusOneRows) {
      const list = plusOnesByActId.get(row.activityId) ?? [];
      list.push(row.userId);
      plusOnesByActId.set(row.activityId, list);
    }

    const authorsById = new Map<number, User>();
    for (const row of authorRows) {
      authorsById.set(row.id, mapUserRow(row));
    }

    const bySlot = new Map<number, TonightSlotActivity>();
    for (const row of rows) {
      const mapped = mapActivityRow(row.activity);
      bySlot.set(row.slot, {
        slot: row.slot,
        activity: mapped,
        plusOneUserIds: plusOnesByActId.get(mapped.id) ?? [],
        authorUser: authorsById.get(mapped.userId),
      });
    }

    return TONIGHT_SLOTS.flatMap((slot) => {
      const entry = bySlot.get(slot);
      return entry ? [entry] : [];
    });
  }

  async getStats(city?: string, region?: string): Promise<ActivityStatsCounts> {
    const cleanCity = city?.trim().toLowerCase();
    const cleanRegion = region?.trim().toLowerCase();

    const [worldwideRows, cityRows, regionRows] = await Promise.all([
      this.orm.select({ total: count() }).from(activitiesTable),
      cleanCity
        ? this.orm
            .select({ total: count() })
            .from(activitiesTable)
            .where(sql`LOWER(${activitiesTable.city}) = ${cleanCity}`)
        : Promise.resolve([{ total: 0 }]),
      cleanRegion
        ? this.orm
            .select({ total: count() })
            .from(activitiesTable)
            .where(
              cleanCity
                ? or(
                    sql`LOWER(${activitiesTable.region}) = ${cleanRegion}`,
                    sql`LOWER(${activitiesTable.city}) = ${cleanCity}`,
                  )
                : sql`LOWER(${activitiesTable.region}) = ${cleanRegion}`,
            )
        : Promise.resolve(undefined),
    ]);

    const cityCount = Number(cityRows[0]?.total ?? 0);
    const regionCount = regionRows ? Number(regionRows[0]?.total ?? 0) : cityCount;
    const worldwideCount = Number(worldwideRows[0]?.total ?? 0);

    return { cityCount, regionCount, worldwideCount };
  }
}
