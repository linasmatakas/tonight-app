import React, { Suspense, useCallback, useState } from 'react';
import { AppIntroGate } from '#domains/intro/ui/AppIntroGate';
import { AppErrorBoundary } from './shell/AppErrorBoundary';

const AppWorkspace = React.lazy(() => import('./shell/AppWorkspace'));

export default function App() {
  const [isWorkspaceReady, setIsWorkspaceReady] = useState(false);

  const actionMarkWorkspaceReady = useCallback(() => {
    setIsWorkspaceReady(true);
  }, []);

  return (
    <AppErrorBoundary>
      <AppIntroGate isAppReady={isWorkspaceReady}>
        <Suspense fallback={<div className="min-h-screen bg-app-surface" />}>
          <AppWorkspace onReady={actionMarkWorkspaceReady} />
        </Suspense>
      </AppIntroGate>
    </AppErrorBoundary>
  );
}
