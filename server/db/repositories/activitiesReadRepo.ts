import { and, asc, count, desc, eq, gte, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { MAX_MAP_PINS, PlanScope, type ActivityCategory, type TimeSlot, type User } from '#shared/types';
import { formatCityDisplayName } from '#shared/utils/geo';
import { isUnpinnedActivityInBounds, isWithinBounds } from '../../services/activitySpatialService';
import type { RankedCityItem, StoredActivity } from '../../types';
import { encodeActivityCursor, isActivityAfterCursor } from '../../utils/activityCursor';
import { MAX_HEX_ZOOM, resolveHexGridZoom } from '../../utils/hexGrid';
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
      if (row.cityKey) {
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
   * Queries spatial map candidates in SQL.
   * - In `GRID` mode (`!atMaxZoom` and > `MAX_MAP_PINS` pinned plans in view), uses a slim
   *   scalar projection and skips `activity_plus_ones` completely (~80% smaller payload).
   * - In `PINS` mode (<= `MAX_MAP_PINS` or `atMaxZoom` where up to 200 pins are allowed),
   *   loads full rows and current user's plus-ones strictly for matched IDs.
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

    const whereClause = and(...conditions);
    const atMaxZoom = resolveHexGridZoom(params.zoom) >= MAX_HEX_ZOOM;

    // Fast slim path when hex grid clustering is possible (!atMaxZoom and no free-text search)
    if (!atMaxZoom && !params.normalizedQuery) {
      const slimRows = await this.orm
        .select({
          id: activitiesTable.id,
          userId: activitiesTable.userId,
          category: activitiesTable.category,
          lat: activitiesTable.lat,
          lng: activitiesTable.lng,
          city: activitiesTable.city,
          scope: activitiesTable.scope,
          timeSlot: activitiesTable.timeSlot,
          plusOnesCount: activitiesTable.plusOnesCount,
          date: activitiesTable.date,
        })
        .from(activitiesTable)
        .where(whereClause);

      let pinnedInBounds = 0;
      for (const row of slimRows) {
        const lat = row.lat ?? undefined;
        const lng = row.lng ?? undefined;
        if (lat !== undefined && lng !== undefined && isWithinBounds(lat, lng, params.bounds)) {
          pinnedInBounds += 1;
        }
      }

      // Confirmed GRID mode: hex cells never use title/address/author/hasPlusOned
      if (pinnedInBounds > MAX_MAP_PINS) {
        const epoch = new Date(0);
        const activities: StoredActivity[] = slimRows.map((row) => {
          const lat = row.lat ?? undefined;
          const lng = row.lng ?? undefined;
          const city = row.city ?? undefined;
          const scope = (row.scope ?? undefined) as PlanScope | undefined;
          const timeSlot = (row.timeSlot ?? undefined) as TimeSlot | undefined;
          return {
            id: row.id,
            userId: row.userId,
            title: '',
            category: row.category as ActivityCategory,
            ...(lat !== undefined ? { lat } : {}),
            ...(lng !== undefined ? { lng } : {}),
            ...(city !== undefined ? { city } : {}),
            ...(scope !== undefined ? { scope } : {}),
            ...(timeSlot !== undefined ? { timeSlot } : {}),
            plusOnesCount: row.plusOnesCount,
            createdAt: epoch,
            date: row.date,
          };
        });
        return { activities, plusOnes: {} };
      }

      if (slimRows.length === 0) {
        return { activities: [], plusOnes: {} };
      }

      // Low-zoom PINS mode (<= 60): fetch full rows by PK in parallel with plus-ones
      const slimIds = slimRows.map((r) => r.id);
      const [fullRows, plusOneRows] = await Promise.all([
        this.orm.select().from(activitiesTable).where(inArray(activitiesTable.id, slimIds)),
        params.currentUserId !== undefined
          ? this.orm
              .select({ activityId: activityPlusOnesTable.activityId, userId: activityPlusOnesTable.userId })
              .from(activityPlusOnesTable)
              .where(
                and(
                  inArray(activityPlusOnesTable.activityId, slimIds),
                  eq(activityPlusOnesTable.userId, params.currentUserId),
                ),
              )
          : Promise.resolve([]),
      ]);

      const plusOnes: Record<string, number[]> = {};
      for (const row of plusOneRows) {
        const key = String(row.activityId);
        (plusOnes[key] ??= []).push(row.userId);
      }

      return { activities: fullRows.map((row) => mapActivityRow(row)), plusOnes };
    }

    // PINS mode (<= MAX_MAP_PINS, atMaxZoom allowing up to 200 pins, or active text search)
    const rows = await this.orm.select().from(activitiesTable).where(whereClause);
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

  /**
   * Returns active cities with tonight's plans ordered by plan volume,
   * snapping coordinates to each city's canonical member center (falling back to averaged pins).
   */
  async listActiveCities(userDate: string, limit = 12): Promise<RankedCityItem[]> {
    const rows = await this.orm
      .select({
        city: sql<string>`MIN(TRIM(${activitiesTable.city}))`,
        region: sql<string | undefined>`MAX(NULLIF(TRIM(${activitiesTable.region}), ''))`,
        country: sql<string | undefined>`MAX(NULLIF(TRIM(${activitiesTable.country}), ''))`,
        avgLat: sql<number | undefined>`AVG(${activitiesTable.lat})`,
        avgLng: sql<number | undefined>`AVG(${activitiesTable.lng})`,
        planCount: count(),
      })
      .from(activitiesTable)
      .where(
        and(
          eq(activitiesTable.scope, PlanScope.CITY),
          gte(activitiesTable.date, userDate),
          isNotNull(activitiesTable.city),
          sql`TRIM(${activitiesTable.city}) <> ''`,
        ),
      )
      .groupBy(
        sql`LOWER(TRIM(${activitiesTable.city}))`,
        sql`LOWER(TRIM(COALESCE(${activitiesTable.region}, '')))`,
        sql`LOWER(TRIM(COALESCE(${activitiesTable.country}, '')))`,
      )
      .orderBy(desc(count()))
      .limit(limit);

    const normalizedCityNames = Array.from(
      new Set(rows.map((row) => (row.city ?? '').trim().toLowerCase()).filter(Boolean)),
    );
    const canonicalByCityRegionCountry = new Map<
      string,
      { city: string; region: string; country: string; lat: number; lng: number }
    >();
    const canonicalByCityCountry = new Map<
      string,
      { city: string; region: string; country: string; lat: number; lng: number }
    >();
    const canonicalByCity = new Map<
      string,
      { city: string; region: string; country: string; lat: number; lng: number }
    >();

    if (normalizedCityNames.length > 0) {
      const cityKeyExpr = sql`LOWER(TRIM(${usersTable.city}))`;
      const regionKeyExpr = sql`LOWER(TRIM(${usersTable.cityRegion}))`;
      const countryKeyExpr = sql`LOWER(TRIM(${usersTable.cityCountry}))`;

      const userCityRows = await this.orm
        .selectDistinctOn([cityKeyExpr, regionKeyExpr, countryKeyExpr], {
          city: usersTable.city,
          cityRegion: usersTable.cityRegion,
          cityCountry: usersTable.cityCountry,
          cityLat: usersTable.cityLat,
          cityLng: usersTable.cityLng,
        })
        .from(usersTable)
        .where(and(isNull(usersTable.deletedAt), inArray(cityKeyExpr, normalizedCityNames)))
        .orderBy(cityKeyExpr, regionKeyExpr, countryKeyExpr, asc(usersTable.id));

      for (const userRow of userCityRows) {
        const cleanCity = userRow.city.trim();
        const cleanRegion = userRow.cityRegion.trim() || cleanCity;
        const cleanCountry = userRow.cityCountry.trim();
        if (!cleanCity || !Number.isFinite(userRow.cityLat) || !Number.isFinite(userRow.cityLng)) {
          continue;
        }
        const entry = {
          city: cleanCity,
          region: cleanRegion,
          country: cleanCountry,
          lat: userRow.cityLat,
          lng: userRow.cityLng,
        };
        const cityKey = cleanCity.toLowerCase();
        const regionKey = cleanRegion.toLowerCase();
        const countryKey = cleanCountry.toLowerCase();
        const fullKey = `${cityKey}|${regionKey}|${countryKey}`;
        const cityCountryKey = `${cityKey}|${countryKey}`;
        if (!canonicalByCityRegionCountry.has(fullKey)) {
          canonicalByCityRegionCountry.set(fullKey, entry);
        }
        if (!canonicalByCityCountry.has(cityCountryKey)) {
          canonicalByCityCountry.set(cityCountryKey, entry);
        }
        if (!canonicalByCity.has(cityKey)) {
          canonicalByCity.set(cityKey, entry);
        }
      }
    }

    return rows
      .map((row): RankedCityItem | undefined => {
        const rawCity = (row.city ?? '').trim();
        if (!rawCity) {
          return undefined;
        }
        const rawRegion = (row.region ?? '').trim();
        const rawCountry = (row.country ?? '').trim();
        const cityKey = rawCity.toLowerCase();
        const regionKey = rawRegion.toLowerCase();
        const countryKey = rawCountry.toLowerCase();
        const canonical =
          (rawRegion ? canonicalByCityRegionCountry.get(`${cityKey}|${regionKey}|${countryKey}`) : undefined) ??
          (!rawRegion && rawCountry ? canonicalByCityCountry.get(`${cityKey}|${countryKey}`) : undefined) ??
          (!rawRegion && !rawCountry ? canonicalByCity.get(cityKey) : undefined);

        const city = canonical?.city ?? rawCity;
        const region = canonical?.region ?? ((row.region ?? '').trim() || city);
        const country = canonical?.country ?? rawCountry;
        const rawLat = canonical?.lat ?? row.avgLat ?? undefined;
        const rawLng = canonical?.lng ?? row.avgLng ?? undefined;
        const lat = rawLat !== undefined ? Number(rawLat) : undefined;
        const lng = rawLng !== undefined ? Number(rawLng) : undefined;
        if (lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng)) {
          return undefined;
        }
        const displayName = formatCityDisplayName(city, region, country);
        return {
          city,
          region,
          country,
          displayName,
          lat,
          lng,
          planCount: Number(row.planCount),
        };
      })
      .filter((item): item is RankedCityItem => item !== undefined);
  }
}
