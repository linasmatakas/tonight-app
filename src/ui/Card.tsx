import React from 'react';
import { CardVariant } from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Card body content. */
  children?: React.ReactNode;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Surface border, elevation, and interactive hover preset. */
  variant?: CardVariant;
  /** Applies compact control radius (`rounded-control`) and standard compact inner padding (`p-3.5`). */
  compact?: boolean;
  /** Applies standard card padding (`p-card sm:p-5`). */
  padded?: boolean;
}

/**
 * Dark-mode surface container supporting semantic surface variants (`DEFAULT`, `SUBTLE`,
 * `ACCENT`, `HIGHLIGHT`, `INTERACTIVE`, `DASHED`)
 * and keyboard-accessible clickable mode when `onClick` is supplied.
 */
export function Card({
  children,
  variant = CardVariant.DEFAULT,
  compact = false,
  padded = false,
  className,
  role,
  tabIndex,
  onKeyDown,
  ...props
}: CardProps): React.ReactElement {
  const variantStyles: Record<CardVariant, string> = {
    [CardVariant.DEFAULT]: 'border border-line-default bg-surface-secondary neon-surface-sheen',
    [CardVariant.SUBTLE]: 'border border-line-subtle bg-surface-primary shadow-sm',
    [CardVariant.ACCENT]: 'border border-accent-fill bg-accent-surface neon-glow-accent',
    [CardVariant.HIGHLIGHT]:
      'border-2 border-accent-secondary-fill bg-surface-secondary ring-1 ring-accent-secondary-line neon-glow-secondary',
    [CardVariant.INTERACTIVE]:
      'border border-line-default bg-surface-secondary neon-surface-sheen hover:border-accent-fill hover:bg-surface-tertiary hover:neon-glow-accent-sm transition-all duration-micro ease-decelerate cursor-pointer',
    [CardVariant.DASHED]:
      'border-2 border-dashed border-line-strong bg-surface-primary hover:border-accent-fill hover:bg-surface-secondary hover:neon-glow-accent-sm transition-all duration-micro ease-decelerate cursor-pointer focus-ring',
  };

  const isClickable = Boolean(props.onClick);

  const actionKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (onKeyDown) {
      onKeyDown(e);
      return;
    }
    if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.currentTarget.click();
    }
  };

  return (
    <div
      {...props}
      role={role ?? (isClickable ? 'button' : undefined)}
      tabIndex={tabIndex ?? (isClickable ? 0 : undefined)}
      onKeyDown={onKeyDown ?? (isClickable ? actionKeyDown : undefined)}
      className={cn(
        'text-content-primary',
        compact ? 'rounded-control p-3.5' : 'rounded-surface',
        !compact && padded && 'p-card sm:p-5',
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </div>
  );
}
