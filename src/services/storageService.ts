import { MapPreferences, SavedMapView, StorageKey, StorageValueMap } from '#shared/types';
import { trySync } from '#shared/utils/result';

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
  const readRes = trySync(() => localStorage.getItem(key));
  if (!readRes.ok || readRes.data === null || readRes.data === undefined) {
    return undefined;
  }
  const parsedRes = trySync(() => JSON.parse(readRes.data as string) as StorageValueMap[K]);
  return parsedRes.ok ? parsedRes.data : (readRes.data as unknown as StorageValueMap[K]);
};

/**
 * Sets a strongly-typed item in storage by StorageKey.
 * Consistently serializes all values with JSON.stringify to prevent inversion on read.
 */
export const setStorageItem = <K extends StorageKey>(key: K, value: StorageValueMap[K]): void => {
  if (!isStorageAvailable()) {
    return;
  }
  // Ignore storage quota or access errors in restricted browsing contexts
  trySync(() => localStorage.setItem(key, JSON.stringify(value)));
};

/**
 * Removes an item from storage by StorageKey.
 */
export const removeStorageItem = <K extends StorageKey>(key: K): void => {
  if (!isStorageAvailable()) {
    return;
  }
  // Ignore storage access errors in restricted browsing contexts
  trySync(() => localStorage.removeItem(key));
};

const MAX_SAVED_MAP_VIEWS = 12;

/**
 * Reads persisted map UI preferences, defaulting to an empty object.
 */
export const getMapPreferences = (): MapPreferences => {
  return getStorageItem(StorageKey.MAP_PREFERENCES) ?? {};
};

/**
 * Merges a partial preference update into `StorageKey.MAP_PREFERENCES`.
 */
export const patchMapPreferences = (patch: Partial<MapPreferences>): void => {
  const prev = getMapPreferences();
  setStorageItem(StorageKey.MAP_PREFERENCES, { ...prev, ...patch });
};

/**
 * Persists the last map center/zoom for a scope/city key, capping stored entries
 * to the most recently visited views so localStorage stays bounded.
 */
export const saveMapViewPreference = (key: string, view: SavedMapView): void => {
  const prev = getMapPreferences();
  const entries = Object.entries(prev.lastViewByKey ?? {}).filter(([existingKey]) => existingKey !== key);
  entries.push([
    key,
    {
      lat: Number(view.lat.toFixed(5)),
      lng: Number(view.lng.toFixed(5)),
      zoom: Number(view.zoom.toFixed(2)),
    },
  ]);
  const trimmed = entries.slice(-MAX_SAVED_MAP_VIEWS);
  setStorageItem(StorageKey.MAP_PREFERENCES, {
    ...prev,
    lastViewByKey: Object.fromEntries(trimmed),
  });
};
