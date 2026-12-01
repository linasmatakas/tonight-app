import { z } from 'zod';
import {
  CityAutocompleteResponse,
  CityOption,
  PlaceSearchResponse,
  PlaceSearchResult,
  PlaceSource,
  ReverseGeocodeResponse,
} from '#shared/types';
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
}));
