import React from 'react';
import { X } from 'lucide-react';
import { BadgeVariant, BadgeSize } from '#shared/types';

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
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Badge text or inline content. */
  children?: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  [BadgeVariant.DEFAULT]: 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60',
  [BadgeVariant.VIOLET]: 'bg-violet-950/40 text-violet-300 border-violet-500/30',
  [BadgeVariant.AMBER]: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  [BadgeVariant.EMERALD]: 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30',
  [BadgeVariant.ROSE]: 'bg-rose-950/40 text-rose-300 border-rose-500/30',
  [BadgeVariant.INDIGO]: 'bg-indigo-950/40 text-indigo-300 border-indigo-500/30',
  [BadgeVariant.OUTLINE]: 'bg-transparent text-zinc-300 border-zinc-700',
  [BadgeVariant.GHOST]: 'bg-transparent text-zinc-400 border-transparent',
};

const sizeStyles: Record<BadgeSize, string> = {
  [BadgeSize.XS]: 'px-1.5 py-0.2 text-[10px] gap-1 font-medium',
  [BadgeSize.SM]: 'px-2 py-0.5 text-[11px] gap-1.5 font-medium',
  [BadgeSize.MD]: 'px-2.5 py-1 text-xs gap-1.5 font-semibold',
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
  className = '',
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
      className={`inline-flex items-center rounded-full border shrink-0 transition-colors select-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            dotColor ||
            (variant === BadgeVariant.EMERALD
              ? 'bg-emerald-400'
              : variant === BadgeVariant.AMBER
              ? 'bg-amber-400'
              : variant === BadgeVariant.ROSE
              ? 'bg-rose-400'
              : variant === BadgeVariant.VIOLET
              ? 'bg-violet-400'
              : 'bg-zinc-400')
          }`}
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
          className="ml-0.5 rounded-full p-0.5 hover:bg-black/30 text-current/70 hover:text-current transition-colors"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
