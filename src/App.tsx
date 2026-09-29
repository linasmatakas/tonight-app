import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { FilterProvider } from './context/FilterContext';
import { ActivitiesProvider } from './context/ActivitiesContext';
import { ModalProvider } from './context/ModalContext';
import { AppIntroScreen } from './components/features/intro';
import { MainFeed } from './components/features/activities';
import { AppShell } from './components/shell';

const AppContent: React.FC = () => {
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const actionCompleteIntro = () => {
    setShowIntro(false);
  };

  const actionReplayIntro = () => {
    setShowIntro(true);
  };

  return (
    <>
      {/* App Intro / Loading Screen with 4 Drawn Frames */}
      {showIntro && (
        <AppIntroScreen
          onComplete={actionCompleteIntro}
          isAppReady={true}
        />
      )}

      {/* Main application shell and feed */}
      <div
        className={showIntro ? 'h-screen overflow-hidden pointer-events-none select-none' : undefined}
        aria-hidden={showIntro}
      >
        <AppShell>
          <MainFeed onReplayIntro={actionReplayIntro} />
        </AppShell>
      </div>
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ModalProvider>
          <FilterProvider>
            <ActivitiesProvider>
              <AppContent />
            </ActivitiesProvider>
          </FilterProvider>
        </ModalProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
