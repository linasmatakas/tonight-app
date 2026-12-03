import React, { Suspense, useCallback, useState } from 'react';
import { AppIntroScreen } from '#domains/intro/ui/AppIntroScreen';
import { AppErrorBoundary } from './shell/AppErrorBoundary';
import { AppRoutePath, StorageKey } from '#shared/types';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';
import { getUserTonightDate } from '#shared/utils/tonightCycle';

const AppWorkspace = React.lazy(() => import('./shell/AppWorkspace'));

function shouldShowInitialIntro(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  if (window.location.pathname !== AppRoutePath.HOME) {
    return false;
  }
  return getStorageItem(StorageKey.INTRO_SEEN_DATE) !== getUserTonightDate();
}

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(shouldShowInitialIntro);
  const [isWorkspaceReady, setIsWorkspaceReady] = useState<boolean>(false);

  const actionCompleteIntro = useCallback(() => {
    setStorageItem(StorageKey.INTRO_SEEN_DATE, getUserTonightDate());
    setShowIntro(false);
  }, []);

  const actionMarkWorkspaceReady = useCallback(() => {
    setIsWorkspaceReady(true);
  }, []);

  return (
    <AppErrorBoundary>
      {/* App Intro / Loading Screen with 4 Drawn Frames */}
      {showIntro && <AppIntroScreen onComplete={actionCompleteIntro} isAppReady={isWorkspaceReady} />}

      {/* Main application workspace downloads and initializes during the intro animation */}
      <div
        className={showIntro ? 'h-screen overflow-hidden pointer-events-none select-none' : undefined}
        aria-hidden={showIntro}
      >
        <Suspense fallback={<div className="min-h-screen bg-app-surface" />}>
          <AppWorkspace onReady={actionMarkWorkspaceReady} />
        </Suspense>
      </div>
    </AppErrorBoundary>
  );
}
