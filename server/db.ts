import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Activity, User, PlanScope } from '../src/types';
import { DbSchema, SessionRecord, VerificationRecord } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.join(__dirname, '..', 'data');
export const DB_FILE = path.join(DATA_DIR, 'tonight_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export type { DbSchema, SessionRecord, VerificationRecord };

export const db: DbSchema = {
  activities: [],
  users: [],
  plusOnes: {},
  tokens: {},
  passwords: {},
  verificationCodes: {},
};

export function loadDb(): void {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      db.activities = Array.isArray(parsed.activities)
        ? parsed.activities.map((a: Activity) => ({
            ...a,
            scope: a.scope === PlanScope.HOME ? PlanScope.HOME : PlanScope.CITY,
            createdAt: new Date(a.createdAt),
          }))
        : [];
      db.users = Array.isArray(parsed.users)
        ? parsed.users.map((u: User) => ({ ...u, createdAt: new Date(u.createdAt) }))
        : [];
      db.plusOnes = parsed.plusOnes || {};
      db.tokens = parsed.tokens || {};
      db.passwords = parsed.passwords || {};
      db.verificationCodes = parsed.verificationCodes || {};

      console.log(`Database loaded from file: ${db.users.length} users, ${db.activities.length} activities.`);
    } else {
      saveDb();
      console.log('Initialized empty database.');
    }
  } catch (err) {
    console.error('Error loading database file, initializing clean state:', err);
    saveDb();
  }
}

export function saveDb(): void {
  try {
    const persistentData = {
      activities: db.activities,
      users: db.users,
      plusOnes: db.plusOnes,
      passwords: db.passwords,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(persistentData, undefined, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database:', err);
  }
}

// Generate sequential numeric IDs for users
export function getNextUserId(): number {
  const numericIds = db.users.map((u) => u.id).filter((n) => typeof n === 'number' && !isNaN(n) && n > 0);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

// Generate sequential numeric IDs for activities
export function getNextActivityId(): number {
  const numericIds = db.activities.map((a) => a.id).filter((n) => typeof n === 'number' && !isNaN(n) && n > 0);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

// Initial load on import
loadDb();
