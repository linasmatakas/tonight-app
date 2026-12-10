import path from 'node:path';

export const IMMUTABLE_ASSET_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const REVALIDATE_CACHE_CONTROL = 'no-cache';

/**
 * Matches Vite's content-hashed build outputs under `dist/assets/<name>-<8-char-hash>.<ext>`
 * while excluding unhashed files copied from `public/assets/` (e.g. `intro_boy_home.webp`).
 */
const VITE_HASHED_ASSET_PATTERN = /^assets\/[^/]+-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/i;

export function resolveStaticCacheControl(filePath: string, distPath: string): string {
  const relativePath = path.relative(distPath, filePath).replace(/\\/g, '/');
  if (VITE_HASHED_ASSET_PATTERN.test(relativePath)) {
    return IMMUTABLE_ASSET_CACHE_CONTROL;
  }
  return REVALIDATE_CACHE_CONTROL;
}
