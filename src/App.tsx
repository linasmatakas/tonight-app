import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { FilterProvider } from './context/FilterContext';
import { ActivitiesProvider } from './context/ActivitiesContext';
import { ModalProvider } from './context/ModalContext';
import { AppIntroScreen } from './components/features/intro';
import { MainFeed } from './components/features/activities/MainFeed';

const AppContent: React.FC = () => {
  const [showIntro, setShowIntro] = useState<boolean>(true);

  return (
    <>
      {/* App Intro / Loading Screen with 4 Drawn Frames */}
      {showIntro && (
        <AppIntroScreen
          onComplete={() => setShowIntro(false)}
          isAppReady={true}
        />
      )}

      {/* Main application feed */}
      <div
        className={showIntro ? 'h-screen overflow-hidden pointer-events-none select-none' : undefined}
        aria-hidden={showIntro}
      >
        <MainFeed onReplayIntro={() => setShowIntro(true)} />
      </div>
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ModalProvider>
        <FilterProvider>
          <ActivitiesProvider>
            <AppContent />
          </ActivitiesProvider>
        </FilterProvider>
      </ModalProvider>
    </AuthProvider>
  );
}

