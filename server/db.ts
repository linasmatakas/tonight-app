import { StorageMode } from '#shared/schemas/system';
import type { VerificationRecord } from './types';
import { createPostgresStore, runPostgresMigrations, type PostgresPersistenceStore } from './db/postgresAdapter';

let activeStore: PostgresPersistenceStore | undefined;

/** Ephemeral 10-minute email verification codes (never persisted to PostgreSQL). */
export const verificationCodes: Record<string, VerificationRecord> = {};

/**
 * Returns the initialized PostgreSQL persistence store.
 * Throws if called before `initDatabase()` succeeds.
 */
export function getStore(): PostgresPersistenceStore {
  if (!activeStore) {
    throw new Error(
      'Database not initialized. Call initDatabase() with DATABASE_URL configured before handling requests.',
    );
  }
  return activeStore;
}

/**
 * Applies pending Drizzle migrations from `server/db/migrations/` and connects
 * the pooled Neon PostgreSQL store. Fails fast when `DATABASE_URL` is missing or unreachable.
 */
export async function initDatabase(): Promise<void> {
  const url = (process.env.DATABASE_URL ?? '').trim();
  if (!url) {
    throw new Error(
      'DATABASE_URL is required. Add your Neon PostgreSQL connection string to .env or environment variables.',
    );
  }

  await runPostgresMigrations(url);
  const pgStore = createPostgresStore(url);
  const healthy = await pgStore.ping();
  if (!healthy) {
    await pgStore.close();
    throw new Error('PostgreSQL ping failed after applying migrations.');
  }
  activeStore = pgStore;
  console.log('Connected to PostgreSQL (Neon) with direct Drizzle persistence.');
}

export function getStorageMode(): StorageMode {
  return StorageMode.POSTGRES;
}

export async function pingDatabase(): Promise<boolean> {
  if (!activeStore) {
    return false;
  }
  return await activeStore.ping();
}

export async function closeDatabase(): Promise<void> {
  if (activeStore) {
    await activeStore.close();
    activeStore = undefined;
  }
}
