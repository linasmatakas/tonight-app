import React, { useEffect, useMemo } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { subscribeAuthIdentity, useAuth } from '#domains/auth';
import { appQueryClient } from './queryClient';
import { createAppRouter } from './router';

interface AppWorkspaceProps {
  onReady?: () => void;
}

export default function AppWorkspace({ onReady }: AppWorkspaceProps) {
  const router = useMemo(() => createAppRouter(), []);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    void useAuth.getState().hydrateSession();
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

  return (
    <QueryClientProvider client={appQueryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
