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
 * `ELEVATED`, `ACCENT`, `HIGHLIGHT`, `GLASS`, `INTERACTIVE`, `DASHED`)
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
    [CardVariant.DEFAULT]: 'border border-line-subtle bg-surface-secondary shadow-lg',
    [CardVariant.SUBTLE]: 'border border-line-subtle bg-surface-primary shadow-sm',
    [CardVariant.ELEVATED]:
      'border border-accent-line bg-surface-secondary shadow-xl',
    [CardVariant.ACCENT]: 'border border-line-focus bg-accent-surface shadow-xl',
    [CardVariant.HIGHLIGHT]:
      'border-2 border-warning-fill bg-surface-secondary ring-1 ring-warning-line shadow-xl',
    [CardVariant.GLASS]: 'border border-line-subtle bg-surface-primary shadow-lg',
    [CardVariant.INTERACTIVE]:
      'border border-line-subtle bg-surface-secondary shadow-md hover:border-line-focus hover:bg-surface-tertiary hover:shadow-xl transition-all duration-micro ease-decelerate cursor-pointer',
    [CardVariant.DASHED]:
      'border-2 border-dashed border-line-default bg-surface-primary hover:border-line-focus hover:bg-surface-secondary transition-all duration-micro ease-decelerate cursor-pointer focus-ring',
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
        className
      )}
    >
      {children}
    </div>
  );
}

