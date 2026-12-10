import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  IMMUTABLE_ASSET_CACHE_CONTROL,
  REVALIDATE_CACHE_CONTROL,
  resolveStaticCacheControl,
} from './staticCacheHeaders';

describe('server/utils/staticCacheHeaders', () => {
  const distPath = path.resolve('/app/dist');

  it('marks Vite content-hashed assets in dist/assets as immutable for 1 year', () => {
    expect(resolveStaticCacheControl(path.join(distPath, 'assets/index-_Ccad8Ld.js'), distPath)).toBe(
      IMMUTABLE_ASSET_CACHE_CONTROL,
    );
    expect(resolveStaticCacheControl(path.join(distPath, 'assets/index-3Ho5q5gQ.css'), distPath)).toBe(
      IMMUTABLE_ASSET_CACHE_CONTROL,
    );
    expect(resolveStaticCacheControl(path.join(distPath, 'assets/leaflet-src-jPen_GVe.js'), distPath)).toBe(
      IMMUTABLE_ASSET_CACHE_CONTROL,
    );
  });

  it('uses no-cache revalidation for index.html, sw.js, and unhashed public assets', () => {
    expect(resolveStaticCacheControl(path.join(distPath, 'index.html'), distPath)).toBe(REVALIDATE_CACHE_CONTROL);
    expect(resolveStaticCacheControl(path.join(distPath, 'sw.js'), distPath)).toBe(REVALIDATE_CACHE_CONTROL);
    expect(resolveStaticCacheControl(path.join(distPath, 'favicon.svg'), distPath)).toBe(REVALIDATE_CACHE_CONTROL);
    expect(resolveStaticCacheControl(path.join(distPath, 'assets/intro_boy_home.webp'), distPath)).toBe(
      REVALIDATE_CACHE_CONTROL,
    );
    expect(resolveStaticCacheControl(path.join(distPath, 'assets/aistudio/cover.png'), distPath)).toBe(
      REVALIDATE_CACHE_CONTROL,
    );
  });
});
