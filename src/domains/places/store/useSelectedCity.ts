import { create } from 'zustand';
import { useAuth } from '#domains/auth';
import type { CityOption, UserLocation } from '#shared/types';
import { err, ok, type Result } from '#shared/utils/result';

export interface SelectedCityState {
  /** Signed-in member's canonical DB-backed home location (`undefined` for guests). */
  selectedCity: UserLocation | undefined;
  /** Persists a newly chosen verified city to the signed-in account in DB before updating store state. */
  selectCity: (city: CityOption) => Promise<Result<UserLocation, string>>;
  /** Hydrates or clears `selectedCity` strictly from the authenticated user's canonical location. */
  hydrateSelectedCity: (location: UserLocation | undefined) => void;
}

/**
 * Public cross-domain store owning the signed-in user's canonical DB-backed location (`selectedCity`).
 * Guests hold `undefined` with no fallback city or localStorage persistence.
 */
export const useSelectedCity = create<SelectedCityState>((set) => ({
  selectedCity: undefined,
  selectCity: async (city: CityOption): Promise<Result<UserLocation, string>> => {
    const auth = useAuth.getState();
    if (!auth.user || !auth.token) {
      return err('Please sign in to save your city.');
    }

    const res = await auth.updateProfile({
      cityToken: city.cityToken,
    });

    if (!res.ok) {
      return err(res.error);
    }

    set({ selectedCity: res.user.location });
    return ok(res.user.location);
  },
  hydrateSelectedCity: (location: UserLocation | undefined) => {
    set({ selectedCity: location });
  },
}));
