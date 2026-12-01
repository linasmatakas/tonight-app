import { User, AvatarColor } from '#shared/types';

// Fun nocturnal anonymous aliases for random generator
export const ADJECTIVES = [
  'Neon',
  'Midnight',
  'Velvet',
  'Silent',
  'Lunar',
  'Cosmic',
  'Electric',
  'Golden',
  'Twilight',
  'Echo',
  'Nocturne',
  'Starlit',
];

export const NOUNS = [
  'Wanderer',
  'Stargazer',
  'Nomad',
  'Cinephile',
  'Gourmet',
  'Flâneur',
  'Drifter',
  'Voyager',
  'Owl',
  'Dreamer',
  'Mixologist',
  'Explorer',
];

export const AVATAR_COLORS: AvatarColor[] = [
  AvatarColor.ROSE,
  AvatarColor.VIOLET,
  AvatarColor.AMBER,
  AvatarColor.CYAN,
  AvatarColor.EMERALD,
  AvatarColor.FUCHSIA,
  AvatarColor.BLUE,
  AvatarColor.ORANGE,
];

// Check whether a name (alias or displayName) is already in use by another user
export function checkNameConflict(
  proposedName: string,
  _field: 'alias' | 'displayName',
  users: User[],
  currentUserId?: number,
): { conflict: boolean; message?: string } {
  const clean = proposedName.trim().toLowerCase();
  if (!clean) {
    return { conflict: false };
  }

  for (const u of users) {
    if (currentUserId !== undefined && u.id === currentUserId) {
      continue;
    }

    const otherAlias = (u.anonymousAlias || '').trim().toLowerCase();
    const otherDisplay = (u.displayName || '').trim().toLowerCase();

    // Check against other user's active alias
    if (otherAlias && otherAlias === clean) {
      return {
        conflict: true,
        message: `"${proposedName.trim()}" is already taken as another user's alias. Please choose a different name.`,
      };
    }

    // Check against other user's display name
    if (otherDisplay && otherDisplay === clean) {
      return {
        conflict: true,
        message: `"${proposedName.trim()}" is already taken as another user's display name. Please choose a different name.`,
      };
    }
  }

  return { conflict: false };
}

export function generateUniqueAnonymousAlias(
  users: User[],
  excludeUserId?: number,
): { alias: string; avatarColor: AvatarColor } {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

  for (let i = 0; i < 500; i++) {
    const num = Math.floor(10 + Math.random() * 90);
    const candidate = `${adj} ${noun} #${num}`;
    const check = checkNameConflict(candidate, 'alias', users, excludeUserId);
    if (!check.conflict) {
      return { alias: candidate, avatarColor: color };
    }
  }

  const candidate = `${adj} ${noun} #${Date.now().toString().slice(-4)}`;
  return { alias: candidate, avatarColor: color };
}
