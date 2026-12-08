import { AvatarColor } from '#shared/types';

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

const CANDIDATE_BATCH_SIZE = 12;

/**
 * Generates a unique anonymous persona using a single targeted DB lookup
 * instead of loading the full `users` table into memory.
 */
export async function generateUniqueAnonymousAlias(
  findTakenNames: (candidates: readonly string[]) => Promise<Set<string>>,
): Promise<{ alias: string; avatarColor: AvatarColor }> {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

  const candidates: string[] = [];
  const seen = new Set<string>();
  while (candidates.length < CANDIDATE_BATCH_SIZE) {
    const num = Math.floor(10 + Math.random() * 90);
    const candidate = `${adj} ${noun} #${num}`;
    const lower = candidate.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      candidates.push(candidate);
    }
  }

  const taken = await findTakenNames(candidates);
  const available = candidates.find((c) => !taken.has(c.toLowerCase()));
  if (available) {
    return { alias: available, avatarColor };
  }

  return {
    alias: `${adj} ${noun} #${Date.now().toString().slice(-4)}`,
    avatarColor,
  };
}
