import { useEffect, useRef } from 'react';
import { subscribeAuthIdentity, useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useToast } from '#shared/store/ui';
import { ToastVariant } from '#shared/types';
import { appQueryClient } from './queryClient';

/**
 * Shell-level lifecycle bridge wiring `#domains/auth` into app boot hydration,
 * transient failure retry toasts, `appQueryClient` cache synchronization,
 * and bidirectional `selectedCity` <-> user account persistence.
 */
export function useAuthSessionBridge(): void {
  const user = useAuth((s) => s.user);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const userSelectionVersion = useSelectedCity((s) => s.userSelectionVersion);
  const hydratedAccountIdRef = useRef<number | undefined>(undefined);
  const lastPersistedVersionRef = useRef(0);

  useEffect(() => {
    let active = true;

    const runHydrate = () => {
      void useAuth
        .getState()
        .hydrateSession()
        .then((res) => {
          if (!active || res.ok) {
            return;
          }
          useToast.getState().triggerToast('Couldn’t restore session', res.error, ToastVariant.WARNING, {
            action: { label: 'Retry', onClick: runHydrate },
          });
        });
    };

    runHydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return subscribeAuthIdentity(({ accountChanged }) => {
      if (accountChanged) {
        void appQueryClient.cancelQueries();
        appQueryClient.removeQueries();
        return;
      }
      void appQueryClient.invalidateQueries();
    });
  }, []);

  // Hydrate selectedCity from the authenticated account once per signed-in user session
  useEffect(() => {
    if (!user) {
      hydratedAccountIdRef.current = undefined;
      return;
    }
    if (hydratedAccountIdRef.current === user.id) {
      return;
    }
    hydratedAccountIdRef.current = user.id;

    if (user.city) {
      const region = user.cityRegion || user.city;
      const country = user.cityCountry || '';
      const displayName = country ? `${user.city}, ${country}` : user.city;
      useSelectedCity.getState().hydrateSelectedCity({
        city: user.city,
        region,
        country,
        displayName,
        ...(user.cityLat !== undefined ? { lat: user.cityLat } : {}),
        ...(user.cityLng !== undefined ? { lng: user.cityLng } : {}),
      });
    }
  }, [user]);

  // Persist explicit user city selections back to the signed-in user's account
  useEffect(() => {
    if (!user || userSelectionVersion === 0 || userSelectionVersion === lastPersistedVersionRef.current) {
      return;
    }
    lastPersistedVersionRef.current = userSelectionVersion;

    const matchesAccount =
      (user.city ?? '').toLowerCase() === selectedCity.city.toLowerCase() &&
      user.cityLat === selectedCity.lat &&
      user.cityLng === selectedCity.lng;

    if (matchesAccount) {
      return;
    }

    void useAuth.getState().updateProfile({
      city: selectedCity.city,
      cityRegion: selectedCity.region,
      cityCountry: selectedCity.country,
      ...(selectedCity.lat !== undefined ? { cityLat: selectedCity.lat } : {}),
      ...(selectedCity.lng !== undefined ? { cityLng: selectedCity.lng } : {}),
    });
  }, [user, selectedCity, userSelectionVersion]);
}
