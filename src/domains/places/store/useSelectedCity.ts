import { create } from 'zustand';
import { CityOption, StorageKey } from '#shared/types';
import { POPULAR_CITIES } from '#shared/data/categories';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';

export interface SelectedCityState {
  selectedCity: CityOption;
  setSelectedCity: (city: CityOption) => void;
}

function resolveInitialCity(): CityOption {
  const saved = getStorageItem(StorageKey.SELECTED_CITY);
  if (saved) {
    const matched = POPULAR_CITIES.find(
      (c) => c.city.toLowerCase() === saved.city.toLowerCase()
    );
    return matched ?? saved;
  }
  return POPULAR_CITIES[0];
}

/**
 * Public cross-domain store owning the user's active city/destination selection.
 */
export const useSelectedCity = create<SelectedCityState>((set) => ({
  selectedCity: resolveInitialCity(),
  setSelectedCity: (city: CityOption) => {
    setStorageItem(StorageKey.SELECTED_CITY, city);
    set({ selectedCity: city });
  },
}));
