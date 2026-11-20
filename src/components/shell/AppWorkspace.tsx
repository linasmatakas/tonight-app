import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MainFeed } from '#domains/activities/ui/MainFeed';
import { ToastProvider } from '#context/ToastContext';
import { FiltersProvider } from '#context/FiltersContext';
import { ModalProvider } from '#context/ModalContext';
import { AppShell } from '#shell';

const appQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
      staleTime: 30_000,
    },
  },
});

interface AppWorkspaceProps {
  onReplayIntro: () => void;
  onReady?: () => void;
}

export default function AppWorkspace({ onReplayIntro, onReady }: AppWorkspaceProps) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <QueryClientProvider client={appQueryClient}>
      <ToastProvider>
        <ModalProvider>
          <FiltersProvider>
            <AppShell>
              <MainFeed onReplayIntro={onReplayIntro} />
            </AppShell>
          </FiltersProvider>
        </ModalProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
