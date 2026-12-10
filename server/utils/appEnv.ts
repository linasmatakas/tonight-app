import { AppEnv } from '#shared/types';

/**
 * Resolves the active application environment (`local` | `development` | `production`).
 * Falls back to `production` when `NODE_ENV=production` and `local` otherwise.
 */
export function getServerAppEnv(): AppEnv {
  const raw = process.env.APP_ENV?.trim().toLowerCase();
  if (raw === AppEnv.LOCAL || raw === AppEnv.DEVELOPMENT || raw === AppEnv.PRODUCTION) {
    return raw;
  }
  return process.env.NODE_ENV === 'production' ? AppEnv.PRODUCTION : AppEnv.LOCAL;
}

/**
 * Returns true only in strict production (`APP_ENV=production`, or unset with `NODE_ENV=production`).
 * Both `local` and `development` keep dev error details and API response contract checks enabled.
 */
export function isProductionAppEnv(): boolean {
  return getServerAppEnv() === AppEnv.PRODUCTION;
}
