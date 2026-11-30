import fs from 'fs';
import path from 'path';
import { User, AvatarColor } from '#shared/types';
import { dateToString } from '#shared/utils/date';
import { DbSchema, StoredActivity } from './types';

export const DATA_DIR = path.join(process.cwd(), 'data');
export const DB_FILE = path.join(DATA_DIR, 'tonight_db.json');

export function normalizeAvatarColor(val: unknown): AvatarColor {
  if (typeof val === 'string') {
    const cleaned = val.replace(/^bg-/, '').replace(/-\d+$/, '').trim().toLowerCase();
    const validColors = Object.values(AvatarColor) as string[];
    if (validColors.includes(cleaned)) {
      return cleaned as AvatarColor;
    }
  }
  return AvatarColor.VIOLET;
}

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const db: DbSchema = {
  activities: [],
  users: [],
  plusOnes: {},
  userSlots: {},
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
        ? parsed.activities.map((a: StoredActivity) => ({
            ...a,
            anonymousAuthor: a.anonymousAuthor
              ? {
                  ...a.anonymousAuthor,
                  avatarColor: normalizeAvatarColor(a.anonymousAuthor.avatarColor),
                }
              : undefined,
            createdAt: new Date(a.createdAt),
            date: a.date || dateToString(new Date(a.createdAt)),
          }))
        : [];
      db.users = Array.isArray(parsed.users)
        ? parsed.users.map((u: User) => ({
            ...u,
            avatarColor: normalizeAvatarColor(u.avatarColor),
            createdAt: new Date(u.createdAt),
          }))
        : [];
      db.plusOnes = parsed.plusOnes || {};
      db.userSlots =
        parsed.userSlots && typeof parsed.userSlots === 'object'
          ? parsed.userSlots
          : {};
      db.tokens = parsed.tokens || {};
      db.passwords = parsed.passwords || {};
      db.verificationCodes = parsed.verificationCodes || {};

      console.log(`Database loaded from file: ${db.users.length} users, ${db.activities.length} activities.`);
    } else {
      saveDb();
      console.log('Initialized database.');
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
      userSlots: db.userSlots,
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
