import path from 'node:path';
import { Pool } from '@neondatabase/serverless';
import { and, count, eq, ilike, inArray, isNull, lte, notInArray, or, sql } from 'drizzle-orm';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import { StorageMode } from '#shared/schemas/system';
import {
  AvatarColor,
  type ActivityCategory,
  type ActivityVibe,
  type NotificationPreferences,
  type PlanScope,
  type TimeSlot,
  type User,
} from '#shared/types';
import { stringToDate } from '#shared/utils/date';
import { tryAsync } from '#shared/utils/result';
import { isActivityExpired } from '#shared/utils/tonightCycle';
import type { DbSchema, SessionRecord, StoredActivity } from '../types';
import { activitiesTable, activityPlusOnesTable, sessionsTable, userSlotsTable, usersTable } from './schema';
import {
  TONIGHT_SLOTS,
  type ActivitiesSnapshotBundle,
  type ActivityDetailBundle,
  type ActivityStatsCounts,
  type AddOrJoinActivityOutcome,
  type CreateActivityInput,
  type CreateUserInput,
  type DeleteActivityOutcome,
  type PersistenceStore,
  type TogglePlusOneOutcome,
  type TonightSlotActivity,
  type UpdateUserProfilePatch,
} from './storeTypes';

const MIGRATIONS_FOLDER = path.join(process.cwd(), 'drizzle');
const UPSERT_BATCH_SIZE = 200;

const DB_SCHEMA = {
  usersTable,
  activitiesTable,
  activityPlusOnesTable,
  userSlotsTable,
  sessionsTable,
};

type DrizzleDb = NeonDatabase<typeof DB_SCHEMA>;
type DrizzleTx = Parameters<Parameters<DrizzleDb['transaction']>[0]>[0];
type QueryExecutor = DrizzleDb | DrizzleTx;
type UserRow = typeof usersTable.$inferSelect;
type ActivityRow = typeof activitiesTable.$inferSelect;

function createDrizzlePool(connectionString: string): { pool: Pool; orm: DrizzleDb } {
  const pool = new Pool({ connectionString });
  const orm = drizzle(pool, { schema: DB_SCHEMA });
  return { pool, orm };
}

function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function mapUserRow(row: UserRow, normalizeColor: (val: unknown) => AvatarColor): User {
  const displayName = row.displayName ?? undefined;
  const isEmailVerified = row.isEmailVerified ?? undefined;
  const city = row.city ?? undefined;
  const notificationSettings = row.notificationSettings ?? undefined;

  return {
    id: row.id,
    email: row.email,
    ...(displayName !== undefined ? { displayName } : {}),
    anonymousAlias: row.anonymousAlias,
    useAlias: row.useAlias,
    isGuest: row.isGuest,
    ...(isEmailVerified !== undefined ? { isEmailVerified } : {}),
    avatarColor: normalizeColor(row.avatarColor),
    ...(city !== undefined ? { city } : {}),
    notificationsEnabled: row.notificationsEnabled,
    ...(notificationSettings !== undefined ? { notificationSettings } : {}),
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
  };
}

function mapActivityRow(row: ActivityRow, normalizeColor: (val: unknown) => AvatarColor): StoredActivity {
  const venueOrPlace = row.venueOrPlace ?? undefined;
  const venueAddress = row.venueAddress ?? undefined;
  const lat = row.lat ?? undefined;
  const lng = row.lng ?? undefined;
  const city = row.city ?? undefined;
  const region = row.region ?? undefined;
  const country = row.country ?? undefined;
  const scope = (row.scope ?? undefined) as PlanScope | undefined;
  const timeSlot = (row.timeSlot ?? undefined) as TimeSlot | undefined;
  const vibe = (row.vibe ?? undefined) as ActivityVibe | undefined;
  const usedAlias = row.usedAlias ?? undefined;
  const anonymousAuthor = row.anonymousAuthor ?? undefined;

  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    category: row.category as ActivityCategory,
    ...(venueOrPlace !== undefined ? { venueOrPlace } : {}),
    ...(venueAddress !== undefined ? { venueAddress } : {}),
    ...(lat !== undefined ? { lat } : {}),
    ...(lng !== undefined ? { lng } : {}),
    ...(city !== undefined ? { city } : {}),
    ...(region !== undefined ? { region } : {}),
    ...(country !== undefined ? { country } : {}),
    ...(scope !== undefined ? { scope } : {}),
    ...(timeSlot !== undefined ? { timeSlot } : {}),
    ...(vibe !== undefined ? { vibe } : {}),
    plusOnesCount: row.plusOnesCount,
    ...(usedAlias !== undefined ? { usedAlias } : {}),
    ...(anonymousAuthor !== undefined
      ? {
          anonymousAuthor: {
            ...anonymousAuthor,
            avatarColor: normalizeColor(anonymousAuthor.avatarColor),
          },
        }
      : {}),
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
    date: row.date,
  };
}

/**
 * Synchronizes PostgreSQL `IDENTITY` sequences for `users.id` and `activities.id`
 * to `MAX(id) + 1` so subsequent auto-generated IDs never collide with seeded rows.
 */
async function syncIdentitySequences(executor: QueryExecutor): Promise<void> {
  await executor.execute(
    sql`SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM "users"), 0) + 1, false)`,
  );
  await executor.execute(
    sql`SELECT setval(pg_get_serial_sequence('activities', 'id'), COALESCE((SELECT MAX(id) FROM "activities"), 0) + 1, false)`,
  );
}

/**
 * Applies any pending versioned SQL migrations from `drizzle/` using Drizzle's migrator.
 */
export async function runPostgresMigrations(connectionString: string): Promise<void> {
  const { pool, orm } = createDrizzlePool(connectionString);
  try {
    await migrate(orm, { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await pool.end();
  }
}

/**
 * Seeds a PostgreSQL database from a `DbSchema` snapshot (used by `bun run db:seed`),
 * then synchronizes the `IDENTITY` sequences to `MAX(id) + 1`.
 */
export async function seedPostgresFromSnapshot(connectionString: string, snapshot: DbSchema): Promise<void> {
  const { pool, orm } = createDrizzlePool(connectionString);
  try {
    await orm.transaction(async (tx) => {
      const validUserIds = new Set<number>();
      const userValues = snapshot.users.map((u) => {
        validUserIds.add(u.id);
        return {
          id: u.id,
          email: u.email,
          displayName: u.displayName,
          anonymousAlias: u.anonymousAlias,
          useAlias: u.useAlias,
          isGuest: u.isGuest,
          isEmailVerified: u.isEmailVerified,
          avatarColor: u.avatarColor,
          city: u.city,
          passwordHash: snapshot.passwords[String(u.id)] ?? '',
          notificationsEnabled: u.notificationsEnabled,
          notificationSettings: u.notificationSettings,
          createdAt: u.createdAt instanceof Date ? u.createdAt : new Date(u.createdAt),
        };
      });

      for (const batch of chunkArray(userValues, UPSERT_BATCH_SIZE)) {
        await tx
          .insert(usersTable)
          .values(batch)
          .onConflictDoUpdate({
            target: usersTable.id,
            set: {
              email: sql`excluded.email`,
              displayName: sql`excluded.display_name`,
              anonymousAlias: sql`excluded.anonymous_alias`,
              useAlias: sql`excluded.use_alias`,
              isGuest: sql`excluded.is_guest`,
              isEmailVerified: sql`excluded.is_email_verified`,
              avatarColor: sql`excluded.avatar_color`,
              city: sql`excluded.city`,
              passwordHash: sql`excluded.password_hash`,
              notificationsEnabled: sql`excluded.notifications_enabled`,
              notificationSettings: sql`excluded.notification_settings`,
            },
          });
      }

      const validActivityIds = new Set<number>();
      const activityValues = snapshot.activities
        .filter((a) => validUserIds.has(a.userId))
        .map((a) => {
          validActivityIds.add(a.id);
          return {
            id: a.id,
            userId: a.userId,
            title: a.title,
            category: a.category,
            venueOrPlace: a.venueOrPlace,
            venueAddress: a.venueAddress,
            lat: a.lat,
            lng: a.lng,
            city: a.city,
            region: a.region,
            country: a.country,
            scope: a.scope,
            timeSlot: a.timeSlot,
            vibe: a.vibe,
            plusOnesCount: a.plusOnesCount,
            usedAlias: a.usedAlias,
            anonymousAuthor: a.anonymousAuthor,
            createdAt: a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt),
            date: a.date,
          };
        });

      for (const batch of chunkArray(activityValues, UPSERT_BATCH_SIZE)) {
        await tx
          .insert(activitiesTable)
          .values(batch)
          .onConflictDoUpdate({
            target: activitiesTable.id,
            set: {
              title: sql`excluded.title`,
              category: sql`excluded.category`,
              venueOrPlace: sql`excluded.venue_or_place`,
              venueAddress: sql`excluded.venue_address`,
              lat: sql`excluded.lat`,
              lng: sql`excluded.lng`,
              city: sql`excluded.city`,
              region: sql`excluded.region`,
              country: sql`excluded.country`,
              scope: sql`excluded.scope`,
              timeSlot: sql`excluded.time_slot`,
              vibe: sql`excluded.vibe`,
              plusOnesCount: sql`excluded.plus_ones_count`,
              usedAlias: sql`excluded.used_alias`,
              anonymousAuthor: sql`excluded.anonymous_author`,
              date: sql`excluded.date`,
            },
          });
      }

      const activityIdList = Array.from(validActivityIds);
      if (activityIdList.length > 0) {
        await tx.delete(activitiesTable).where(notInArray(activitiesTable.id, activityIdList));
      } else {
        await tx.delete(activitiesTable);
      }

      await tx.delete(activityPlusOnesTable);
      const plusOneValues: Array<{ activityId: number; userId: number }> = [];
      for (const [actIdStr, userIds] of Object.entries(snapshot.plusOnes)) {
        const activityId = Number(actIdStr);
        if (!validActivityIds.has(activityId)) {
          continue;
        }
        const seenUsers = new Set<number>();
        for (const userId of userIds) {
          if (validUserIds.has(userId) && !seenUsers.has(userId)) {
            seenUsers.add(userId);
            plusOneValues.push({ activityId, userId });
          }
        }
      }
      for (const batch of chunkArray(plusOneValues, UPSERT_BATCH_SIZE)) {
        await tx.insert(activityPlusOnesTable).values(batch).onConflictDoNothing();
      }

      await tx.delete(userSlotsTable);
      const slotValues: Array<{ userId: number; date: string; slot: number; activityId: number }> = [];
      for (const [userDateKey, slots] of Object.entries(snapshot.userSlots)) {
        const colonIdx = userDateKey.indexOf(':');
        if (colonIdx <= 0) {
          continue;
        }
        const userId = Number(userDateKey.slice(0, colonIdx));
        const date = userDateKey.slice(colonIdx + 1);
        if (!validUserIds.has(userId) || !date) {
          continue;
        }
        for (const [slotStr, activityId] of Object.entries(slots)) {
          const slot = Number(slotStr);
          if (Number.isInteger(slot) && slot >= 1 && slot <= 3 && validActivityIds.has(activityId)) {
            slotValues.push({ userId, date, slot, activityId });
          }
        }
      }
      for (const batch of chunkArray(slotValues, UPSERT_BATCH_SIZE)) {
        await tx.insert(userSlotsTable).values(batch).onConflictDoNothing();
      }

      await tx.delete(sessionsTable);
      const now = Date.now();
      const sessionValues = Object.entries(snapshot.tokens)
        .filter(([, rec]) => validUserIds.has(rec.userId) && rec.expiresAt > now)
        .map(([token, rec]) => ({
          token,
          userId: rec.userId,
          createdAt: rec.createdAt,
          expiresAt: rec.expiresAt,
          lastUsedAt: rec.lastUsedAt,
        }));
      for (const batch of chunkArray(sessionValues, UPSERT_BATCH_SIZE)) {
        await tx.insert(sessionsTable).values(batch).onConflictDoNothing();
      }

      await syncIdentitySequences(tx);
    });
  } finally {
    await pool.end();
  }
}

/**
 * Direct per-endpoint PostgreSQL persistence store backed by Drizzle ORM and Neon Pool.
 * Every multi-statement mutation executes inside an atomic PostgreSQL transaction.
 */
export class PostgresPersistenceStore implements PersistenceStore {
  public readonly mode = StorageMode.POSTGRES;

  constructor(
    private readonly orm: DrizzleDb,
    private readonly normalizeColor: (val: unknown) => AvatarColor,
    private readonly closePool: () => Promise<void>,
  ) {}

  async ping(): Promise<boolean> {
    const result = await tryAsync(async () => {
      await this.orm.execute(sql`SELECT 1`);
      return true;
    });
    return result.ok && result.data === true;
  }

  async close(): Promise<void> {
    await this.closePool();
  }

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

    const nextAuthorUser = mapUserRow(nextAuthorRow, this.normalizeColor);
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

  async listUsers(): Promise<User[]> {
    const rows = await this.orm.select().from(usersTable);
    return rows.map((row) => mapUserRow(row, this.normalizeColor));
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    const cleanEmail = email.trim().toLowerCase();
    const [row] = await this.orm
      .select()
      .from(usersTable)
      .where(sql`LOWER(${usersTable.email}) = ${cleanEmail}`)
      .limit(1);
    return row ? mapUserRow(row, this.normalizeColor) : undefined;
  }

  async findUserById(userId: number): Promise<User | undefined> {
    const [row] = await this.orm.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    return row ? mapUserRow(row, this.normalizeColor) : undefined;
  }

  async getPasswordHash(userId: number): Promise<string | undefined> {
    const [row] = await this.orm
      .select({ passwordHash: usersTable.passwordHash })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    return row?.passwordHash || undefined;
  }

  async createUser(input: CreateUserInput, passwordHash: string): Promise<User> {
    const [inserted] = await this.orm
      .insert(usersTable)
      .values({
        email: input.email,
        displayName: input.displayName,
        anonymousAlias: input.anonymousAlias,
        useAlias: input.useAlias,
        isGuest: input.isGuest,
        isEmailVerified: input.isEmailVerified,
        avatarColor: input.avatarColor,
        city: input.city,
        passwordHash,
        notificationsEnabled: input.notificationsEnabled,
        createdAt: input.createdAt,
      })
      .returning();

    return mapUserRow(inserted, this.normalizeColor);
  }

  async updateUserProfile(userId: number, patch: UpdateUserProfilePatch): Promise<User | undefined> {
    return await this.orm.transaction(async (tx) => {
      const [existing] = await tx.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
      if (!existing) {
        return undefined;
      }

      const nextAvatarColor = patch.avatarColor ?? this.normalizeColor(existing.avatarColor);
      const [updated] = await tx
        .update(usersTable)
        .set({
          ...(patch.clearDisplayName
            ? { displayName: sql`NULL` }
            : patch.displayName !== undefined
              ? { displayName: patch.displayName }
              : {}),
          ...(patch.anonymousAlias !== undefined ? { anonymousAlias: patch.anonymousAlias } : {}),
          ...(patch.useAlias !== undefined ? { useAlias: patch.useAlias } : {}),
          ...(patch.avatarColor !== undefined ? { avatarColor: patch.avatarColor } : {}),
          ...(patch.city !== undefined ? { city: patch.city } : {}),
        })
        .where(eq(usersTable.id, userId))
        .returning();

      if (patch.syncDisplayNameOnActivities !== undefined) {
        const nonAliasActs = await tx
          .select()
          .from(activitiesTable)
          .where(and(eq(activitiesTable.userId, userId), eq(activitiesTable.usedAlias, false)));

        for (const act of nonAliasActs) {
          const currentAuthor = act.anonymousAuthor ?? undefined;
          const nextAuthor = currentAuthor
            ? { ...currentAuthor, alias: patch.syncDisplayNameOnActivities }
            : {
                alias: patch.syncDisplayNameOnActivities,
                avatarColor: nextAvatarColor,
                badgeIcon: 'Sparkles',
              };
          await tx.update(activitiesTable).set({ anonymousAuthor: nextAuthor }).where(eq(activitiesTable.id, act.id));
        }
      }

      return updated ? mapUserRow(updated, this.normalizeColor) : undefined;
    });
  }

  async updateUserNotifications(
    userId: number,
    enabled: boolean,
    settings: NotificationPreferences | undefined,
  ): Promise<User | undefined> {
    const [updated] = await this.orm
      .update(usersTable)
      .set({
        notificationsEnabled: enabled,
        notificationSettings: settings !== undefined ? settings : sql`NULL`,
      })
      .where(eq(usersTable.id, userId))
      .returning();

    return updated ? mapUserRow(updated, this.normalizeColor) : undefined;
  }

  async createSession(token: string, record: SessionRecord): Promise<void> {
    await this.orm.insert(sessionsTable).values({
      token,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      lastUsedAt: record.lastUsedAt,
    });
  }

  async getSessionWithUser(token: string): Promise<{ session: SessionRecord; user: User } | undefined> {
    const [row] = await this.orm
      .select({
        session: sessionsTable,
        user: usersTable,
      })
      .from(sessionsTable)
      .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
      .where(eq(sessionsTable.token, token))
      .limit(1);

    if (!row) {
      return undefined;
    }

    return {
      session: {
        userId: row.session.userId,
        createdAt: row.session.createdAt,
        expiresAt: row.session.expiresAt,
        lastUsedAt: row.session.lastUsedAt,
      },
      user: mapUserRow(row.user, this.normalizeColor),
    };
  }

  async touchSession(token: string, lastUsedAt: number, expiresAt: number): Promise<void> {
    await this.orm.update(sessionsTable).set({ lastUsedAt, expiresAt }).where(eq(sessionsTable.token, token));
  }

  async deleteSession(token: string): Promise<boolean> {
    const deleted = await this.orm
      .delete(sessionsTable)
      .where(eq(sessionsTable.token, token))
      .returning({ token: sessionsTable.token });
    return deleted.length > 0;
  }

  async pruneExpiredSessions(now: number): Promise<void> {
    await this.orm.delete(sessionsTable).where(lte(sessionsTable.expiresAt, now));
  }

  async listActivitiesBundle(): Promise<ActivitiesSnapshotBundle> {
    const [activityRows, plusOneRows, userRows] = await Promise.all([
      this.orm.select().from(activitiesTable),
      this.orm.select().from(activityPlusOnesTable),
      this.orm.select().from(usersTable),
    ]);

    const activities = activityRows.map((row) => mapActivityRow(row, this.normalizeColor));
    const plusOnes: Record<string, number[]> = {};
    for (const row of plusOneRows) {
      const key = String(row.activityId);
      (plusOnes[key] ??= []).push(row.userId);
    }

    const usersById = new Map<number, User>();
    for (const row of userRows) {
      usersById.set(row.id, mapUserRow(row, this.normalizeColor));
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
      const mapped = mapActivityRow(row, this.normalizeColor);
      const list = plansByUserId.get(mapped.userId) ?? [];
      list.push(mapped);
      plansByUserId.set(mapped.userId, list);
    }

    return testUserRows.map((row) => ({
      user: mapUserRow(row, this.normalizeColor),
      plans: plansByUserId.get(row.id) ?? [],
    }));
  }

  async getActivityDetail(activityId: number): Promise<ActivityDetailBundle | undefined> {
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
      activity: mapActivityRow(activityRow, this.normalizeColor),
      plusOneUserIds: plusOneRows.map((r) => r.userId),
      authorUser: authorRows[0] ? mapUserRow(authorRows[0], this.normalizeColor) : undefined,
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
      authorsById.set(row.id, mapUserRow(row, this.normalizeColor));
    }

    const bySlot = new Map<number, TonightSlotActivity>();
    for (const row of rows) {
      const mapped = mapActivityRow(row.activity, this.normalizeColor);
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

  async addOrJoinActivity(params: {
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
        const existingActivity = mapActivityRow(existingRow, this.normalizeColor);
        const [plusOneRows, authorRows] = await Promise.all([
          tx
            .select({ userId: activityPlusOnesTable.userId })
            .from(activityPlusOnesTable)
            .where(eq(activityPlusOnesTable.activityId, existingActivity.id)),
          tx.select().from(usersTable).where(eq(usersTable.id, existingActivity.userId)).limit(1),
        ]);

        const plusOneUserIds = plusOneRows.map((r) => r.userId);
        const authorUser = authorRows[0] ? mapUserRow(authorRows[0], this.normalizeColor) : undefined;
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
          activity: mapActivityRow(updatedRow, this.normalizeColor),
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
        activity: mapActivityRow(insertedRow, this.normalizeColor),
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

      const activity = mapActivityRow(activityRow, this.normalizeColor);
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
          // Cascades to activity_plus_ones and user_slots via FK ON DELETE CASCADE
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

  async deleteOrLeaveActivity(params: {
    activityId: number;
    user: User;
    referenceDate: Date;
  }): Promise<DeleteActivityOutcome> {
    const { activityId, user, referenceDate } = params;

    return await this.orm.transaction(async (tx) => {
      const [activityRow] = await tx.select().from(activitiesTable).where(eq(activitiesTable.id, activityId)).limit(1);

      if (!activityRow) {
        return { kind: 'not_found' };
      }

      const activity = mapActivityRow(activityRow, this.normalizeColor);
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

  async getActivityStats(city?: string, region?: string): Promise<ActivityStatsCounts> {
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

/**
 * Creates a live `PostgresPersistenceStore` backed by a pooled Neon Drizzle client.
 */
export function createPostgresStore(
  connectionString: string,
  normalizeColor: (val: unknown) => AvatarColor,
): PostgresPersistenceStore {
  const { pool, orm } = createDrizzlePool(connectionString);
  return new PostgresPersistenceStore(orm, normalizeColor, () => pool.end());
}
