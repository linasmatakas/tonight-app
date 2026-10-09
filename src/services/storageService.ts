import { StorageKey, StorageValueMap } from '#shared/types';

export type StorageOperation = 'get' | 'set' | 'remove' | 'clear';

export interface StorageErrorContext {
  operation: StorageOperation;
  key?: string;
  error: unknown;
}

export type StorageErrorHandler = (context: StorageErrorContext) => void;

let globalStorageErrorHandler: StorageErrorHandler | undefined;

/**
 * Registers an observer or diagnostic handler for storage failures (e.g. quota limits, access denial).
 */
export const setStorageErrorHandler = (handler: StorageErrorHandler | undefined): void => {
  globalStorageErrorHandler = handler;
};

const notifyStorageError = (operation: StorageOperation, error: unknown, key?: string): void => {
  if (globalStorageErrorHandler) {
    globalStorageErrorHandler({ operation, key, error });
  } else if (typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
    console.warn(`[storageService] Failed ${operation} on storage key "${key || '*'}"`, error);
  }
};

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
  } catch (error) {
    notifyStorageError('get', error, key);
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
  } catch (error) {
    notifyStorageError('set', error, key);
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
  } catch (error) {
    notifyStorageError('remove', error, key);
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
  } catch (error) {
    notifyStorageError('clear', error);
  }
};
