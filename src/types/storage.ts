import { CityOption } from './city';
import { ScopeFilter, CategoryFilter } from './category';

/**
 * Type-safe Storage Keys and corresponding Value map
 */
export enum StorageKey {
  AUTH_TOKEN = 'tonight_auth_token',
  SELECTED_CITY = 'tonight_selected_city',
  FILTER_SCOPE = 'tonight_filter_scope',
  FILTER_CATEGORY = 'tonight_filter_category',
}

export interface StorageValueMap {
  [StorageKey.AUTH_TOKEN]: string;
  [StorageKey.SELECTED_CITY]: CityOption;
  [StorageKey.FILTER_SCOPE]: ScopeFilter;
  [StorageKey.FILTER_CATEGORY]: CategoryFilter;
}
