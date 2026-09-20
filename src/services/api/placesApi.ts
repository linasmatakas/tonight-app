import { api, ApiResult } from '../apiClient';
import {
  CityOption,
  PlaceSource,
  PlaceSearchResponse,
  ReverseGeocodeResponse,
  CityAutocompleteResponse,
} from '../../types';

export const placesApi = {
  autocompleteCities: async (query: string, signal?: AbortSignal): Promise<ApiResult<CityOption[]>> => {
    if (!query.trim()) {
      return { ok: true, data: [] };
    }
    const res = await api.get<CityAutocompleteResponse>('/api/places/cities-autocomplete', {
      params: { q: query.trim() },
      signal,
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
    center?: { lat: number; lng: number },
    signal?: AbortSignal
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
      { params, signal }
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

  reverseGeocode: async (lat: number, lng: number, signal?: AbortSignal): Promise<ApiResult<ReverseGeocodeResponse>> => {
    const res = await api.get<ReverseGeocodeResponse>('/api/places/reverse-geocode', {
      params: { lat, lng },
      signal,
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
