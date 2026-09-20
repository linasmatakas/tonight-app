import { StorageKey, StorageValueMap } from '../types';

/**
 * Checks whether the browser's localStorage API is available in the current context.
 */
export const isStorageAvailable = (): boolean => {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
};

/**
 * Retrieves a strongly-typed item from storage by StorageKey.
 * Parses valid JSON, and gracefully falls back to legacy raw string representation.
 */
export const getStorageItem = <K extends StorageKey>(key: K): StorageValueMap[K] | undefined => {
  if (!isStorageAvailable()) {
    return undefined;
  }
  try {
    const item = localStorage.getItem(key);
    if (item === null || item === undefined) {
      return undefined;
    }
    try {
      return JSON.parse(item) as StorageValueMap[K];
    } catch {
      // Graceful fallback for legacy unquoted string values
      return item as unknown as StorageValueMap[K];
    }
  } catch {
    return undefined;
  }
};

/**
 * Sets a strongly-typed item in storage by StorageKey.
 * Consistently serializes all values with JSON.stringify to prevent inversion on read.
 */
export const setStorageItem = <K extends StorageKey>(key: K, value: StorageValueMap[K]): void => {
  if (!isStorageAvailable()) {
    return;
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable or quota exceeded; fails silently without polluting logs
  }
};

/**
 * Removes an item from storage by StorageKey.
 */
export const removeStorageItem = <K extends StorageKey>(key: K): void => {
  if (!isStorageAvailable()) {
    return;
  }
  try {
    localStorage.removeItem(key);
  } catch {
    // Fails silently if storage is inaccessible
  }
};

/**
 * Clears all items from storage.
 */
export const clearStorage = (): void => {
  if (!isStorageAvailable()) {
    return;
  }
  try {
    localStorage.clear();
  } catch {
    // Fails silently if storage is inaccessible
  }
};
