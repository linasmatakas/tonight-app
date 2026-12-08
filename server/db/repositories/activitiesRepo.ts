import { and, count, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm';
import { AvatarColor, type User } from '#shared/types';
import { stringToDate } from '#shared/utils/date';
import { isActivityExpired } from '#shared/utils/tonightCycle';
import type { StoredActivity } from '../../types';
import { mapActivityRow, mapUserRow, type DrizzleDb, type QueryExecutor } from '../client';
import { activitiesTable, activityPlusOnesTable, userSlotsTable, usersTable } from '../schema';
import {
  TONIGHT_SLOTS,
  type ActivitiesSnapshotBundle,
  type ActivityDetailBundle,
  type ActivityStatsCounts,
  type AddOrJoinActivityOutcome,
  type CreateActivityInput,
  type DeleteActivityOutcome,
  type TogglePlusOneOutcome,
  type TonightSlotActivity,
} from '../storeTypes';

export class ActivitiesRepository {
  constructor(private readonly orm: DrizzleDb) {}

  private async countUserTodayActivities(tx: QueryExecutor, userId: number, userDate: string): Promise<number> {
    const [authored, plusOned] = await Promise.all([
      tx
        .select({ id: activitiesTable.id })
        .from(activitiesTable)
        .where(and(eq(activitiesTable.date, userDate), eq(activitiesTable.userId, userId))),
      tx
        .select({ id: activitiesTable.id })
        .from(activityPlusOnesTable)
        .innerJoin(activitiesTable, eq(activityPlusOnesTable.activityId, activitiesTable.id))
        .where(and(eq(activitiesTable.date, userDate), eq(activityPlusOnesTable.userId, userId))),
    ]);

    const uniqueIds = new Set<number>();
    for (const row of authored) {
      uniqueIds.add(row.id);
    }
    for (const row of plusOned) {
      uniqueIds.add(row.id);
    }
    return uniqueIds.size;
  }

  private async assignSlotInTx(
    tx: QueryExecutor,
    userId: number,
    userDate: string,
    activityId: number,
    preferredSlot?: number,
  ): Promise<number | undefined> {
    const existingRows = await tx
      .select()
      .from(userSlotsTable)
      .where(and(eq(userSlotsTable.userId, userId), eq(userSlotsTable.date, userDate)));

    const alreadyAssigned = existingRows.find((r) => r.activityId === activityId);
    if (alreadyAssigned) {
      return alreadyAssigned.slot;
    }

    const occupied = new Set(existingRows.map((r) => r.slot));
    const target =
      preferredSlot !== undefined && !occupied.has(preferredSlot)
        ? preferredSlot
        : TONIGHT_SLOTS.find((s) => !occupied.has(s));

    if (target !== undefined) {
      await tx
        .insert(userSlotsTable)
        .values({ userId, date: userDate, slot: target, activityId })
        .onConflictDoUpdate({
          target: [userSlotsTable.userId, userSlotsTable.date, userSlotsTable.slot],
          set: { activityId },
        });
    }
    return target;
  }

  private async buildAuthorTransferPatch(
    tx: QueryExecutor,
    activity: StoredActivity,
    leavingUserId: number,
    remainingPlanners: number[],
  ): Promise<{
    userId: number;
    usedAlias?: boolean;
    anonymousAuthor?: StoredActivity['anonymousAuthor'];
  }> {
    if (activity.userId !== leavingUserId) {
      return {
        userId: activity.userId,
        usedAlias: activity.usedAlias,
        anonymousAuthor: activity.anonymousAuthor,
      };
    }

    const nextAuthorId = remainingPlanners[0];
    const [nextAuthorRow] = await tx.select().from(usersTable).where(eq(usersTable.id, nextAuthorId)).limit(1);
    if (!nextAuthorRow) {
      return {
        userId: nextAuthorId,
        usedAlias: activity.usedAlias,
        anonymousAuthor: activity.anonymousAuthor,
      };
    }

    const nextAuthorUser = mapUserRow(nextAuthorRow);
    const useAlias = nextAuthorUser.useAlias !== false;
    const authorDisplay = useAlias
      ? nextAuthorUser.anonymousAlias || 'Anonymous Night Owl'
      : nextAuthorUser.displayName || nextAuthorUser.email.split('@')[0];

    return {
      userId: nextAuthorId,
      usedAlias: useAlias,
      anonymousAuthor: {
        alias: authorDisplay,
        avatarColor: nextAuthorUser.avatarColor || AvatarColor.VIOLET,
        badgeIcon: activity.anonymousAuthor?.badgeIcon || 'Sparkles',
      },
    };
  }

  async listBundle(): Promise<ActivitiesSnapshotBundle> {
    const [activityRows, plusOneRows, userRows] = await Promise.all([
      this.orm.select().from(activitiesTable),
      this.orm.select().from(activityPlusOnesTable),
      this.orm.select().from(usersTable),
    ]);

    const activities = activityRows.map((row) => mapActivityRow(row));
    const plusOnes: Record<string, number[]> = {};
    for (const row of plusOneRows) {
      const key = String(row.activityId);
      (plusOnes[key] ??= []).push(row.userId);
    }

    const usersById = new Map<number, User>();
    for (const row of userRows) {
      usersById.set(row.id, mapUserRow(row));
    }

    return { activities, plusOnes, usersById };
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

  async moveTonightSlot(
    userId: number,
    userDate: string,
    fromSlot: number,
    toSlot: number,
  ): Promise<TonightSlotActivity[]> {
    if (fromSlot !== toSlot) {
      await this.orm.transaction(async (tx) => {
        const slotRows = await tx
          .select()
          .from(userSlotsTable)
          .where(
            and(
              eq(userSlotsTable.userId, userId),
              eq(userSlotsTable.date, userDate),
              inArray(userSlotsTable.slot, [fromSlot, toSlot]),
            ),
          );

        const fromRow = slotRows.find((r) => r.slot === fromSlot);
        if (!fromRow) {
          return;
        }
        const toRow = slotRows.find((r) => r.slot === toSlot);

        await tx
          .delete(userSlotsTable)
          .where(
            and(
              eq(userSlotsTable.userId, userId),
              eq(userSlotsTable.date, userDate),
              inArray(userSlotsTable.slot, [fromSlot, toSlot]),
            ),
          );

        const nextRows = [{ userId, date: userDate, slot: toSlot, activityId: fromRow.activityId }];
        if (toRow) {
          nextRows.push({ userId, date: userDate, slot: fromSlot, activityId: toRow.activityId });
        }
        await tx.insert(userSlotsTable).values(nextRows);
      });
    }

    return await this.getUserTonightSlots(userId, userDate);
  }

  async addOrJoin(params: {
    user: User;
    input: CreateActivityInput;
    userTonightDate: string;
    preferredSlot?: number;
  }): Promise<AddOrJoinActivityOutcome> {
    const { user, input, userTonightDate, preferredSlot } = params;
    const normalizedTitle = input.title.trim().toLowerCase();
    const targetCity = input.city?.trim().toLowerCase();

    return await this.orm.transaction(async (tx) => {
      const currentCount = await this.countUserTodayActivities(tx, user.id, userTonightDate);

      const cityFilter = targetCity
        ? sql`LOWER(${activitiesTable.city}) = ${targetCity}`
        : isNull(activitiesTable.city);

      const [existingRow] = await tx
        .select()
        .from(activitiesTable)
        .where(
          and(
            eq(activitiesTable.date, input.date),
            cityFilter,
            sql`LOWER(TRIM(${activitiesTable.title})) = ${normalizedTitle}`,
          ),
        )
        .limit(1);

      if (existingRow) {
        const existingActivity = mapActivityRow(existingRow);
        const [plusOneRows, authorRows] = await Promise.all([
          tx
            .select({ userId: activityPlusOnesTable.userId })
            .from(activityPlusOnesTable)
            .where(eq(activityPlusOnesTable.activityId, existingActivity.id)),
          tx.select().from(usersTable).where(eq(usersTable.id, existingActivity.userId)).limit(1),
        ]);

        const plusOneUserIds = plusOneRows.map((r) => r.userId);
        const authorUser = authorRows[0] ? mapUserRow(authorRows[0]) : undefined;
        const isAlreadyDoing = plusOneUserIds.includes(user.id) || existingActivity.userId === user.id;

        if (isAlreadyDoing) {
          const slot = await this.assignSlotInTx(tx, user.id, userTonightDate, existingActivity.id);
          return {
            kind: 'already_joined',
            activity: existingActivity,
            plusOneUserIds,
            authorUser,
            slot,
            currentCount,
          };
        }

        if (currentCount >= 3) {
          return { kind: 'limit_reached' };
        }

        const plannerSet = new Set<number>(plusOneUserIds);
        const rowsToInsert: Array<{ activityId: number; userId: number }> = [];
        if (existingActivity.userId && !plannerSet.has(existingActivity.userId)) {
          plannerSet.add(existingActivity.userId);
          rowsToInsert.push({ activityId: existingActivity.id, userId: existingActivity.userId });
        }
        if (!plannerSet.has(user.id)) {
          plannerSet.add(user.id);
          rowsToInsert.push({ activityId: existingActivity.id, userId: user.id });
        }

        if (rowsToInsert.length > 0) {
          await tx.insert(activityPlusOnesTable).values(rowsToInsert).onConflictDoNothing();
        }

        const nextPlusOnesCount = plannerSet.size;
        const [updatedRow] = await tx
          .update(activitiesTable)
          .set({ plusOnesCount: nextPlusOnesCount })
          .where(eq(activitiesTable.id, existingActivity.id))
          .returning();

        const slot = await this.assignSlotInTx(tx, user.id, userTonightDate, existingActivity.id, preferredSlot);

        return {
          kind: 'joined',
          activity: mapActivityRow(updatedRow),
          plusOneUserIds: Array.from(plannerSet),
          authorUser,
          slot,
          currentCount: currentCount + 1,
        };
      }

      if (currentCount >= 3) {
        return { kind: 'limit_reached' };
      }

      const [insertedRow] = await tx
        .insert(activitiesTable)
        .values({
          userId: input.userId,
          title: input.title,
          category: input.category,
          venueOrPlace: input.venueOrPlace,
          venueAddress: input.venueAddress,
          lat: input.lat,
          lng: input.lng,
          city: input.city,
          region: input.region,
          country: input.country,
          scope: input.scope,
          timeSlot: input.timeSlot,
          vibe: input.vibe,
          plusOnesCount: 1,
          usedAlias: input.usedAlias,
          anonymousAuthor: input.anonymousAuthor,
          createdAt: input.createdAt,
          date: input.date,
        })
        .returning();

      await tx.insert(activityPlusOnesTable).values({ activityId: insertedRow.id, userId: user.id });
      const slot = await this.assignSlotInTx(tx, user.id, userTonightDate, insertedRow.id, preferredSlot);

      return {
        kind: 'created',
        activity: mapActivityRow(insertedRow),
        plusOneUserIds: [user.id],
        authorUser: user,
        slot,
        currentCount: currentCount + 1,
      };
    });
  }

  async togglePlusOne(params: {
    activityId: number;
    user: User;
    userTonightDate: string;
    referenceDate: Date;
  }): Promise<TogglePlusOneOutcome> {
    const { activityId, user, userTonightDate, referenceDate } = params;

    return await this.orm.transaction(async (tx) => {
      const [activityRow] = await tx.select().from(activitiesTable).where(eq(activitiesTable.id, activityId)).limit(1);

      if (!activityRow) {
        return { kind: 'not_found' };
      }

      const activity = mapActivityRow(activityRow);
      if (isActivityExpired(stringToDate(activity.date, true), referenceDate)) {
        return { kind: 'expired' };
      }

      const plusOneRows = await tx
        .select({ userId: activityPlusOnesTable.userId })
        .from(activityPlusOnesTable)
        .where(eq(activityPlusOnesTable.activityId, activity.id));

      const planners = plusOneRows.map((r) => r.userId);
      if (activity.userId && !planners.includes(activity.userId)) {
        planners.unshift(activity.userId);
        await tx
          .insert(activityPlusOnesTable)
          .values({ activityId: activity.id, userId: activity.userId })
          .onConflictDoNothing();
      }

      const isAlreadyIn = planners.includes(user.id);
      let hasPlusOned: boolean;
      let assignedSlot: number | undefined;
      let nextPlusOnesCount = activity.plusOnesCount;

      if (isAlreadyIn) {
        const remainingPlanners = planners.filter((uid) => uid !== user.id);
        if (remainingPlanners.length > 0) {
          await tx
            .delete(activityPlusOnesTable)
            .where(and(eq(activityPlusOnesTable.activityId, activity.id), eq(activityPlusOnesTable.userId, user.id)));

          const authorPatch = await this.buildAuthorTransferPatch(tx, activity, user.id, remainingPlanners);
          nextPlusOnesCount = remainingPlanners.length;

          await tx
            .update(activitiesTable)
            .set({
              plusOnesCount: nextPlusOnesCount,
              userId: authorPatch.userId,
              usedAlias: authorPatch.usedAlias,
              anonymousAuthor: authorPatch.anonymousAuthor,
            })
            .where(eq(activitiesTable.id, activity.id));

          await tx
            .delete(userSlotsTable)
            .where(
              and(
                eq(userSlotsTable.userId, user.id),
                eq(userSlotsTable.date, activity.date),
                eq(userSlotsTable.activityId, activity.id),
              ),
            );
        } else {
          await tx.delete(activitiesTable).where(eq(activitiesTable.id, activity.id));
          nextPlusOnesCount = 0;
        }
        hasPlusOned = false;
      } else {
        const currentCount = await this.countUserTodayActivities(tx, user.id, userTonightDate);
        if (currentCount >= 3) {
          return { kind: 'limit_reached' };
        }

        await tx
          .insert(activityPlusOnesTable)
          .values({ activityId: activity.id, userId: user.id })
          .onConflictDoNothing();

        nextPlusOnesCount = planners.length + 1;
        await tx
          .update(activitiesTable)
          .set({ plusOnesCount: nextPlusOnesCount })
          .where(eq(activitiesTable.id, activity.id));

        assignedSlot = await this.assignSlotInTx(tx, user.id, activity.date, activity.id);
        hasPlusOned = true;
      }

      const updatedCount = await this.countUserTodayActivities(tx, user.id, userTonightDate);
      return {
        kind: 'updated',
        id: activity.id,
        plusOnesCount: nextPlusOnesCount,
        hasPlusOned,
        slot: assignedSlot,
        currentCount: updatedCount,
      };
    });
  }

  async deleteOrLeave(params: { activityId: number; user: User; referenceDate: Date }): Promise<DeleteActivityOutcome> {
    const { activityId, user, referenceDate } = params;

    return await this.orm.transaction(async (tx) => {
      const [activityRow] = await tx.select().from(activitiesTable).where(eq(activitiesTable.id, activityId)).limit(1);

      if (!activityRow) {
        return { kind: 'not_found' };
      }

      const activity = mapActivityRow(activityRow);
      if (isActivityExpired(stringToDate(activity.date, true), referenceDate)) {
        return { kind: 'expired' };
      }

      const plusOneRows = await tx
        .select({ userId: activityPlusOnesTable.userId })
        .from(activityPlusOnesTable)
        .where(eq(activityPlusOnesTable.activityId, activity.id));

      const currentPlanners = new Set<number>(plusOneRows.map((r) => r.userId));
      if (activity.userId) {
        currentPlanners.add(activity.userId);
      }

      if (!currentPlanners.has(user.id)) {
        return { kind: 'forbidden' };
      }

      currentPlanners.delete(user.id);
      const remainingPlanners = Array.from(currentPlanners);

      if (remainingPlanners.length > 0) {
        await tx
          .delete(activityPlusOnesTable)
          .where(and(eq(activityPlusOnesTable.activityId, activity.id), eq(activityPlusOnesTable.userId, user.id)));

        const authorPatch = await this.buildAuthorTransferPatch(tx, activity, user.id, remainingPlanners);

        await tx
          .update(activitiesTable)
          .set({
            plusOnesCount: remainingPlanners.length,
            userId: authorPatch.userId,
            usedAlias: authorPatch.usedAlias,
            anonymousAuthor: authorPatch.anonymousAuthor,
          })
          .where(eq(activitiesTable.id, activity.id));

        await tx
          .delete(userSlotsTable)
          .where(
            and(
              eq(userSlotsTable.userId, user.id),
              eq(userSlotsTable.date, activity.date),
              eq(userSlotsTable.activityId, activity.id),
            ),
          );

        return { kind: 'freed', remainingCount: remainingPlanners.length };
      }

      await tx.delete(activitiesTable).where(eq(activitiesTable.id, activity.id));
      return { kind: 'deleted', deletedId: activity.id };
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
