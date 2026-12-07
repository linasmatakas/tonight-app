import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { notInArray, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';
import type { ActivityCategory, ActivityVibe, AvatarColor, PlanScope, TimeSlot, User } from '#shared/types';
import { tryAsync } from '#shared/utils/result';
import type { DbSchema, SessionRecord, StoredActivity } from '../types';
import { activitiesTable, activityPlusOnesTable, sessionsTable, userSlotsTable, usersTable } from './schema';

const MIGRATIONS_FOLDER = path.join(process.cwd(), 'drizzle');
const UPSERT_BATCH_SIZE = 200;

function createDrizzleClient(connectionString: string) {
  const client = neon(connectionString);
  return {
    rawSql: client,
    orm: drizzle(client, {
      schema: {
        usersTable,
        activitiesTable,
        activityPlusOnesTable,
        userSlotsTable,
        sessionsTable,
      },
    }),
  };
}

function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Applies any pending versioned SQL migrations from `drizzle/` using Drizzle's migrator.
 */
export async function runPostgresMigrations(connectionString: string): Promise<void> {
  const { orm } = createDrizzleClient(connectionString);
  await migrate(orm, { migrationsFolder: MIGRATIONS_FOLDER });
}

/**
 * Loads the normalized PostgreSQL state into `DbSchema`, normalizing SQL `null` to `undefined`.
 */
export async function loadFromPostgres(
  connectionString: string,
  normalizeColor: (val: unknown) => AvatarColor,
): Promise<DbSchema> {
  const { orm } = createDrizzleClient(connectionString);

  const [userRows, activityRows, plusOneRows, slotRows, sessionRows] = await Promise.all([
    orm.select().from(usersTable),
    orm.select().from(activitiesTable),
    orm.select().from(activityPlusOnesTable),
    orm.select().from(userSlotsTable),
    orm.select().from(sessionsTable),
  ]);

  const users: User[] = [];
  const passwords: Record<string, string> = {};
  for (const row of userRows) {
    users.push({
      id: row.id,
      email: row.email,
      ...(row.displayName !== null ? { displayName: row.displayName } : {}),
      anonymousAlias: row.anonymousAlias,
      useAlias: row.useAlias,
      isGuest: row.isGuest,
      ...(row.isEmailVerified !== null ? { isEmailVerified: row.isEmailVerified } : {}),
      avatarColor: normalizeColor(row.avatarColor),
      ...(row.city !== null ? { city: row.city } : {}),
      notificationsEnabled: row.notificationsEnabled,
      ...(row.notificationSettings !== null ? { notificationSettings: row.notificationSettings } : {}),
      createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
    });
    passwords[String(row.id)] = row.passwordHash;
  }

  const activities: StoredActivity[] = activityRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    title: row.title,
    category: row.category as ActivityCategory,
    ...(row.venueOrPlace !== null ? { venueOrPlace: row.venueOrPlace } : {}),
    ...(row.venueAddress !== null ? { venueAddress: row.venueAddress } : {}),
    ...(row.lat !== null ? { lat: row.lat } : {}),
    ...(row.lng !== null ? { lng: row.lng } : {}),
    ...(row.city !== null ? { city: row.city } : {}),
    ...(row.region !== null ? { region: row.region } : {}),
    ...(row.country !== null ? { country: row.country } : {}),
    ...(row.scope !== null ? { scope: row.scope as PlanScope } : {}),
    ...(row.timeSlot !== null ? { timeSlot: row.timeSlot as TimeSlot } : {}),
    ...(row.vibe !== null ? { vibe: row.vibe as ActivityVibe } : {}),
    plusOnesCount: row.plusOnesCount,
    ...(row.usedAlias !== null ? { usedAlias: row.usedAlias } : {}),
    ...(row.anonymousAuthor !== null
      ? {
          anonymousAuthor: {
            ...row.anonymousAuthor,
            avatarColor: normalizeColor(row.anonymousAuthor.avatarColor),
          },
        }
      : {}),
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
    date: row.date,
  }));

  const plusOnes: Record<string, number[]> = {};
  for (const row of plusOneRows) {
    const key = String(row.activityId);
    (plusOnes[key] ??= []).push(row.userId);
  }

  const userSlots: Record<string, Record<string, number>> = {};
  for (const row of slotRows) {
    const key = `${row.userId}:${row.date}`;
    (userSlots[key] ??= {})[String(row.slot)] = row.activityId;
  }

  const now = Date.now();
  const tokens: Record<string, SessionRecord> = {};
  for (const row of sessionRows) {
    if (row.expiresAt > now) {
      tokens[row.token] = {
        userId: row.userId,
        createdAt: row.createdAt,
        expiresAt: row.expiresAt,
        lastUsedAt: row.lastUsedAt,
      };
    }
  }

  return { users, activities, plusOnes, userSlots, tokens, passwords, verificationCodes: {} };
}

/**
 * Synchronizes a `DbSchema` snapshot to Neon PostgreSQL via batched upserts and pruning.
 */
export async function syncToPostgres(connectionString: string, snapshot: DbSchema): Promise<void> {
  const { orm } = createDrizzleClient(connectionString);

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
    await orm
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
    await orm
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
    await orm.delete(activitiesTable).where(notInArray(activitiesTable.id, activityIdList));
  } else {
    await orm.delete(activitiesTable);
  }

  await orm.delete(activityPlusOnesTable);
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
    await orm.insert(activityPlusOnesTable).values(batch).onConflictDoNothing();
  }

  await orm.delete(userSlotsTable);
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
    await orm.insert(userSlotsTable).values(batch).onConflictDoNothing();
  }

  await orm.delete(sessionsTable);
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
    await orm.insert(sessionsTable).values(batch).onConflictDoNothing();
  }
}

/**
 * Executes a lightweight `SELECT 1` liveness probe against Neon PostgreSQL.
 */
export async function pingPostgres(connectionString: string): Promise<boolean> {
  const result = await tryAsync(async () => {
    const { rawSql } = createDrizzleClient(connectionString);
    await rawSql`SELECT 1`;
    return true;
  });
  return result.ok && result.data === true;
}
