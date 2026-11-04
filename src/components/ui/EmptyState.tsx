import React from 'react';
import { motion } from 'motion/react';
import { ButtonVariant, ButtonSize } from '#shared/types';
import { Button } from './Button';
import { ANIMATION_DURATION, ANIMATION_SCALE, ANIMATION_EASING } from '#shared/utils/animations';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    variant?: ButtonVariant;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className = '',
  compact = false,
}: EmptyStateProps): React.ReactElement {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: ANIMATION_SCALE.SURFACE }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: ANIMATION_DURATION.PANEL, ease: ANIMATION_EASING.DECELERATE }}
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 text-center ${
        compact ? 'py-8 px-4' : 'py-12 sm:py-16 px-6'
      } ${className}`}
    >
      {icon && (
        <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600/15 to-indigo-600/15 border border-violet-500/20 text-violet-400 mb-4 shadow-inner">
          {icon}
        </div>
      )}

      <h3 className="text-sm sm:text-base font-bold text-zinc-100 max-w-md">
        {title}
      </h3>

      {description && (
        <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 max-w-sm leading-relaxed">
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action && (
            <Button
              variant={action.variant || ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              onClick={action.onClick}
              leftIcon={action.icon}
            >
              {action.label}
            </Button>
          )}

          {secondaryAction && (
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              onClick={secondaryAction.onClick}
              leftIcon={secondaryAction.icon}
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </motion.div>
  );
}
