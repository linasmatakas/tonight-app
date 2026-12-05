import React from 'react';
import { motion } from 'motion/react';
import { ButtonVariant, ButtonSize } from '#shared/types';
import { Button } from './Button';
import { Stack } from './layout/Stack';
import { Row } from './layout/Row';
import { ANIMATION_DURATION, ANIMATION_SCALE, ANIMATION_EASING } from '#shared/utils/animations';
import { cn } from '#shared/utils/classNames';

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  variant?: ButtonVariant;
  isLoading?: boolean;
  disabled?: boolean;
}

export interface EmptyStateSecondaryAction {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
}

export interface EmptyStateProps {
  /** Optional leading icon rendered inside the gradient emblem badge. */
  icon?: React.ReactNode;
  /** Primary empty-state headline. */
  title: string;
  /** Supporting explanation or next-step guidance. */
  description?: string;
  /** Primary call-to-action button configuration. */
  action?: EmptyStateAction;
  /** Secondary action button configuration (e.g. Reset Filters). */
  secondaryAction?: EmptyStateSecondaryAction;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Condenses vertical padding for inline cards and sidebars. */
  compact?: boolean;
}

/**
 * Zero-results placeholder displaying an optional icon emblem, headline,
 * supporting copy, action buttons, or a condensed `compact` layout.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  compact = false,
}: EmptyStateProps): React.ReactElement {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: ANIMATION_SCALE.SURFACE }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: ANIMATION_DURATION.PANEL, ease: ANIMATION_EASING.DECELERATE }}
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-surface border border-dashed border-line-default bg-surface-secondary text-center',
        compact ? 'py-8 px-4' : 'py-12 sm:py-16 px-6',
        className,
      )}
    >
      {icon && (
        <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-surface bg-accent-surface border border-accent-line text-accent-content shadow-inner">
          {icon}
        </div>
      )}

      <Stack center xs>
        <h3 className="text-body sm:text-subheading font-bold text-content-primary max-w-md">{title}</h3>

        {description && (
          <p className="text-body-small sm:text-body text-content-muted max-w-sm leading-relaxed">{description}</p>
        )}
      </Stack>

      {(action || secondaryAction) && (
        <Row wrap center sm>
          {action && (
            <Button
              variant={action.variant || ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              isLoading={action.isLoading}
              disabled={action.disabled}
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
        </Row>
      )}
    </motion.div>
  );
}
