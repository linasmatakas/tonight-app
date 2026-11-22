import React, { useCallback } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, AlertCircle, AlertTriangle, Sparkles, X, ChevronRight } from 'lucide-react';
import { useToastProgress } from '#shared/hooks/ui';
import { ToastItem, ToastVariant, ToastRole, IconSize, LayoutAlign, ButtonVariant, ButtonSize } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Row } from '../layout/Row';
import { Stack } from '../layout/Stack';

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
    icon: <Icon icon={CheckCircle2} size={IconSize.MD} />,
    titleColorClass: 'text-success-content',
    borderClass: 'border-success-line',
    glowClass: 'ring-success-line',
    iconBgClass: 'bg-success-surface text-success-content ring-success-line',
    progressGradient: 'from-success-fill via-success-content to-accent-content',
    role: ToastRole.STATUS,
  },
  [ToastVariant.ERROR]: {
    icon: <Icon icon={AlertCircle} size={IconSize.MD} />,
    titleColorClass: 'text-danger-content',
    borderClass: 'border-danger-line',
    glowClass: 'ring-danger-line',
    iconBgClass: 'bg-danger-surface text-danger-content ring-danger-line',
    progressGradient: 'from-danger-fill via-danger-content to-warning-fill',
    role: ToastRole.ALERT,
  },
  [ToastVariant.WARNING]: {
    icon: <Icon icon={AlertTriangle} size={IconSize.MD} />,
    titleColorClass: 'text-warning-content',
    borderClass: 'border-warning-line',
    glowClass: 'ring-warning-line',
    iconBgClass: 'bg-warning-surface text-warning-content ring-warning-line',
    progressGradient: 'from-warning-fill via-warning-content to-accent-content',
    role: ToastRole.ALERT,
  },
  [ToastVariant.INFO]: {
    icon: <Icon icon={Sparkles} size={IconSize.MD} />,
    titleColorClass: 'text-accent-content',
    borderClass: 'border-accent-line',
    glowClass: 'ring-accent-line',
    iconBgClass: 'bg-accent-surface text-accent-content ring-accent-line',
    progressGradient: 'from-accent-fill via-accent-content to-warning-fill',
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
        className={cn(
          'relative overflow-hidden rounded-surface border bg-surface-primary p-card shadow-2xl ring-1',
          config.borderClass,
          config.glowClass
        )}
      >
        {/* Track background */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-surface-tertiary" />

        {/* Dynamic progress countdown bar (shrinks toward 0; persistent static bar when STICKY) */}
        {toast.duration > 0 ? (
          <div
            ref={(el) => {
              progressBarRef.current = el ?? undefined;
            }}
            className={cn(
              'absolute top-0 left-0 right-0 h-1 bg-gradient-to-r origin-left will-change-transform',
              config.progressGradient
            )}
            style={{ transform: 'scaleX(1)' }}
          />
        ) : (
          <div className={cn('absolute top-0 left-0 right-0 h-1 bg-gradient-to-r', config.progressGradient)} />
        )}

        <Row align={LayoutAlign.START} md>
          {/* Variant Icon */}
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-control ring-1',
              config.iconBgClass
            )}
          >
            {config.icon}
          </div>

          {/* Toast Message & Subtext */}
          <div className="flex-1 min-w-0 pr-6">
            <Stack xs>
              <h4 className={cn('text-body font-semibold leading-snug break-words', config.titleColorClass)}>
                {toast.message}
              </h4>

              {toast.subtext && (
                <p className="text-body-small text-content-secondary leading-relaxed break-words">
                  {toast.subtext}
                </p>
              )}

              {/* Optional Interactive Action */}
              {toast.action && (
                <Button
                  variant={ButtonVariant.LINK}
                  size={ButtonSize.SM}
                  onClick={actionClickAction}
                  rightIcon={<Icon icon={ChevronRight} size={IconSize.SM} />}
                  className="self-start no-underline"
                >
                  {toast.action.label}
                </Button>
              )}
            </Stack>
          </div>

          {/* Dismiss Button */}
          {toast.dismissible && (
            <IconButton
              variant={ButtonVariant.GHOST}
              size={ButtonSize.XS}
              onClick={actionDismiss}
              className="absolute top-3 right-3"
              aria-label="Dismiss notification"
              icon={<Icon icon={X} size={IconSize.MD} />}
            />
          )}
        </Row>
      </div>
    </motion.div>
  );
});
