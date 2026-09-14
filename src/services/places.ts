import { CityOption } from '../types';
import { ApiResult } from './apiClient';
import { placesApi, PlaceSearchResponse, ReverseGeocodeResponse } from './api/placesApi';

export type { PlaceSearchResponse, ReverseGeocodeResponse };

export class PlacesService {
  /**
   * Fetch autocompleted cities based on a search query.
   */
  static async autocompleteCities(query: string): Promise<ApiResult<CityOption[]>> {
    return placesApi.autocompleteCities(query);
  }

  /**
   * Search places/venues given a query, city, and optional proximity center coordinates.
   */
  static async searchPlaces(
    query: string,
    city: string,
    center?: { lat: number; lng: number }
  ): Promise<ApiResult<PlaceSearchResponse>> {
    return placesApi.searchPlaces(query, city, center);
  }

  /**
   * Reverse-geocode latitude/longitude coordinates to place info and address.
   */
  static async reverseGeocode(lat: number, lng: number): Promise<ApiResult<ReverseGeocodeResponse>> {
    return placesApi.reverseGeocode(lat, lng);
  }
}


