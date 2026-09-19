export interface CityOption {
  city: string;
  region: string;
  country: string;
  displayName: string;
  lat?: number;
  lng?: number;
  timezone?: string;
  currency?: string;
  currencySymbol?: string;
  peakEveningHour?: string;
  tagline?: string;
}

export interface CityMetadata extends CityOption {
  timezone: string;
  currency: string;
  currencySymbol: string;
  peakEveningHour: string;
  tagline: string;
  countryCode: string;
}

export enum SupportedCity {
  NEW_YORK = 'New York',
  LONDON = 'London',
  TOKYO = 'Tokyo',
  BERLIN = 'Berlin',
  LOS_ANGELES = 'Los Angeles',
  PARIS = 'Paris',
  AUSTIN = 'Austin',
  SYDNEY = 'Sydney',
  TORONTO = 'Toronto',
  SINGAPORE = 'Singapore',
}
