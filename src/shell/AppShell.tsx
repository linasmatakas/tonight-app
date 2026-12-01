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
    <div className="isolate min-h-screen w-full max-w-full overflow-x-hidden bg-wet-asphalt text-content-primary selection:bg-accent-fill selection:text-content-on-accent relative flex flex-col">
      {/* Ambient Taipei Neon Alley & Wet Reflective Asphalt Layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        {/* Overhead neon sign bloom */}
        <div className="absolute -top-36 left-1/4 -translate-x-1/2 w-[780px] h-[420px] bg-accent-fill/6 blur-[140px] rounded-full" />
        <div className="absolute -top-24 right-1/4 translate-x-1/2 w-[680px] h-[400px] bg-accent-secondary-fill/6 blur-[145px] rounded-full" />
        {/* Wet-pavement vertical neon reflection streaks */}
        <div className="absolute top-[16%] left-[12%] w-[180px] h-[72vh] bg-gradient-to-b from-accent-fill/6 via-accent-fill/2 to-transparent blur-[60px] rounded-full" />
        <div className="absolute top-[10%] right-[14%] w-[200px] h-[75vh] bg-gradient-to-b from-accent-secondary-fill/6 via-accent-secondary-fill/2 to-transparent blur-[65px] rounded-full" />
        <div className="absolute bottom-[-8%] left-1/2 -translate-x-1/2 w-[900px] h-[260px] bg-gradient-to-r from-accent-fill/4 via-accent-secondary-fill/4 to-accent-fill/3 blur-[100px] rounded-full" />
        {/* Faint warm streetlamp amber counterbalance */}
        <div className="absolute bottom-[14%] -left-24 w-[420px] h-[320px] bg-warning-fill/4 blur-[125px] rounded-full" />
        {/* Fine dark asphalt aggregate grain */}
        <div className="absolute inset-0 asphalt-grain" />
      </div>

      <AppHeader />

      <main className="relative mx-auto w-full max-w-7xl flex-1 px-page-x pb-6 sm:pb-8 flex flex-col gap-section">
        {children}
      </main>

      <AppFooter />

      {/* Global Modals & Overlays Host */}
      <ModalContainer />
      <ToastContainer />
    </div>
  );
};
