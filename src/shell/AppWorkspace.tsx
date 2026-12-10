import React, { Suspense, useEffect, useMemo } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { appQueryClient } from './queryClient';
import { createAppRouter } from './router';
import { useAuthSessionBridge } from './useAuthSessionBridge';

const DevNetworkPanel = import.meta.env.ENABLE_DEV_TOOLS
  ? React.lazy(() =>
      import('../dev/DevNetworkPanel').then((mod) => ({
        default: mod.DevNetworkPanel,
      })),
    )
  : undefined;

interface AppWorkspaceProps {
  onReady?: () => void;
}

export default function AppWorkspace({ onReady }: AppWorkspaceProps) {
  const router = useMemo(() => createAppRouter(), []);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useAuthSessionBridge();

  return (
    <QueryClientProvider client={appQueryClient}>
      <RouterProvider router={router} />
      {DevNetworkPanel && (
        <Suspense fallback={undefined}>
          <DevNetworkPanel />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
