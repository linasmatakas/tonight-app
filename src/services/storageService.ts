import { StorageKey, StorageValueMap } from '../types';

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
    } catch {
      // Storage unavailable or quota exceeded; fails silently without polluting logs
    }
  },

  /**
   * Removes an item from storage by StorageKey
   */
  removeItem: <K extends StorageKey>(key: K): void => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Fails silently if storage is inaccessible
    }
  },

  /**
   * Clears all items from storage
   */
  clearAll: (): void => {
    try {
      localStorage.clear();
    } catch {
      // Fails silently if storage is inaccessible
    }
  },
};
