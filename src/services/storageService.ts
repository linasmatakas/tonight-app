import { CityOption, ScopeFilter, CategoryFilter } from '../types';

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

export const storageService = {
  /**
   * Retrieves a strongly-typed item from storage by StorageKey
   */
  getItem: <K extends StorageKey>(key: K): StorageValueMap[K] | undefined => {
    try {
      const item = localStorage.getItem(key);
      if (item === null || item === undefined) {return undefined;}
      try {
        return JSON.parse(item) as StorageValueMap[K];
      } catch {
        return item as unknown as StorageValueMap[K];
      }
    } catch {
      return undefined;
    }
  },

  /**
   * Sets a strongly-typed item in storage by StorageKey
   */
  setItem: <K extends StorageKey>(key: K, value: StorageValueMap[K]): void => {
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch (e) {
      console.warn(`Failed to set item ${key} in storage:`, e);
    }
  },

  /**
   * Removes an item from storage by StorageKey
   */
  removeItem: <K extends StorageKey>(key: K): void => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn(`Failed to remove item ${key} from storage:`, e);
    }
  },

  /**
   * Clears all items from storage
   */
  clearAll: (): void => {
    try {
      localStorage.clear();
    } catch (e) {
      console.warn('Failed to clear storage:', e);
    }
  },
};
