export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RankedCityItem extends Coordinates {
  city: string;
  region: string;
  country: string;
  displayName: string;
  cityToken?: string;
  importance?: number;
  planCount?: number;
}

export interface GooglePlaceLocationBias {
  circle: {
    center: { latitude: number; longitude: number };
    radius: number;
  };
}

export interface GoogleSearchTextPayload {
  textQuery: string;
  pageSize: number;
  locationBias?: GooglePlaceLocationBias;
}

export interface GooglePlaceResult {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  primaryTypeDisplayName?: { text?: string };
}

export interface PhotonFeature {
  properties?: {
    name?: string;
    street?: string;
    housenumber?: string;
    locality?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
    osm_id?: number | string;
    osm_value?: string;
    'name:en'?: string;
    'state:en'?: string;
    'country:en'?: string;
    type?: string;
  };
  geometry?: {
    coordinates?: [number, number];
  };
}

export interface PhotonCityFeature {
  properties?: {
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    'name:en'?: string;
    'state:en'?: string;
    'country:en'?: string;
    osm_value?: string;
    type?: string;
  };
  geometry?: {
    coordinates?: [number, number];
  };
}
