import React, { useCallback } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, AlertCircle, AlertTriangle, Sparkles, X, ChevronRight } from 'lucide-react';
import { useToastProgress } from '#shared/hooks/ui';
import { ToastItem, ToastVariant, ToastRole } from '#shared/types';

export interface ToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

interface ToastVariantVisualConfig {
  icon: React.ReactNode;
  titleColorClass: string;
  borderClass: string;
  glowClass: string;
  iconBgClass: string;
  progressGradient: string;
  role: ToastRole;
}

const variantConfig: Record<ToastVariant, ToastVariantVisualConfig> = {
  [ToastVariant.SUCCESS]: {
    icon: <CheckCircle2 className="h-4 w-4" />,
    titleColorClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/40',
    glowClass: 'shadow-emerald-950/20 ring-emerald-500/20',
    iconBgClass: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/30',
    progressGradient: 'from-emerald-500 via-teal-400 to-cyan-400',
    role: ToastRole.STATUS,
  },
  [ToastVariant.ERROR]: {
    icon: <AlertCircle className="h-4 w-4" />,
    titleColorClass: 'text-rose-400',
    borderClass: 'border-rose-500/50',
    glowClass: 'shadow-rose-950/30 ring-rose-500/25',
    iconBgClass: 'bg-rose-500/20 text-rose-300 ring-rose-500/30',
    progressGradient: 'from-rose-500 via-red-500 to-amber-500',
    role: ToastRole.ALERT,
  },
  [ToastVariant.WARNING]: {
    icon: <AlertTriangle className="h-4 w-4" />,
    titleColorClass: 'text-amber-400',
    borderClass: 'border-amber-500/40',
    glowClass: 'shadow-amber-950/20 ring-amber-500/20',
    iconBgClass: 'bg-amber-500/20 text-amber-300 ring-amber-500/30',
    progressGradient: 'from-amber-500 via-orange-400 to-yellow-400',
    role: ToastRole.ALERT,
  },
  [ToastVariant.INFO]: {
    icon: <Sparkles className="h-4 w-4" />,
    titleColorClass: 'text-violet-400',
    borderClass: 'border-violet-500/40',
    glowClass: 'shadow-violet-950/20 ring-violet-500/20',
    iconBgClass: 'bg-violet-500/20 text-violet-300 ring-violet-500/30',
    progressGradient: 'from-violet-500 via-fuchsia-500 to-amber-400',
    role: ToastRole.STATUS,
  },
};

/**
 * Transient status notification card with countdown progress bar,
 * action trigger button, semantic icon badges, and keyboard dismiss.
 */
export const Toast = React.memo(function Toast({
  toast,
  onDismiss,
}: ToastProps): React.ReactElement {
  const config = variantConfig[toast.variant];
  const listenExpire = useCallback(() => {
    onDismiss(toast.id);
  }, [onDismiss, toast.id]);

  const {
    progressBarRef,
    pause: actionPauseProgress,
    resume: actionResumeProgress,
  } = useToastProgress({
    duration: toast.duration,
    onExpire: listenExpire,
  });

  const actionClickAction = () => {
    if (toast.action) {
      toast.action.onClick();
      onDismiss(toast.id);
    }
  };

  const actionDismiss = () => {
    onDismiss(toast.id);
  };

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 16, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.94 }}
      transition={{ type: 'spring', damping: 28, stiffness: 380 }}
      role={config.role}
      aria-live={config.role === ToastRole.ALERT ? 'assertive' : 'polite'}
      onMouseEnter={actionPauseProgress}
      onMouseLeave={actionResumeProgress}
      onFocus={actionPauseProgress}
      onBlur={actionResumeProgress}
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
            <h4 className={`text-sm font-semibold leading-snug break-words ${config.titleColorClass}`}>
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
                onClick={actionClickAction}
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
              onClick={actionDismiss}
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
