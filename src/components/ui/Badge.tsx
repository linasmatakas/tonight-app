import React from 'react';
import { X } from 'lucide-react';

export type BadgeVariant =
  | 'default'
  | 'violet'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'indigo'
  | 'outline'
  | 'ghost';

export type BadgeSize = 'xs' | 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  dotColor?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  className?: string;
  children?: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60',
  violet: 'bg-violet-950/40 text-violet-300 border-violet-500/30',
  amber: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  emerald: 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30',
  rose: 'bg-rose-950/40 text-rose-300 border-rose-500/30',
  indigo: 'bg-indigo-950/40 text-indigo-300 border-indigo-500/30',
  outline: 'bg-transparent text-zinc-300 border-zinc-700',
  ghost: 'bg-transparent text-zinc-400 border-transparent',
};

const sizeStyles: Record<BadgeSize, string> = {
  xs: 'px-1.5 py-0.2 text-[10px] gap-1 font-medium',
  sm: 'px-2 py-0.5 text-[11px] gap-1.5 font-medium',
  md: 'px-2.5 py-1 text-xs gap-1.5 font-semibold',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'sm',
  dot = false,
  dotColor,
  leftIcon,
  rightIcon,
  onRemove,
  removeLabel = 'Remove tag',
  className = '',
  children,
  ...rest
}) => {
  return (
    <span
      className={`inline-flex items-center rounded-full border shrink-0 transition-colors select-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...rest}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            dotColor ||
            (variant === 'emerald'
              ? 'bg-emerald-400'
              : variant === 'amber'
              ? 'bg-amber-400'
              : variant === 'rose'
              ? 'bg-rose-400'
              : variant === 'violet'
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
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={removeLabel}
          className="ml-0.5 rounded-full p-0.5 hover:bg-black/30 text-current/70 hover:text-current transition-colors"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
};
