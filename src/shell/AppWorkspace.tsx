import React, { useEffect, useMemo } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { subscribeAuthIdentity } from '#domains/auth';
import { createAppRouter } from './router';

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
  const router = useMemo(
    () => createAppRouter({ onReplayIntro }),
    // Create the router instance once; keep context updated via router.update below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    router.update({ context: { onReplayIntro } });
  }, [router, onReplayIntro]);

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
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
