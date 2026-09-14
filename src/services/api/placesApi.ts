import { api } from '../apiClient';
import { CityOption, PlaceSearchResult } from '../../types';

export interface PlaceSearchResponse {
  results: PlaceSearchResult[];
  source?: 'google' | 'photon';
}

export interface ReverseGeocodeResponse {
  city?: string;
  region?: string;
  country?: string;
  displayName: string;
  address?: string;
  name?: string;
}

export const placesApi = {
  autocompleteCities: async (query: string): Promise<CityOption[]> => {
    if (!query.trim()) {return [];}
    const { data } = await api.get<{ results: CityOption[] }>('/api/places/cities-autocomplete', {
      params: { q: query.trim() },
    });
    return data?.results && Array.isArray(data.results) ? data.results : [];
  },

  searchPlaces: async (
    query: string,
    city: string,
    center?: { lat: number; lng: number }
  ): Promise<PlaceSearchResponse> => {
    if (!query || query.trim().length < 2) {
      return { results: [] };
    }

    const params: Record<string, string | number> = {
      query: query.trim(),
      city: city.trim(),
    };
    if (center && typeof center.lat === 'number' && typeof center.lng === 'number') {
      params.lat = center.lat;
      params.lng = center.lng;
    }

    const { data } = await api.get<{ results: PlaceSearchResult[]; source?: 'google' | 'photon' }>(
      '/api/places/search',
      { params }
    );
    return {
      results: data?.results && Array.isArray(data.results) ? data.results : [],
      source: data?.source || 'google',
    };
  },

  reverseGeocode: async (lat: number, lng: number): Promise<ReverseGeocodeResponse | undefined> => {
    const { data } = await api.get<{
      city?: string;
      region?: string;
      country?: string;
      displayName?: string;
      address?: string;
      name?: string;
    }>('/api/places/reverse-geocode', {
      params: { lat, lng },
    });

    if (!data) {return undefined;}

    return {
      city: data.city,
      region: data.region,
      country: data.country,
      displayName: data.displayName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      address: data.address,
      name: data.name,
    };
  },
};
