import React from 'react';
import { X } from 'lucide-react';
import { BadgeVariant, BadgeSize, DotSize, DotTone, IconSize } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { Dot } from './Dot';
import { Icon } from './Icon';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Semantic color palette. */
  variant?: BadgeVariant;
  /** Compact typography and padding scale. */
  size?: BadgeSize;
  /** Renders a leading status indicator dot. */
  dot?: boolean;
  /** Optional Tailwind background class overriding the default status dot color. */
  dotColor?: string;
  /** Optional leading icon rendered before the label. */
  leftIcon?: React.ReactNode;
  /** Optional trailing icon rendered after the label. */
  rightIcon?: React.ReactNode;
  /** When provided, renders an accessible dismiss button at the trailing edge. */
  onRemove?: () => void;
  /** Accessible `aria-label` applied to the dismiss button when `onRemove` is provided. */
  removeLabel?: string;
  /** Optional click handler for interactive badge tags. */
  onClick?: (e: React.MouseEvent<HTMLSpanElement>) => void;
  /** Optional hover tooltip text. */
  title?: string;
  /** Uses compact corners (`rounded-compact`) instead of full pill shape. */
  compact?: boolean;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Badge text or inline content. */
  children?: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  [BadgeVariant.DEFAULT]: 'bg-surface-tertiary text-content-secondary border-line-strong',
  [BadgeVariant.MUTED]: 'bg-surface-secondary text-content-muted border-line-default',
  [BadgeVariant.VIOLET]: 'bg-accent-surface text-accent-content border-accent-line',
  [BadgeVariant.AMBER]: 'bg-warning-surface text-warning-content border-warning-line',
  [BadgeVariant.EMERALD]: 'bg-success-surface text-success-content border-success-line',
  [BadgeVariant.ROSE]: 'bg-danger-surface text-danger-content border-danger-line',
  [BadgeVariant.INDIGO]: 'bg-indigo-950 text-indigo-300 border-indigo-800',
  [BadgeVariant.OUTLINE]: 'bg-transparent text-content-secondary border-line-strong',
  [BadgeVariant.GHOST]: 'bg-transparent text-content-muted border-transparent',
};

const sizeStyles: Record<BadgeSize, string> = {
  [BadgeSize.XS]: 'px-1.5 py-0.5 text-micro gap-1 font-medium',
  [BadgeSize.SM]: 'px-2 py-0.5 text-micro gap-1.5 font-medium',
  [BadgeSize.MD]: 'px-2.5 py-1 text-body-small gap-1.5 font-semibold',
};

/**
 * Status pill and filter tag primitive supporting semantic color palettes,
 * status dots, icons, and dismissible `onRemove` actions.
 */
export function Badge({
  variant = BadgeVariant.DEFAULT,
  size = BadgeSize.SM,
  dot = false,
  dotColor,
  leftIcon,
  rightIcon,
  onRemove,
  removeLabel = 'Remove tag',
  compact = false,
  className,
  children,
  ...rest
}: BadgeProps): React.ReactElement {
  const actionRemove = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onRemove?.();
  };

  return (
    <span
      {...rest}
      className={cn(
        'inline-flex items-center border shrink-0 transition-colors select-none',
        compact ? 'rounded-compact' : 'rounded-full',
        Boolean(rest.onClick) && 'cursor-pointer',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {dot && (
        <Dot
          size={DotSize.XS}
          tone={
            variant === BadgeVariant.EMERALD
              ? DotTone.SUCCESS
              : variant === BadgeVariant.AMBER
              ? DotTone.WARNING
              : variant === BadgeVariant.ROSE
              ? DotTone.DANGER
              : variant === BadgeVariant.VIOLET
              ? DotTone.ACCENT
              : DotTone.MUTED
          }
          className={dotColor}
        />
      )}
      {leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>}
      {children && <span className="truncate">{children}</span>}
      {rightIcon && <span className="shrink-0 inline-flex items-center">{rightIcon}</span>}
      {onRemove && (
        <button
          type="button"
          onClick={actionRemove}
          aria-label={removeLabel}
          className="ml-0.5 rounded-full p-0.5 hover:bg-app-surface/25 opacity-75 hover:opacity-100 transition-colors"
        >
          <Icon icon={X} size={IconSize.XS} />
        </button>
      )}
    </span>
  );
}
