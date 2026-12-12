import { describe, expect, it } from 'vitest';
import {
  isVenueWithinCityRadius,
  MAX_VENUE_DISTANCE_FROM_CITY_METERS,
  signCityToken,
  verifyCityToken,
} from './cityToken';

describe('cityToken', () => {
  it('round-trips a signed city location with normalized coordinates', () => {
    const token = signCityToken({
      city: ' Austin ',
      region: ' Texas ',
      country: ' United States ',
      lat: 30.267153123,
      lng: -97.743057456,
    });

    const verified = verifyCityToken(token);
    expect(verified).toEqual({
      city: 'Austin',
      region: 'Texas',
      country: 'United States',
      lat: 30.26715,
      lng: -97.74306,
    });
  });

  it('rejects tampered payloads and forged signatures', () => {
    const token = signCityToken({
      city: 'Austin',
      region: 'Texas',
      country: 'United States',
      lat: 30.26715,
      lng: -97.74306,
    });
    const [version, , sig] = token.split('.');
    const spoofedPayload = Buffer.from(
      JSON.stringify({
        city: 'Paris',
        region: 'Ile-de-France',
        country: 'France',
        lat: 0,
        lng: 0,
      }),
      'utf8',
    ).toString('base64url');

    expect(verifyCityToken(`${version}.${spoofedPayload}.${sig}`)).toBeUndefined();
    expect(verifyCityToken(`${token}x`)).toBeUndefined();
    expect(verifyCityToken('invalid-token')).toBeUndefined();
    expect(verifyCityToken('')).toBeUndefined();
  });

  it('validates venue coordinates against the canonical city metro radius', () => {
    const austin = { lat: 30.26715, lng: -97.74306 };
    const localVenue = { lat: 30.295, lng: -97.742 }; // ~3 km north
    const parisVenue = { lat: 48.8566, lng: 2.3522 }; // ~8,200 km away

    expect(MAX_VENUE_DISTANCE_FROM_CITY_METERS).toBe(80_000);
    expect(isVenueWithinCityRadius(austin, localVenue)).toBe(true);
    expect(isVenueWithinCityRadius(austin, parisVenue)).toBe(false);
  });
});
