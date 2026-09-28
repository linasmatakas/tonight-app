import React, { useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, AlertTriangle, Sparkles, X, ChevronRight } from 'lucide-react';
import { useToast, useToastProgress } from '../../hooks';
import { ToastItem, ToastVariant } from '../../types';

interface ToastCardProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

export interface ToastVariantVisualConfig {
  icon: React.ReactNode;
  tagLabel: string;
  tagClass: string;
  borderClass: string;
  glowClass: string;
  iconBgClass: string;
  progressGradient: string;
  role: 'alert' | 'status';
}

const variantConfig: Record<ToastVariant, ToastVariantVisualConfig> = {
  [ToastVariant.SUCCESS]: {
    icon: <CheckCircle2 className="h-4 w-4" />,
    tagLabel: 'Success',
    tagClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/40',
    glowClass: 'shadow-emerald-950/20 ring-emerald-500/20',
    iconBgClass: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/30',
    progressGradient: 'from-emerald-500 via-teal-400 to-cyan-400',
    role: 'status',
  },
  [ToastVariant.ERROR]: {
    icon: <AlertCircle className="h-4 w-4" />,
    tagLabel: 'Action Alert',
    tagClass: 'text-rose-400',
    borderClass: 'border-rose-500/50',
    glowClass: 'shadow-rose-950/30 ring-rose-500/25',
    iconBgClass: 'bg-rose-500/20 text-rose-300 ring-rose-500/30',
    progressGradient: 'from-rose-500 via-red-500 to-amber-500',
    role: 'alert',
  },
  [ToastVariant.WARNING]: {
    icon: <AlertTriangle className="h-4 w-4" />,
    tagLabel: 'Notice',
    tagClass: 'text-amber-400',
    borderClass: 'border-amber-500/40',
    glowClass: 'shadow-amber-950/20 ring-amber-500/20',
    iconBgClass: 'bg-amber-500/20 text-amber-300 ring-amber-500/30',
    progressGradient: 'from-amber-500 via-orange-400 to-yellow-400',
    role: 'alert',
  },
  [ToastVariant.INFO]: {
    icon: <Sparkles className="h-4 w-4" />,
    tagLabel: 'Tonite Alert',
    tagClass: 'text-violet-400',
    borderClass: 'border-violet-500/40',
    glowClass: 'shadow-violet-950/20 ring-violet-500/20',
    iconBgClass: 'bg-violet-500/20 text-violet-300 ring-violet-500/30',
    progressGradient: 'from-violet-500 via-fuchsia-500 to-amber-400',
    role: 'status',
  },
};

const ToastCard: React.FC<ToastCardProps> = React.memo(({ toast, onDismiss }) => {
  const config = variantConfig[toast.variant];
  const handleExpire = useCallback(() => {
    onDismiss(toast.id);
  }, [onDismiss, toast.id]);

  const { progressBarRef, isPaused, pause, resume } = useToastProgress({
    duration: toast.duration,
    onExpire: handleExpire,
  });

  const handleActionClick = () => {
    if (toast.action) {
      toast.action.onClick();
      onDismiss(toast.id);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.94 }}
      transition={{ type: 'spring', damping: 28, stiffness: 380 }}
      role={config.role}
      aria-live={config.role === 'alert' ? 'assertive' : 'polite'}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
      className="pointer-events-auto w-full max-w-sm sm:max-w-md"
    >
      <div
        className={`relative overflow-hidden rounded-2xl border ${config.borderClass} bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-xl ring-1 ${config.glowClass}`}
      >
        {/* Track background */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-zinc-800/40" />

        {/* Dynamic progress countdown bar (shrinks toward 0; persistent static bar when STICKY) */}
        {toast.duration > 0 ? (
          <div
            ref={progressBarRef}
            className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${config.progressGradient} origin-left will-change-transform`}
            style={{ transform: 'scaleX(1)' }}
          />
        ) : (
          <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${config.progressGradient}`} />
        )}

        <div className="flex items-start gap-3">
          {/* Variant Icon */}
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${config.iconBgClass}`}
          >
            {config.icon}
          </div>

          {/* Toast Message & Subtext */}
          <div className="flex-1 min-w-0 pr-6">
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${config.tagClass}`}>
                {config.tagLabel}
              </span>
              <span className="text-[10px] text-zinc-500">•</span>
              <span className="text-[10px] text-zinc-400">
                {toast.duration === 0 ? 'Persistent' : isPaused ? 'Reading paused' : 'Just now'}
              </span>
            </div>

            <h4 className="text-sm font-semibold text-white leading-snug break-words">
              {toast.message}
            </h4>

            {toast.subtext && (
              <p className="mt-1 text-xs text-zinc-300 leading-relaxed break-words">
                {toast.subtext}
              </p>
            )}

            {/* Optional Interactive Action */}
            {toast.action && (
              <button
                type="button"
                onClick={handleActionClick}
                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors focus:outline-none focus:underline"
              >
                <span>{toast.action.label}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Dismiss Button */}
          {toast.dismissible && (
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="absolute top-3 right-3 p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors focus:outline-none focus:ring-1 focus:ring-zinc-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
});

ToastCard.displayName = 'ToastCard';

export const InAppNotificationToast: React.FC = () => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) {
    return undefined;
  }

  return (
    <aside
      aria-label="In-app notifications"
      className="fixed bottom-6 sm:bottom-5 right-4 sm:right-5 z-50 flex flex-col gap-2.5 max-w-sm sm:max-w-md w-[calc(100vw-2rem)] sm:w-96 pointer-events-none pb-[env(safe-area-inset-bottom,0px)]"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </AnimatePresence>
    </aside>
  );
};
