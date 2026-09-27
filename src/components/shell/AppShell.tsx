import React from 'react';
import { Header } from './Header';
import { AppFooter } from './AppFooter';
import { ModalContainer } from './ModalContainer';
import { InAppNotificationToast } from './InAppNotificationToast';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-black text-zinc-100 selection:bg-violet-500 selection:text-white relative flex flex-col">
      {/* Ambient Nocturnal Atmosphere Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-600/10 blur-[130px] rounded-full" />
        <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-indigo-600/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-10 right-[-100px] w-[600px] h-[600px] bg-amber-500/5 blur-[140px] rounded-full" />
      </div>

      <Header />

      <main className="relative mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        {children}
      </main>

      <AppFooter />

      {/* Global Modals & Overlays Host */}
      <ModalContainer />
      <InAppNotificationToast />
    </div>
  );
};
