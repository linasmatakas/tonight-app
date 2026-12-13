import { describe, expect, it } from 'vitest';
import { CITY_VENUE_RADIUS_METERS, haversineDistanceMeters } from '#shared/utils/geo';
import { buildCityHexRing, CITY_HEX_RADIUS_METERS, clampPointToCityHex, isPointInHex } from './cityHexBounds';

describe('cityHexBounds', () => {
  const tokyo = { lat: 35.6762, lng: 139.6503 };
  const hexRing = buildCityHexRing(tokyo);

  it('uses an inset 39.5 km hex radius strictly inside the 40 km server venue radius', () => {
    expect(CITY_HEX_RADIUS_METERS).toBe(39_500);
    expect(CITY_HEX_RADIUS_METERS).toBeLessThan(CITY_VENUE_RADIUS_METERS);
  });

  it('keeps every hex vertex strictly within the 40 km server venue radius even at high latitudes', () => {
    const cities = [tokyo, { lat: 51.5074, lng: -0.1278 }, { lat: 64.1466, lng: -21.9426 }];
    for (const cityCenter of cities) {
      const ring = buildCityHexRing(cityCenter);
      expect(ring).toHaveLength(6);
      for (const [lat, lng] of ring) {
        const dist = haversineDistanceMeters(cityCenter, { lat, lng });
        expect(dist).toBeLessThanOrEqual(CITY_VENUE_RADIUS_METERS);
      }
    }
  });

  it('accepts metro points inside the 80 km-across hex without clamping', () => {
    const yokohama = { lat: 35.4437, lng: 139.638 }; // ~25.9 km south of central Tokyo
    expect(isPointInHex(yokohama, hexRing)).toBe(true);

    const result = clampPointToCityHex(yokohama, tokyo, hexRing);
    expect(result.wasClamped).toBe(false);
    expect(result.coords).toEqual(yokohama);
  });

  it('clamps points outside the hex cleanly back inside the hex and server radius', () => {
    const mountFuji = { lat: 35.3606, lng: 138.7274 }; // ~91 km southwest
    expect(isPointInHex(mountFuji, hexRing)).toBe(false);

    const clamped = clampPointToCityHex(mountFuji, tokyo, hexRing);
    expect(clamped.wasClamped).toBe(true);
    expect(isPointInHex(clamped.coords, hexRing)).toBe(true);
    expect(haversineDistanceMeters(tokyo, clamped.coords)).toBeLessThanOrEqual(CITY_VENUE_RADIUS_METERS);
  });
});
