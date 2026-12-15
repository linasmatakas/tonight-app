import { useEffect } from 'react';
import { subscribeAuthIdentity, useAuth } from '#domains/auth';
import { resetActivityViewerCache } from '#domains/activities';
import { useSelectedCity } from '#domains/places';
import { useToast } from '#shared/store/ui';
import { ToastVariant } from '#shared/types';
import { appQueryClient } from './queryClient';

/**
 * Shell-level lifecycle bridge wiring `#domains/auth` into app boot hydration,
 * transient failure retry toasts, non-destructive `appQueryClient` sync,
 * and synchronous account -> `selectedCity` hydration (clearing on logout).
 */
export function useAuthSessionBridge(): void {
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

    // Kick off session hydration first so `loading` transitions to `true` synchronously
    // before `subscribeAuthIdentity` records its initial settled signature.
    runHydrate();

    const initialAuth = useAuth.getState();
    if (!initialAuth.loading) {
      useSelectedCity.getState().hydrateSelectedCity(initialAuth.user?.location);
    }

    const unsubscribe = subscribeAuthIdentity(({ accountChanged, isInitialBoot }) => {
      if (accountChanged) {
        if (!isInitialBoot) {
          resetActivityViewerCache(appQueryClient);
        }
        useSelectedCity.getState().hydrateSelectedCity(useAuth.getState().user?.location);
        return;
      }
      void appQueryClient.invalidateQueries();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
}
