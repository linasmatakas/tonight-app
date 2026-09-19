import { PlaceSearchResult, PlaceSource } from './suggestion';

export interface PlaceSearchResponse {
  results: PlaceSearchResult[];
  source?: PlaceSource;
}

export interface ReverseGeocodeResponse {
  city?: string;
  region?: string;
  country?: string;
  displayName: string;
  address?: string;
  name?: string;
}

export type ReverseGeocodeResult = ReverseGeocodeResponse;

export interface VenueMarkerOptions {
  title: string;
  subtitle?: string;
  lat: number;
  lng: number;
}
