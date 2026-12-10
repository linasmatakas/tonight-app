import { afterEach, describe, expect, it } from 'vitest';
import { AppEnv } from '#shared/types';
import { getServerAppEnv, isProductionAppEnv } from './appEnv';

describe('server/utils/appEnv', () => {
  const originalAppEnv = process.env.APP_ENV;
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (originalAppEnv === undefined) {
      delete process.env.APP_ENV;
    } else {
      process.env.APP_ENV = originalAppEnv;
    }
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  it('respects explicit APP_ENV values regardless of NODE_ENV', () => {
    process.env.NODE_ENV = 'production';
    process.env.APP_ENV = 'local';
    expect(getServerAppEnv()).toBe(AppEnv.LOCAL);
    expect(isProductionAppEnv()).toBe(false);

    process.env.APP_ENV = 'development';
    expect(getServerAppEnv()).toBe(AppEnv.DEVELOPMENT);
    expect(isProductionAppEnv()).toBe(false);

    process.env.NODE_ENV = 'development';
    process.env.APP_ENV = 'production';
    expect(getServerAppEnv()).toBe(AppEnv.PRODUCTION);
    expect(isProductionAppEnv()).toBe(true);
  });

  it('falls back to NODE_ENV when APP_ENV is unset or invalid', () => {
    delete process.env.APP_ENV;
    process.env.NODE_ENV = 'production';
    expect(getServerAppEnv()).toBe(AppEnv.PRODUCTION);
    expect(isProductionAppEnv()).toBe(true);

    process.env.APP_ENV = 'staging';
    process.env.NODE_ENV = 'development';
    expect(getServerAppEnv()).toBe(AppEnv.LOCAL);
    expect(isProductionAppEnv()).toBe(false);
  });
});
