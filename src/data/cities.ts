import { CityOption } from '../types';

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

export interface CityMetadata extends CityOption {
  timezone: string;
  currency: string;
  currencySymbol: string;
  peakEveningHour: string;
  tagline: string;
  countryCode: string;
}

export const SUPPORTED_CITIES_REGISTRY: Record<SupportedCity, CityMetadata> = {
  [SupportedCity.NEW_YORK]: {
    city: 'New York',
    region: 'NY',
    country: 'United States',
    displayName: 'New York, USA',
    lat: 40.7128,
    lng: -74.006,
    timezone: 'America/New_York',
    currency: 'USD',
    currencySymbol: '$',
    peakEveningHour: '8:00 PM',
    tagline: 'The city that never sleeps with late-night spots and Broadway',
    countryCode: 'US',
  },
  [SupportedCity.LONDON]: {
    city: 'London',
    region: 'England',
    country: 'United Kingdom',
    displayName: 'London, UK',
    lat: 51.5074,
    lng: -0.1278,
    timezone: 'Europe/London',
    currency: 'GBP',
    currencySymbol: '£',
    peakEveningHour: '7:30 PM',
    tagline: 'Historic pubs, West End theatres, and cozy riverfront walks',
    countryCode: 'GB',
  },
  [SupportedCity.TOKYO]: {
    city: 'Tokyo',
    region: 'Kanto',
    country: 'Japan',
    displayName: 'Tokyo, Japan',
    lat: 35.6762,
    lng: 139.6503,
    timezone: 'Asia/Tokyo',
    currency: 'JPY',
    currencySymbol: '¥',
    peakEveningHour: '8:30 PM',
    tagline: 'Neon alleys, late-night izakayas, and vibrant arcade culture',
    countryCode: 'JP',
  },
  [SupportedCity.BERLIN]: {
    city: 'Berlin',
    region: 'Berlin',
    country: 'Germany',
    displayName: 'Berlin, Germany',
    lat: 52.52,
    lng: 13.405,
    timezone: 'Europe/Berlin',
    currency: 'EUR',
    currencySymbol: '€',
    peakEveningHour: '9:00 PM',
    tagline: 'Underground nightlife, art collectives, and open spathis',
    countryCode: 'DE',
  },
  [SupportedCity.LOS_ANGELES]: {
    city: 'Los Angeles',
    region: 'CA',
    country: 'United States',
    displayName: 'Los Angeles, USA',
    lat: 34.0522,
    lng: -118.2437,
    timezone: 'America/Los_Angeles',
    currency: 'USD',
    currencySymbol: '$',
    peakEveningHour: '7:30 PM',
    tagline: 'Sunset rooftop lounges, indie film screenings, and taco trucks',
    countryCode: 'US',
  },
  [SupportedCity.PARIS]: {
    city: 'Paris',
    region: 'Île-de-France',
    country: 'France',
    displayName: 'Paris, France',
    lat: 48.8566,
    lng: 2.3522,
    timezone: 'Europe/Paris',
    currency: 'EUR',
    currencySymbol: '€',
    peakEveningHour: '8:30 PM',
    tagline: 'Chic bistros, illuminated bridges, and intimate jazz cellars',
    countryCode: 'FR',
  },
  [SupportedCity.AUSTIN]: {
    city: 'Austin',
    region: 'TX',
    country: 'United States',
    displayName: 'Austin, USA',
    lat: 30.2672,
    lng: -97.7431,
    timezone: 'America/Chicago',
    currency: 'USD',
    currencySymbol: '$',
    peakEveningHour: '8:00 PM',
    tagline: 'Live music capital, food truck parks, and patio breweries',
    countryCode: 'US',
  },
  [SupportedCity.SYDNEY]: {
    city: 'Sydney',
    region: 'NSW',
    country: 'Australia',
    displayName: 'Sydney, Australia',
    lat: -33.8688,
    lng: 151.2093,
    timezone: 'Australia/Sydney',
    currency: 'AUD',
    currencySymbol: 'A$',
    peakEveningHour: '7:00 PM',
    tagline: 'Harbour view bars, coastal evening breezes, and open dining',
    countryCode: 'AU',
  },
  [SupportedCity.TORONTO]: {
    city: 'Toronto',
    region: 'ON',
    country: 'Canada',
    displayName: 'Toronto, Canada',
    lat: 43.6532,
    lng: -79.3832,
    timezone: 'America/Toronto',
    currency: 'CAD',
    currencySymbol: 'C$',
    peakEveningHour: '7:30 PM',
    tagline: 'Multicultural foodie hub, Queen West arts, and lakefront views',
    countryCode: 'CA',
  },
  [SupportedCity.SINGAPORE]: {
    city: 'Singapore',
    region: 'Central',
    country: 'Singapore',
    displayName: 'Singapore',
    lat: 1.3521,
    lng: 103.8198,
    timezone: 'Asia/Singapore',
    currency: 'SGD',
    currencySymbol: 'S$',
    peakEveningHour: '8:00 PM',
    tagline: 'Bustling hawker centers, cocktail sanctuaries, and Supertree light shows',
    countryCode: 'SG',
  },
};

export const SUPPORTED_CITIES_LIST: CityMetadata[] = Object.values(SUPPORTED_CITIES_REGISTRY);

/**
 * Gets city metadata for any supported city, or returns a safe fallback.
 */
export function getCityMetadata(cityName: string): CityMetadata | undefined {
  if (!cityName) {return undefined;}
  const match = Object.values(SUPPORTED_CITIES_REGISTRY).find(
    (c) => c.city.toLowerCase() === cityName.trim().toLowerCase()
  );
  return match;
}

/**
 * Checks if a given city string is in our curated supported registry.
 */
export function isSupportedCity(cityName: string): boolean {
  return Boolean(getCityMetadata(cityName));
}
