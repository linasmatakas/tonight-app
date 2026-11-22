import React from 'react';
import { AppHeader } from './AppHeader';
import { AppFooter } from './AppFooter';
import { ModalContainer } from './ModalContainer';
import { ToastContainer } from './ToastContainer';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-app-surface text-content-primary selection:bg-accent-fill selection:text-white relative flex flex-col">
      {/* Ambient Nocturnal Atmosphere Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-600/10 blur-[130px] rounded-full" />
        <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-indigo-600/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-10 right-[-100px] w-[600px] h-[600px] bg-amber-500/5 blur-[140px] rounded-full" />
      </div>

      <AppHeader />

      <main className="relative mx-auto w-full max-w-7xl flex-1 px-page-x py-6 sm:py-8 flex flex-col gap-section">
        {children}
      </main>

      <AppFooter />

      {/* Global Modals & Overlays Host */}
      <ModalContainer />
      <ToastContainer />
    </div>
  );
};
