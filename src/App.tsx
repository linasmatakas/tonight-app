import React, { Suspense, useCallback, useState } from 'react';
import { AppIntroScreen } from '#domains/intro/ui/AppIntroScreen';

const AppWorkspace = React.lazy(() => import('./components/shell/AppWorkspace'));

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(true);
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
    <>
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
    </>
  );
}
