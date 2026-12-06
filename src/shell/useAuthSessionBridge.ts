import { useEffect } from 'react';
import { subscribeAuthIdentity, useAuth } from '#domains/auth';
import { useToast } from '#shared/store/ui';
import { ToastVariant } from '#shared/types';
import { appQueryClient } from './queryClient';

/**
 * Shell-level lifecycle bridge wiring `#domains/auth` into app boot hydration,
 * transient failure retry toasts, and `appQueryClient` cache synchronization.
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
}
