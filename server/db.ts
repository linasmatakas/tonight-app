import type { StorageMode } from '#shared/schemas/system';
import type { DbSchema, VerificationRecord } from './types';
import { DATA_DIR, loadFromJsonFile, normalizeAvatarColor, saveToJsonFile } from './db/jsonAdapter';
import { JsonPersistenceStore } from './db/jsonStore';
import { createPostgresStore, runPostgresMigrations } from './db/postgresAdapter';
import type { PersistenceStore } from './db/storeTypes';

export { DATA_DIR, normalizeAvatarColor };

function createEmptyDbSchema(): DbSchema {
  return {
    activities: [],
    users: [],
    plusOnes: {},
    userSlots: {},
    tokens: {},
    passwords: {},
    verificationCodes: {},
  };
}

function loadInitialJsonState(): DbSchema {
  try {
    const loaded = loadFromJsonFile();
    if (loaded) {
      console.log(`Database loaded from file: ${loaded.users.length} users, ${loaded.activities.length} activities.`);
      return loaded;
    }
    const empty = createEmptyDbSchema();
    saveToJsonFile(empty);
    console.log('Initialized local JSON database.');
    return empty;
  } catch (err) {
    console.error('Error loading local JSON database, initializing clean state:', err);
    const empty = createEmptyDbSchema();
    saveToJsonFile(empty);
    return empty;
  }
}

function persistJsonState(snapshot: DbSchema): void {
  try {
    saveToJsonFile(snapshot);
  } catch (err) {
    console.error('Error saving local JSON database:', err);
  }
}

const jsonStore = new JsonPersistenceStore(loadInitialJsonState(), persistJsonState);
let activeStore: PersistenceStore = jsonStore;

/** Ephemeral 10-minute email verification codes (never persisted to disk or Postgres). */
export const verificationCodes: Record<string, VerificationRecord> = {};

/**
 * Returns the active persistence store (`PostgresPersistenceStore` when `DATABASE_URL`
 * is initialized, otherwise the isolated local `JsonPersistenceStore`).
 */
export function getStore(): PersistenceStore {
  return activeStore;
}

/**
 * Initializes direct PostgreSQL persistence (running pending Drizzle migrations) when
 * `DATABASE_URL` is set; falls back to the isolated local JSON store when unset or unreachable.
 */
export async function initDatabase(): Promise<void> {
  const url = (process.env.DATABASE_URL ?? '').trim();
  if (!url) {
    activeStore = jsonStore;
    return;
  }

  try {
    await runPostgresMigrations(url);
    const pgStore = createPostgresStore(url, normalizeAvatarColor);
    const healthy = await pgStore.ping();
    if (!healthy) {
      await pgStore.close();
      throw new Error('PostgreSQL ping failed after migrations.');
    }
    activeStore = pgStore;
    console.log('Connected to PostgreSQL (Neon) with direct Drizzle persistence.');
  } catch (err) {
    activeStore = jsonStore;
    console.error('[Database] PostgreSQL connection failed; falling back to local JSON store:', err);
  }
}

export function getStorageMode(): StorageMode {
  return activeStore.mode;
}

export async function pingDatabase(): Promise<boolean> {
  return await activeStore.ping();
}

export async function closeDatabase(): Promise<void> {
  await activeStore.close();
}
