import path from 'node:path';
import { Pool } from '@neondatabase/serverless';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import {
  AvatarColor,
  type ActivityCategory,
  type ActivityVibe,
  type PlanScope,
  type TimeSlot,
  type User,
} from '#shared/types';
import type { StoredActivity } from '../types';
import { activitiesTable, activityPlusOnesTable, sessionsTable, userSlotsTable, usersTable } from './schema';

const MIGRATIONS_FOLDER = path.join(process.cwd(), 'server', 'db', 'migrations');
const VALID_AVATAR_COLORS = new Set<string>(Object.values(AvatarColor));

export const DB_SCHEMA = {
  usersTable,
  activitiesTable,
  activityPlusOnesTable,
  userSlotsTable,
  sessionsTable,
};

export type DrizzleDb = NeonDatabase<typeof DB_SCHEMA>;
export type DrizzleTx = Parameters<Parameters<DrizzleDb['transaction']>[0]>[0];
export type QueryExecutor = DrizzleDb | DrizzleTx;
export type UserRow = typeof usersTable.$inferSelect;
export type ActivityRow = typeof activitiesTable.$inferSelect;

export function normalizeAvatarColor(val: unknown): AvatarColor {
  return typeof val === 'string' && VALID_AVATAR_COLORS.has(val) ? (val as AvatarColor) : AvatarColor.VIOLET;
}

export function createDrizzlePool(connectionString: string): { pool: Pool; orm: DrizzleDb } {
  const pool = new Pool({ connectionString });
  const orm = drizzle(pool, { schema: DB_SCHEMA });
  return { pool, orm };
}

/**
 * Applies any pending versioned SQL migrations from `server/db/migrations/` using Drizzle's migrator.
 */
export async function runPostgresMigrations(connectionString: string): Promise<void> {
  const { pool, orm } = createDrizzlePool(connectionString);
  try {
    await migrate(orm, { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await pool.end();
  }
}

export function mapUserRow(row: UserRow): User {
  const displayName = row.displayName ?? undefined;
  const isEmailVerified = row.isEmailVerified ?? undefined;
  const city = row.city ?? undefined;
  const cityRegion = row.cityRegion ?? undefined;
  const cityCountry = row.cityCountry ?? undefined;
  const cityLat = row.cityLat ?? undefined;
  const cityLng = row.cityLng ?? undefined;
  const notificationSettings = row.notificationSettings ?? undefined;

  return {
    id: row.id,
    email: row.email,
    ...(displayName !== undefined ? { displayName } : {}),
    anonymousAlias: row.anonymousAlias,
    useAlias: row.useAlias,
    isGuest: row.isGuest,
    ...(isEmailVerified !== undefined ? { isEmailVerified } : {}),
    avatarColor: normalizeAvatarColor(row.avatarColor),
    ...(city !== undefined ? { city } : {}),
    ...(cityRegion !== undefined ? { cityRegion } : {}),
    ...(cityCountry !== undefined ? { cityCountry } : {}),
    ...(cityLat !== undefined ? { cityLat } : {}),
    ...(cityLng !== undefined ? { cityLng } : {}),
    notificationsEnabled: row.notificationsEnabled,
    ...(notificationSettings !== undefined ? { notificationSettings } : {}),
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
  };
}

export function mapActivityRow(row: ActivityRow): StoredActivity {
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
            avatarColor: normalizeAvatarColor(anonymousAuthor.avatarColor),
          },
        }
      : {}),
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
    date: row.date,
  };
}
