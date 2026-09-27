import React from 'react';
import { Sparkles, X, ChevronRight } from 'lucide-react';
import { useActivities } from '../../hooks';

export const InAppNotificationToast: React.FC = () => {
  const { currentNotification, dismissNotification, markNotificationClicked } = useActivities();

  if (!currentNotification) {
    return null;
  }

  const handleToastClick = () => {
    markNotificationClicked(currentNotification.id);
    dismissNotification();
  };

  return (
    <aside
      aria-label="New tonight notification"
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] sm:w-96 animate-in slide-in-from-bottom-5 duration-300 pointer-events-auto"
    >
      <div className="relative overflow-hidden rounded-2xl border border-violet-500/40 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-xl ring-1 ring-violet-500/20">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400" />

        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/30">
            <Sparkles className="h-4 w-4" />
          </div>

          <div className="flex-1 min-w-0 pr-6">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
                tonite alert
              </span>
              <span className="text-[10px] text-zinc-500">•</span>
              <span className="text-[10px] text-zinc-400">Just now</span>
            </div>
            <h4 className="text-sm font-semibold text-white leading-tight mb-1 truncate">
              {currentNotification.title}
            </h4>
            <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed">
              {currentNotification.message}
            </p>

            <button
              onClick={handleToastClick}
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors"
            >
              Explore updates <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            onClick={dismissNotification}
            className="absolute top-3 right-3 p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
