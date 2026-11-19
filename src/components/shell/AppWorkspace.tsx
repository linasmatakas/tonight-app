import React, { useEffect } from 'react';
import { AuthProvider } from '#context/AuthContext';
import { ToastProvider } from '#context/ToastContext';
import { FiltersProvider } from '#context/FiltersContext';
import { ActivitiesProvider } from '#context/ActivitiesContext';
import { ModalProvider } from '#context/ModalContext';
import { MainFeed } from '#features/activities';
import { AppShell } from '#shell';

interface AppWorkspaceProps {
  onReplayIntro: () => void;
  onReady?: () => void;
}

export default function AppWorkspace({ onReplayIntro, onReady }: AppWorkspaceProps) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <AuthProvider>
      <ToastProvider>
        <ModalProvider>
          <FiltersProvider>
            <ActivitiesProvider>
              <AppShell>
                <MainFeed onReplayIntro={onReplayIntro} />
              </AppShell>
            </ActivitiesProvider>
          </FiltersProvider>
        </ModalProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
