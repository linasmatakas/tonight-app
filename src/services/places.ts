import { CityOption, PlaceSearchResult } from '../types';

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

export class PlacesService {
  /**
   * Fetch autocompleted cities based on a search query.
   */
  static async autocompleteCities(query: string): Promise<CityOption[]> {
    if (!query.trim()) return [];
    try {
      const res = await fetch(`/api/places/cities-autocomplete?q=${encodeURIComponent(query.trim())}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.results)) {
          return data.results;
        }
      }
    } catch (err) {
      console.warn('PlacesService.autocompleteCities error:', err);
    }
    return [];
  }

  /**
   * Search places/venues given a query, city, and optional proximity center coordinates.
   */
  static async searchPlaces(
    query: string,
    city: string,
    center?: { lat: number; lng: number }
  ): Promise<PlaceSearchResponse> {
    if (!query || query.trim().length < 2) {
      return { results: [] };
    }

    try {
      let url = `/api/places/search?query=${encodeURIComponent(query.trim())}&city=${encodeURIComponent(city)}`;
      if (center && typeof center.lat === 'number' && typeof center.lng === 'number') {
        url += `&lat=${center.lat}&lng=${center.lng}`;
      }

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        return {
          results: Array.isArray(data.results) ? data.results : [],
          source: data.source || 'google',
        };
      }
    } catch (err) {
      console.warn('PlacesService.searchPlaces error:', err);
    }

    return { results: [] };
  }

  /**
   * Reverse-geocode latitude/longitude coordinates to place info and address.
   */
  static async reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResponse | undefined> {
    try {
      const res = await fetch(`/api/places/reverse-geocode?lat=${lat}&lng=${lng}`);
      if (res.ok) {
        const data = await res.json();
        return {
          city: data.city,
          region: data.region,
          country: data.country,
          displayName: data.displayName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          address: data.address,
          name: data.name,
        };
      }
    } catch (err) {
      console.warn('PlacesService.reverseGeocode error:', err);
    }
    return undefined;
  }
}
