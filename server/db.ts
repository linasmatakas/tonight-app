import { StorageMode } from '#shared/schemas/system';
import { DbSchema } from './types';
import { DATA_DIR, loadFromJsonFile, normalizeAvatarColor, saveToJsonFile } from './db/jsonAdapter';
import { loadFromPostgres, pingPostgres, runPostgresMigrations, syncToPostgres } from './db/postgresAdapter';

export { DATA_DIR, normalizeAvatarColor };

let postgresConnectionUrl: string | undefined;
let pendingPostgresSync: Promise<void> = Promise.resolve();

export const db: DbSchema = {
  activities: [],
  users: [],
  plusOnes: {},
  userSlots: {},
  tokens: {},
  passwords: {},
  verificationCodes: {},
};

function hydrateDb(source: DbSchema): void {
  db.activities = source.activities;
  db.users = source.users;
  db.plusOnes = source.plusOnes;
  db.userSlots = source.userSlots;
  db.tokens = source.tokens;
  db.passwords = source.passwords;
  db.verificationCodes = source.verificationCodes;
}

function snapshotDb(): DbSchema {
  return {
    activities: db.activities.map((a) => ({ ...a })),
    users: db.users.map((u) => ({ ...u })),
    plusOnes: Object.fromEntries(Object.entries(db.plusOnes).map(([k, v]) => [k, [...v]])),
    userSlots: Object.fromEntries(Object.entries(db.userSlots).map(([k, v]) => [k, { ...v }])),
    tokens: Object.fromEntries(Object.entries(db.tokens).map(([k, v]) => [k, { ...v }])),
    passwords: { ...db.passwords },
    verificationCodes: {},
  };
}

export function loadDb(): void {
  try {
    const loaded = loadFromJsonFile();
    if (loaded) {
      hydrateDb(loaded);
      console.log(`Database loaded from file: ${db.users.length} users, ${db.activities.length} activities.`);
    } else {
      saveToJsonFile(db);
      console.log('Initialized local JSON database.');
    }
  } catch (err) {
    console.error('Error loading local JSON database, initializing clean state:', err);
    saveToJsonFile(db);
  }
}

/**
 * Initializes PostgreSQL persistence (running pending Drizzle migrations) when `DATABASE_URL`
 * is set; falls back to the isolated local JSON adapter when unset or unreachable.
 */
export async function initDatabase(): Promise<void> {
  const url = (process.env.DATABASE_URL ?? '').trim();
  if (!url) {
    postgresConnectionUrl = undefined;
    return;
  }

  try {
    await runPostgresMigrations(url);
    hydrateDb(await loadFromPostgres(url, normalizeAvatarColor));
    postgresConnectionUrl = url;
    console.log(
      `Database loaded from PostgreSQL (Neon): ${db.users.length} users, ${db.activities.length} activities.`,
    );
  } catch (err) {
    postgresConnectionUrl = undefined;
    console.error('[Database] PostgreSQL connection failed; falling back to local JSON store:', err);
  }
}

export function getStorageMode(): StorageMode {
  return postgresConnectionUrl ? StorageMode.POSTGRES : StorageMode.JSON;
}

export async function pingDatabase(): Promise<boolean> {
  if (postgresConnectionUrl) {
    return await pingPostgres(postgresConnectionUrl);
  }
  return Array.isArray(db.activities) && Array.isArray(db.users);
}

export async function flushDatabase(): Promise<void> {
  await pendingPostgresSync;
}

export function saveDb(): void {
  if (postgresConnectionUrl) {
    const url = postgresConnectionUrl;
    const snapshot = snapshotDb();
    pendingPostgresSync = pendingPostgresSync
      .then(() => syncToPostgres(url, snapshot))
      .catch((err) => {
        console.error('[Database] Failed to sync snapshot to PostgreSQL:', err);
      });
    return;
  }

  try {
    saveToJsonFile(db);
  } catch (err) {
    console.error('Error saving local JSON database:', err);
  }
}

export function getNextUserId(): number {
  const numericIds = db.users.map((u) => u.id).filter((n) => typeof n === 'number' && !isNaN(n) && n > 0);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

export function getNextActivityId(): number {
  const numericIds = db.activities.map((a) => a.id).filter((n) => typeof n === 'number' && !isNaN(n) && n > 0);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

// Initial local JSON load on import (overridden by `initDatabase()` when `DATABASE_URL` is configured)
loadDb();
