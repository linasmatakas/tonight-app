import React from 'react';
import { DotSize, DotTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface DotProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Circular dot diameter (`MICRO` 4px, `XS` 6px, `SM` 8px, `MD` 10px). */
  size?: DotSize;
  /** Semantic fill color mapped to theme status, accent, muted, or line tokens. */
  tone?: DotTone;
  /** Applies a subtle pulse animation for live or active states. */
  pulse?: boolean;
  /** Renders an expanding ping halo around the dot for prominent live indicators. */
  ping?: boolean;
  /** Additional Tailwind utility classes (e.g. corner badge positioning). */
  className?: string;
}

const sizeClasses: Record<DotSize, string> = {
  [DotSize.MICRO]: 'h-1 w-1',
  [DotSize.XS]: 'h-1.5 w-1.5',
  [DotSize.SM]: 'h-2 w-2',
  [DotSize.MD]: 'h-2.5 w-2.5',
};

const toneClasses: Record<DotTone, string> = {
  [DotTone.LINE]: 'bg-line-strong',
  [DotTone.MUTED]: 'bg-content-muted',
  [DotTone.ACCENT]: 'bg-accent-fill',
  [DotTone.SUCCESS]: 'bg-success-fill',
  [DotTone.WARNING]: 'bg-warning-fill',
  [DotTone.DANGER]: 'bg-danger-fill',
};

/**
 * Circular status indicator and inline metadata separator dot backed by semantic theme tokens.
 */
export function Dot({
  size = DotSize.SM,
  tone = DotTone.ACCENT,
  pulse = false,
  ping = false,
  className,
  ...rest
}: DotProps): React.ReactElement {
  if (ping) {
    return (
      <span
        aria-hidden="true"
        {...rest}
        className={cn('relative inline-flex shrink-0', sizeClasses[size], className)}
      >
        <span
          className={cn(
            'animate-ping absolute inline-flex h-full w-full rounded-full opacity-60',
            toneClasses[tone]
          )}
        />
        <span className={cn('relative inline-flex rounded-full h-full w-full', toneClasses[tone])} />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      {...rest}
      className={cn(
        'inline-block rounded-full shrink-0',
        sizeClasses[size],
        toneClasses[tone],
        pulse && 'animate-pulse',
        className
      )}
    />
  );
}
