import { useEffect } from 'react';
import { subscribeAuthIdentity, useAuth } from '#domains/auth';
import { resetActivityViewerCache } from '#domains/activities';
import { useSelectedCity } from '#domains/places';
import { useToast } from '#shared/store/ui';
import { ToastVariant, type CityOption, type User } from '#shared/types';
import { formatCityDisplayName } from '#shared/utils/geo';
import { appQueryClient } from './queryClient';

function extractAccountCity(user: User): CityOption {
  const region = user.cityRegion || user.city;
  const country = user.cityCountry || '';
  const displayName = formatCityDisplayName(user.city, region, country);
  return {
    city: user.city,
    region,
    country,
    displayName,
    lat: user.cityLat,
    lng: user.cityLng,
  };
}

/**
 * Shell-level lifecycle bridge wiring `#domains/auth` into app boot hydration,
 * transient failure retry toasts, non-destructive `appQueryClient` sync,
 * and synchronous account -> `selectedCity` hydration (clearing on logout).
 */
export function useAuthSessionBridge(): void {
  useEffect(() => {
    const initialAuth = useAuth.getState();
    if (!initialAuth.loading) {
      useSelectedCity
        .getState()
        .hydrateSelectedCity(initialAuth.user ? extractAccountCity(initialAuth.user) : undefined);
    }

    const unsubscribe = subscribeAuthIdentity(({ accountChanged, isInitialBoot }) => {
      if (accountChanged) {
        if (!isInitialBoot) {
          resetActivityViewerCache(appQueryClient);
        }
        const nextUser = useAuth.getState().user;
        useSelectedCity.getState().hydrateSelectedCity(nextUser ? extractAccountCity(nextUser) : undefined);
        return;
      }
      void appQueryClient.invalidateQueries();
    });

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
      unsubscribe();
    };
  }, []);
}
