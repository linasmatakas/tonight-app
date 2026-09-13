import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Activity, User } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.join(__dirname, '..', 'data');
export const DB_FILE = path.join(DATA_DIR, 'tonight_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export interface SessionRecord {
  userId: number | string;
  createdAt: number;
  expiresAt: number;
  lastUsedAt: number;
}

export interface VerificationRecord {
  code: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

export interface DbSchema {
  activities: Activity[];
  users: User[];
  plusOnes: Record<string, (number | string)[]>; // activityId -> array of userIds
  tokens: Record<string, SessionRecord | string>; // token -> SessionRecord (or legacy userId)
  passwords: Record<string, string>; // userId (stringified ID) -> bcrypt hash
  verificationCodes: Record<string, VerificationRecord>; // email -> record
}

export let db: DbSchema = {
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
        ? parsed.activities.map((a: any) => ({ ...a, createdAt: new Date(a.createdAt) }))
        : [];
      db.users = Array.isArray(parsed.users)
        ? parsed.users.map((u: any) => ({ ...u, createdAt: new Date(u.createdAt) }))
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
    fs.writeFileSync(DB_FILE, JSON.stringify(db, undefined, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database:', err);
  }
}

// Generate sequential numeric IDs for users
export function getNextUserId(): number {
  const numericIds = db.users
    .map((u) => (typeof u.id === 'number' ? u.id : parseInt(String(u.id).replace(/\D/g, ''), 10)))
    .filter((n) => !isNaN(n) && n > 0);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

// Generate sequential numeric IDs for activities
export function getNextActivityId(): number {
  const numericIds = db.activities
    .map((a) => (typeof a.id === 'number' ? a.id : parseInt(String(a.id).replace(/\D/g, ''), 10)))
    .filter((n) => !isNaN(n) && n > 0);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

// Initial load on import
loadDb();
