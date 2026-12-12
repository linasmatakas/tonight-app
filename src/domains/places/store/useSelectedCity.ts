import { create } from 'zustand';
import { useAuth } from '#domains/auth';
import { CityOption } from '#shared/types';
import { formatCityDisplayName } from '#shared/utils/geo';
import { err, ok, type Result } from '#shared/utils/result';

export interface SelectedCityState {
  /** Signed-in member's DB-backed home city (`undefined` for guests and cityless accounts). */
  selectedCity: CityOption | undefined;
  /** Persists a newly chosen city to the signed-in account in DB before updating store state. */
  selectCity: (city: CityOption) => Promise<Result<CityOption, string>>;
  /** Hydrates or clears `selectedCity` strictly from the authenticated user record. */
  hydrateSelectedCity: (city: CityOption | undefined) => void;
}

/**
 * Public cross-domain store owning the signed-in user's DB-backed account city (`selectedCity`).
 * Guests and accounts without a saved city hold `undefined` with no fallback city or localStorage persistence.
 */
export const useSelectedCity = create<SelectedCityState>((set) => ({
  selectedCity: undefined,
  selectCity: async (city: CityOption): Promise<Result<CityOption, string>> => {
    const auth = useAuth.getState();
    if (!auth.user || !auth.token) {
      return err('Please sign in to save your city.');
    }
    if (!city.cityToken) {
      return err('Please select a verified city from the search list.');
    }

    const res = await auth.updateProfile({
      cityToken: city.cityToken,
    });

    if (!res.ok) {
      return err(res.error);
    }

    const canonicalRegion = res.user.cityRegion || res.user.city;
    const canonicalCountry = res.user.cityCountry || '';
    const canonicalCity: CityOption = {
      city: res.user.city,
      region: canonicalRegion,
      country: canonicalCountry,
      displayName: formatCityDisplayName(res.user.city, canonicalRegion, canonicalCountry),
      lat: res.user.cityLat,
      lng: res.user.cityLng,
      cityToken: city.cityToken,
    };

    set({ selectedCity: canonicalCity });
    return ok(canonicalCity);
  },
  hydrateSelectedCity: (city: CityOption | undefined) => {
    set({ selectedCity: city });
  },
}));
