import { api, ApiResult } from '#shared/services/apiClient';
import { placesContracts } from '#shared/schemas/places';
import {
  CityOption,
  PlaceSource,
  PlaceSearchResponse,
  ReverseGeocodeResponse,
  Coordinates,
} from '#shared/types';

export const placesApi = {
  autocompleteCities: async (
    query: string,
    cancelGroup?: string
  ): Promise<ApiResult<CityOption[]>> => {
    if (!query.trim()) {
      return { ok: true, data: [] };
    }
    const res = await api.call(placesContracts.autocompleteCities, {
      query: { q: query.trim() },
      cancelGroup,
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

    const res = await api.call(placesContracts.searchPlaces, {
      query: params,
      cancelGroup,
    });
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
    const res = await api.call(placesContracts.reverseGeocode, {
      query: { lat, lng },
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
