import { z } from 'zod';
import {
  CityAutocompleteResponse,
  CityOption,
  PlaceSearchResponse,
  PlaceSearchResult,
  PlaceSource,
  ReverseGeocodeResponse,
  RoutingSource,
  WalkIsochroneResponse,
  WalkingRouteRequest,
  WalkingRouteResponse,
} from '#shared/types';
import { coordinatesSchema } from './common';
import { ContractDomain, createContractGroup } from './contractDsl';

export const cityOptionSchema = z.object({
  city: z.string(),
  region: z.string(),
  country: z.string(),
  displayName: z.string(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  currencySymbol: z.string().optional(),
  peakEveningHour: z.string().optional(),
  tagline: z.string().optional(),
}) satisfies z.ZodType<CityOption>;

export const searchPlacesQuerySchema = z.object({
  query: z.string().optional(),
  city: z.string().optional(),
  lat: z.union([z.number(), z.string()]).optional(),
  lng: z.union([z.number(), z.string()]).optional(),
});

export const placeSearchResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating: z.number().optional(),
  userRatingCount: z.number().optional(),
  category: z.string().optional(),
  source: z.nativeEnum(PlaceSource).optional(),
}) satisfies z.ZodType<PlaceSearchResult>;

export const searchPlacesResponseSchema = z.object({
  results: z.array(placeSearchResultSchema),
  source: z.nativeEnum(PlaceSource).optional(),
}) satisfies z.ZodType<PlaceSearchResponse>;

export const reverseGeocodeQuerySchema = z.object({
  lat: z.coerce.number({ message: 'Invalid coordinates' }),
  lng: z.coerce.number({ message: 'Invalid coordinates' }),
});

export const reverseGeocodeResponseSchema = z.object({
  city: z.string().optional(),
  region: z.string().optional(),
  country: z.string().optional(),
  displayName: z.string(),
  address: z.string().optional(),
  name: z.string().optional(),
}) satisfies z.ZodType<ReverseGeocodeResponse>;

export const autocompleteCitiesQuerySchema = z.object({
  q: z.string().optional(),
});

export const autocompleteCitiesResponseSchema = z.object({
  results: z.array(cityOptionSchema),
}) satisfies z.ZodType<CityAutocompleteResponse>;

const latLngTupleSchema = z.tuple([z.number(), z.number()]);

export const walkingRouteRequestSchema = z.object({
  stops: z.array(coordinatesSchema).min(2).max(5),
}) satisfies z.ZodType<WalkingRouteRequest>;

export const walkingRouteResponseSchema = z.object({
  source: z.nativeEnum(RoutingSource),
  path: z.array(latLngTupleSchema),
  legs: z.array(
    z.object({
      distanceMeters: z.number().min(0),
      durationSeconds: z.number().min(0),
      midpoint: latLngTupleSchema,
    }),
  ),
}) satisfies z.ZodType<WalkingRouteResponse>;

export const walkIsochroneQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  minutes: z.coerce.number().int().min(5).max(30).default(15),
});

export const walkIsochroneResponseSchema = z.object({
  source: z.nativeEnum(RoutingSource),
  minutes: z.number().int().min(5).max(30),
  polygon: z.array(latLngTupleSchema).optional(),
}) satisfies z.ZodType<WalkIsochroneResponse>;

export const placesContracts = createContractGroup(ContractDomain.PLACES, '/api/places', (r) => ({
  searchPlaces: r.get('/search', 'Places search via Google Places API with OpenStreetMap Photon fallback', {
    query: searchPlacesQuerySchema,
    response: searchPlacesResponseSchema,
  }),
  reverseGeocode: r.get('/reverse-geocode', 'Reverse geocoding for dropped map pins & location detection', {
    query: reverseGeocodeQuerySchema,
    response: reverseGeocodeResponseSchema,
  }),
  autocompleteCities: r.get(
    '/cities-autocomplete',
    'Dedicated cities & locations autocomplete endpoint with city-first ranking',
    {
      query: autocompleteCitiesQuerySchema,
      response: autocompleteCitiesResponseSchema,
    },
  ),
  walkingRoute: r.post('/walking-route', 'Pedestrian street routing between itinerary stops via OpenRouteService', {
    body: walkingRouteRequestSchema,
    response: walkingRouteResponseSchema,
  }),
  walkIsochrone: r.get('/walk-isochrone', 'Pedestrian walking-time isochrone polygon via OpenRouteService', {
    query: walkIsochroneQuerySchema,
    response: walkIsochroneResponseSchema,
  }),
}));
