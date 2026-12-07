import fs from 'node:fs';
import path from 'node:path';
import { AvatarColor, User } from '#shared/types';
import { dateToString } from '#shared/utils/date';
import { DbSchema, StoredActivity } from '../types';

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

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Isolated file-backed demo/test store (`data/tonight_db.json`).
 * Used automatically when `DATABASE_URL` is unset so local demos and unit tests
 * work with zero external setup, without leaking into the PostgreSQL adapter.
 */
export function loadFromJsonFile(): DbSchema | undefined {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    return undefined;
  }

  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  const parsed = JSON.parse(raw);

  const activities: StoredActivity[] = Array.isArray(parsed.activities)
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

  const users: User[] = Array.isArray(parsed.users)
    ? parsed.users.map((u: User) => ({
        ...u,
        avatarColor: normalizeAvatarColor(u.avatarColor),
        createdAt: new Date(u.createdAt),
      }))
    : [];

  return {
    activities,
    users,
    plusOnes: parsed.plusOnes || {},
    userSlots: parsed.userSlots && typeof parsed.userSlots === 'object' ? parsed.userSlots : {},
    tokens: parsed.tokens || {},
    passwords: parsed.passwords || {},
    verificationCodes: parsed.verificationCodes || {},
  };
}

export function saveToJsonFile(snapshot: DbSchema): void {
  ensureDataDir();
  const persistentData = {
    activities: snapshot.activities,
    users: snapshot.users,
    plusOnes: snapshot.plusOnes,
    userSlots: snapshot.userSlots,
    passwords: snapshot.passwords,
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(persistentData, undefined, 2), 'utf-8');
}
