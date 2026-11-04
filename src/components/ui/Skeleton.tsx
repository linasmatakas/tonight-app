import React from 'react';
import { SkeletonVariant } from '#shared/types';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  style?: React.CSSProperties;
}

export function Skeleton({
  className = '',
  variant = SkeletonVariant.ROUNDED,
  width,
  height,
  style,
  ...rest
}: SkeletonProps): React.ReactElement {
  const variantStyles: Record<SkeletonVariant, string> = {
    [SkeletonVariant.TEXT]: 'h-4 rounded',
    [SkeletonVariant.CIRCULAR]: 'rounded-full aspect-square',
    [SkeletonVariant.RECTANGULAR]: 'rounded-none',
    [SkeletonVariant.ROUNDED]: 'rounded-xl',
  };

  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-zinc-800/70 border border-zinc-700/20 ${variantStyles[variant]} ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
        ...style,
      }}
      {...rest}
    />
  );
}
