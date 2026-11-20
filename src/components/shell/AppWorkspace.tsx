import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { subscribeAuthIdentity } from '#domains/auth';
import { MainFeed } from '#domains/activities/ui/MainFeed';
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

  useEffect(() => {
    return subscribeAuthIdentity(() => {
      void appQueryClient.invalidateQueries();
    });
  }, []);

  return (
    <QueryClientProvider client={appQueryClient}>
      <AppShell>
        <MainFeed onReplayIntro={onReplayIntro} />
      </AppShell>
    </QueryClientProvider>
  );
}
