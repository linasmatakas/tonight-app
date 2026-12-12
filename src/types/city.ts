export interface UserLocation {
  city: string;
  region: string;
  country: string;
  displayName: string;
  lat: number;
  lng: number;
}

export interface CityOption extends UserLocation {
  cityToken: string;
  planCount?: number;
}
