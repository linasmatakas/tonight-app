import React, { useCallback, useState } from 'react';
import { AppRoutePath, IntroPhase, StorageKey } from '#shared/types';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';
import { cn } from '#shared/utils/classNames';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { AppIntroScreen } from './AppIntroScreen';

interface AppIntroGateProps {
  isAppReady: boolean;
  children: React.ReactNode;
}

function shouldShowInitialIntro(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  if (window.location.pathname !== AppRoutePath.HOME) {
    return false;
  }
  return getStorageItem(StorageKey.INTRO_SEEN_DATE) !== getUserTonightDate();
}

/**
 * Orchestrates the once-per-tonight intro timeline and mounts the live app workspace
 * inside the final scaled timeline card before seamlessly expanding it to full screen.
 */
export function AppIntroGate({ isAppReady, children }: AppIntroGateProps) {
  const [showIntro, setShowIntro] = useState<boolean>(shouldShowInitialIntro);
  const [introPhase, setIntroPhase] = useState<IntroPhase>(IntroPhase.REEL);

  const actionCompleteIntro = useCallback(() => {
    setStorageItem(StorageKey.INTRO_SEEN_DATE, getUserTonightDate());
    setShowIntro(false);
    // Recalculate map/layout bounds at native 1:1 scale once the mini-site expansion settles
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
  }, []);

  const actionUpdateIntroPhase = useCallback((nextPhase: IntroPhase) => {
    setIntroPhase(nextPhase);
  }, []);

  return (
    <div className={showIntro ? 'intro-timeline-root' : undefined}>
      {showIntro && (
        <AppIntroScreen
          onComplete={actionCompleteIntro}
          onPhaseChange={actionUpdateIntroPhase}
          isAppReady={isAppReady}
        />
      )}

      <div
        className={
          showIntro
            ? cn(
                'intro-app-viewport fixed inset-0 z-[45] h-dvh w-screen overflow-hidden pointer-events-none select-none shadow-2xl',
                introPhase === IntroPhase.EXPANDING && 'intro-app-viewport--expanding',
                introPhase === IntroPhase.QUICK_SKIP && 'intro-app-viewport--quick-skip',
                isAppReady ? 'opacity-100' : 'opacity-0',
              )
            : undefined
        }
        aria-hidden={showIntro}
        inert={showIntro ? true : undefined}
      >
        {children}
      </div>
    </div>
  );
}
