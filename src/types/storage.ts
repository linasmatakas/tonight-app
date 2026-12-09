import { CityOption } from './city';
import { ActivityCategory, ScopeFilter, CategoryFilter } from './category';

export interface SavedMapView {
  lat: number;
  lng: number;
  zoom: number;
}

export interface MapPreferences {
  showCrawlRoute?: boolean;
  showWalkHalo?: boolean;
  showListDrawer?: boolean;
  scrollOnHover?: boolean;
  hideControlsHint?: boolean;
  lastViewByKey?: Record<string, SavedMapView>;
}

/**
 * Type-safe Storage Keys and corresponding Value map
 */
export enum StorageKey {
  AUTH_TOKEN = 'tonight_auth_token',
  SELECTED_CITY = 'tonight_selected_city',
  FILTER_SCOPE = 'tonight_filter_scope',
  FILTER_CATEGORY = 'tonight_filter_category',
  INTRO_SEEN_DATE = 'tonight_intro_seen_date',
  MAP_PREFERENCES = 'tonight_map_preferences',
}

export interface StorageValueMap {
  [StorageKey.AUTH_TOKEN]: string;
  [StorageKey.SELECTED_CITY]: CityOption;
  [StorageKey.FILTER_SCOPE]: ScopeFilter;
  [StorageKey.FILTER_CATEGORY]: CategoryFilter | ActivityCategory[];
  [StorageKey.INTRO_SEEN_DATE]: string;
  [StorageKey.MAP_PREFERENCES]: MapPreferences;
}
