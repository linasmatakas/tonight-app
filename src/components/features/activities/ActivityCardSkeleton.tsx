import React from 'react';
import { Skeleton } from '#shared/ui';
import { SkeletonVariant } from '#shared/types';

export function ActivityCardSkeleton(): React.ReactElement {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton variant={SkeletonVariant.CIRCULAR} width={28} height={28} />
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
}
