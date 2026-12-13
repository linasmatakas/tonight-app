import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { CITY_VENUE_RADIUS_METERS, haversineDistanceMeters } from '#shared/utils/geo';
import type { Coordinates } from '../types';
import { isProductionAppEnv } from './appEnv';

const CITY_TOKEN_VERSION = 'v1';
const MAX_CITY_FIELD_LENGTH = 80;

/** Maximum distance (in meters) a pinned venue can sit from the user's canonical city center (40 km radius = 80 km across). */
export const MAX_VENUE_DISTANCE_FROM_CITY_METERS = CITY_VENUE_RADIUS_METERS;

export interface VerifiedCityLocation {
  city: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
}

const verifiedCityPayloadSchema = z.object({
  city: z.string().trim().min(1).max(MAX_CITY_FIELD_LENGTH),
  region: z.string().trim().max(MAX_CITY_FIELD_LENGTH),
  country: z.string().trim().max(MAX_CITY_FIELD_LENGTH),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});

let ephemeralSecret: Buffer | undefined;

function getCityTokenSecret(): Buffer {
  const configured = process.env.CITY_TOKEN_SECRET?.trim();
  if (configured) {
    return Buffer.from(configured, 'utf8');
  }
  if (!ephemeralSecret) {
    ephemeralSecret = randomBytes(32);
    if (isProductionAppEnv() && process.env.NODE_ENV !== 'test') {
      console.warn(
        '[CITY_TOKEN] CITY_TOKEN_SECRET is not set in production; using an ephemeral per-process secret. City tokens will invalidate across restarts or multiple instances.',
      );
    }
  }
  return ephemeralSecret;
}

function normalizeCoord(value: number): number {
  return Math.round(value * 100_000) / 100_000;
}

function computeSignature(message: string): Buffer {
  return createHmac('sha256', getCityTokenSecret()).update(message).digest();
}

function clampCityField(value: string): string {
  return value.trim().slice(0, MAX_CITY_FIELD_LENGTH).trim();
}

/**
 * Signs a server-resolved city record into an opaque HMAC-SHA256 token so clients
 * cannot forge arbitrary or mismatched city names and coordinates.
 */
export function signCityToken(location: VerifiedCityLocation): string {
  const cleanCity = clampCityField(location.city);
  const normalized = verifiedCityPayloadSchema.parse({
    city: cleanCity,
    region: clampCityField(location.region) || cleanCity,
    country: clampCityField(location.country),
    lat: normalizeCoord(location.lat),
    lng: normalizeCoord(location.lng),
  });

  const payloadB64 = Buffer.from(JSON.stringify(normalized), 'utf8').toString('base64url');
  const signingInput = `${CITY_TOKEN_VERSION}.${payloadB64}`;
  const sigB64 = computeSignature(signingInput).toString('base64url');
  return `${signingInput}.${sigB64}`;
}

/**
 * Verifies an HMAC-SHA256 city token and returns its validated city location,
 * or `undefined` if the token is malformed, tampered, or out of geographic bounds.
 */
export function verifyCityToken(token: string): VerifiedCityLocation | undefined {
  const trimmed = token.trim();
  if (!trimmed) {
    return undefined;
  }

  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    return undefined;
  }

  const [version, payloadB64, sigB64] = parts;
  if (version !== CITY_TOKEN_VERSION || !payloadB64 || !sigB64) {
    return undefined;
  }

  const expectedSig = computeSignature(`${version}.${payloadB64}`);
  const providedSig = Buffer.from(sigB64, 'base64url');
  if (providedSig.length !== expectedSig.length || !timingSafeEqual(providedSig, expectedSig)) {
    return undefined;
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }

  const parsed = verifiedCityPayloadSchema.safeParse(rawJson);
  if (!parsed.success) {
    return undefined;
  }

  return {
    city: parsed.data.city,
    region: parsed.data.region || parsed.data.city,
    country: parsed.data.country,
    lat: normalizeCoord(parsed.data.lat),
    lng: normalizeCoord(parsed.data.lng),
  };
}

/**
 * Returns true when a pinned venue coordinate lies within the allowed metro radius
 * of the user's canonical city center.
 */
export function isVenueWithinCityRadius(cityCoords: Coordinates, venueCoords: Coordinates): boolean {
  return haversineDistanceMeters(cityCoords, venueCoords) <= MAX_VENUE_DISTANCE_FROM_CITY_METERS;
}
