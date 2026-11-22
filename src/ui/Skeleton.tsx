import React from 'react';
import { SkeletonVariant } from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Geometric shape preset (`ROUNDED`, `CIRCULAR`, `TEXT`, `RECTANGULAR`). */
  variant?: SkeletonVariant;
  /** Explicit width in pixels (`number`) or CSS units (`string`, e.g. `"60%"`). */
  width?: string | number;
  /** Explicit height in pixels (`number`) or CSS units (`string`). */
  height?: string | number;
  /** Inline CSS style overrides. */
  style?: React.CSSProperties;
}

/**
 * Layout-preserving loading shimmer (`aria-hidden="true"`) preventing
 * cumulative layout shift while asynchronous data fetches.
 */
export function Skeleton({
  className,
  variant = SkeletonVariant.ROUNDED,
  width,
  height,
  style,
  ...rest
}: SkeletonProps): React.ReactElement {
  const variantStyles: Record<SkeletonVariant, string> = {
    [SkeletonVariant.TEXT]: 'h-4 rounded-compact',
    [SkeletonVariant.CIRCULAR]: 'rounded-full aspect-square',
    [SkeletonVariant.RECTANGULAR]: 'rounded-none',
    [SkeletonVariant.ROUNDED]: 'rounded-control',
  };

  return (
    <div
      {...rest}
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-surface-tertiary border border-line-default',
        variantStyles[variant],
        className
      )}
      style={{
        ...style,
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
    />
  );
}
