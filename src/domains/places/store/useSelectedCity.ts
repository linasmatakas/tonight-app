import { create } from 'zustand';
import { useAuth } from '#domains/auth';
import { CityOption } from '#shared/types';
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
    if (city.lat === undefined || city.lng === undefined) {
      return err('Please select a verified city with valid coordinates.');
    }

    const res = await auth.updateProfile({
      city: city.city,
      cityRegion: city.region,
      cityCountry: city.country,
      cityLat: city.lat,
      cityLng: city.lng,
    });

    if (!res.ok) {
      return err(res.error);
    }

    set({ selectedCity: city });
    return ok(city);
  },
  hydrateSelectedCity: (city: CityOption | undefined) => {
    set({ selectedCity: city });
  },
}));
