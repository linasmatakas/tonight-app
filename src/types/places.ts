import { PlaceSearchResult, PlaceSource } from './suggestion';
import { CityOption } from './city';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface CityCoordinates extends Coordinates {
  zoom: number;
}

export interface CityAutocompleteResponse {
  results: CityOption[];
}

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

export interface VenueMarkerOptions extends Coordinates {
  title: string;
  subtitle?: string;
}

export enum RoutingSource {
  OPENROUTESERVICE = 'openrouteservice',
  FALLBACK = 'fallback',
}

export interface WalkingRouteLeg {
  distanceMeters: number;
  durationSeconds: number;
  midpoint: [number, number];
}

export interface WalkingRouteRequest {
  stops: Coordinates[];
}

export interface WalkingRouteResponse {
  source: RoutingSource;
  path: [number, number][];
  legs: WalkingRouteLeg[];
}

export interface WalkIsochroneResponse {
  source: RoutingSource;
  minutes: number;
  polygon?: [number, number][];
}
