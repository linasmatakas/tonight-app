import { create } from 'zustand';
import { CityOption, StorageKey } from '#shared/types';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';

const DEFAULT_GUEST_CITY: CityOption = {
  city: 'Vilnius',
  region: 'Vilnius',
  country: 'Lithuania',
  displayName: 'Vilnius, Lithuania',
  lat: 54.6872,
  lng: 25.2797,
};

export interface SelectedCityState {
  selectedCity: CityOption;
  /** Monotonic counter incremented strictly on explicit user city selections (not account hydration). */
  userSelectionVersion: number;
  setSelectedCity: (city: CityOption) => void;
  hydrateSelectedCity: (city: CityOption) => void;
}

function resolveInitialCity(): CityOption {
  const saved = getStorageItem(StorageKey.SELECTED_CITY);
  if (
    !saved?.city ||
    typeof saved.lat !== 'number' ||
    typeof saved.lng !== 'number' ||
    !Number.isFinite(saved.lat) ||
    !Number.isFinite(saved.lng)
  ) {
    return DEFAULT_GUEST_CITY;
  }
  return saved;
}

/**
 * Public cross-domain store owning the user's active city/destination selection.
 * Persists to `localStorage` for guests and syncs with the authenticated user's profile via `useAuthSessionBridge`.
 */
export const useSelectedCity = create<SelectedCityState>((set) => ({
  selectedCity: resolveInitialCity(),
  userSelectionVersion: 0,
  setSelectedCity: (city: CityOption) => {
    setStorageItem(StorageKey.SELECTED_CITY, city);
    set((state) => ({ selectedCity: city, userSelectionVersion: state.userSelectionVersion + 1 }));
  },
  hydrateSelectedCity: (city: CityOption) => {
    setStorageItem(StorageKey.SELECTED_CITY, city);
    set({ selectedCity: city });
  },
}));
