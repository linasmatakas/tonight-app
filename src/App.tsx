import React, { Suspense, useCallback, useState } from 'react';
import { AppIntroScreen } from '#domains/intro/ui/AppIntroScreen';
import { AppErrorBoundary } from './shell/AppErrorBoundary';
import { AppRoutePath } from '#shared/types';

const AppWorkspace = React.lazy(() => import('./shell/AppWorkspace'));

function shouldShowInitialIntro(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  return window.location.pathname === AppRoutePath.HOME;
}

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(shouldShowInitialIntro);
  const [isWorkspaceReady, setIsWorkspaceReady] = useState<boolean>(false);

  const actionCompleteIntro = useCallback(() => {
    setShowIntro(false);
  }, []);

  const actionReplayIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  const actionMarkWorkspaceReady = useCallback(() => {
    setIsWorkspaceReady(true);
  }, []);

  return (
    <AppErrorBoundary>
      {/* App Intro / Loading Screen with 4 Drawn Frames */}
      {showIntro && (
        <AppIntroScreen
          onComplete={actionCompleteIntro}
          isAppReady={isWorkspaceReady}
        />
      )}

      {/* Main application workspace downloads and initializes during the intro animation */}
      <div
        className={showIntro ? 'h-screen overflow-hidden pointer-events-none select-none' : undefined}
        aria-hidden={showIntro}
      >
        <Suspense fallback={<div className="min-h-screen bg-app-surface" />}>
          <AppWorkspace
            onReplayIntro={actionReplayIntro}
            onReady={actionMarkWorkspaceReady}
          />
        </Suspense>
      </div>
    </AppErrorBoundary>
  );
}
