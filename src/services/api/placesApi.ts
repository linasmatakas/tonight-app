import { api, ApiResult } from '../apiClient';
import {
  CityOption,
  PlaceSource,
  PlaceSearchResponse,
  ReverseGeocodeResponse,
  CityAutocompleteResponse,
  Coordinates,
} from '#shared/types';
import {
  cityAutocompleteResponseSchema,
  placeSearchResponseSchema,
  reverseGeocodeResponseSchema,
} from '#shared/schemas/validation';

export const placesApi = {
  autocompleteCities: async (
    query: string,
    cancelGroup?: string
  ): Promise<ApiResult<CityOption[]>> => {
    if (!query.trim()) {
      return { ok: true, data: [] };
    }
    const res = await api.get<CityAutocompleteResponse>('/api/places/cities-autocomplete', {
      params: { q: query.trim() },
      cancelGroup,
      schema: cityAutocompleteResponseSchema,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    return {
      ok: true,
      data: Array.isArray(res.data.results) ? res.data.results : [],
    };
  },

  searchPlaces: async (
    query: string,
    city: string,
    center?: Coordinates,
    cancelGroup?: string
  ): Promise<ApiResult<PlaceSearchResponse>> => {
    if (!query || query.trim().length < 2) {
      return { ok: true, data: { results: [] } };
    }

    const params: Record<string, string | number> = {
      query: query.trim(),
      city: city.trim(),
    };
    if (center && typeof center.lat === 'number' && typeof center.lng === 'number') {
      params.lat = center.lat;
      params.lng = center.lng;
    }

    const res = await api.get<PlaceSearchResponse>(
      '/api/places/search',
      { params, cancelGroup, schema: placeSearchResponseSchema }
    );
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    return {
      ok: true,
      data: {
        results: Array.isArray(res.data.results) ? res.data.results : [],
        source: res.data.source || PlaceSource.GOOGLE,
      },
    };
  },

  reverseGeocode: async (lat: number, lng: number): Promise<ApiResult<ReverseGeocodeResponse>> => {
    const res = await api.get<ReverseGeocodeResponse>('/api/places/reverse-geocode', {
      params: { lat, lng },
      schema: reverseGeocodeResponseSchema,
    });

    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    return {
      ok: true,
      data: {
        city: res.data.city,
        region: res.data.region,
        country: res.data.country,
        displayName: res.data.displayName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        address: res.data.address,
        name: res.data.name,
      },
    };
  },
};
