import React from 'react';
import { Shield, Sparkles } from 'lucide-react';

export const AppFooter: React.FC = () => {
  return (
    <footer className="relative mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 border-t border-zinc-900 text-center text-xs text-zinc-500 space-y-2">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-zinc-400">
        <span className="flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-violet-400" />
          100% Anonymous Sharing
        </span>
        <span className="hidden sm:inline text-zinc-700">•</span>
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          3 Activities Nightly Limit
        </span>
        <span className="hidden sm:inline text-zinc-700">•</span>
        <span>Local & Global Discovery</span>
      </div>
      <p>© {new Date().getFullYear()} tonite — What's the move tonight?</p>
    </footer>
  );
};
