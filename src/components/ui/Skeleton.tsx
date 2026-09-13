import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular' | 'rounded';
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  variant = 'rounded',
  width,
  height,
  style,
  ...rest
}) => {
  const variantStyles = {
    text: 'h-4 rounded',
    circular: 'rounded-full aspect-square',
    rectangular: 'rounded-none',
    rounded: 'rounded-xl',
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
};

export const ActivityCardSkeleton: React.FC = () => {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton variant="circular" width={28} height={28} />
            <Skeleton width={90} height={14} />
          </div>
          <Skeleton width={60} height={20} className="rounded-full" />
        </div>
        <Skeleton width="85%" height={22} className="mt-2" />
        <Skeleton width="95%" height={16} />
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-zinc-800/60">
        <Skeleton width={110} height={20} className="rounded-md" />
        <div className="flex items-center gap-2">
          <Skeleton width={32} height={32} className="rounded-lg" />
          <Skeleton width={80} height={32} className="rounded-full" />
        </div>
      </div>
    </div>
  );
};
