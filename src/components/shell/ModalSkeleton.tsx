import React from 'react';
import { motion } from 'motion/react';
import { Loader2, X } from 'lucide-react';
import { ANIMATION_DURATION, ANIMATION_SCALE, ANIMATION_EASING } from '#shared/utils/animations';

export interface ModalSkeletonProps {
  onClose?: () => void;
}

export function ModalSkeleton({ onClose }: ModalSkeletonProps): React.ReactElement {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-busy="true"
      aria-label="Loading dialog"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto overscroll-contain touch-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pointer-events-none"
    >
      {/* Skeleton Card Dialog:
          Taller profile (min-h-[500px]) with consistent border colors matching real modals.
          No backdrop here — the persistent backdrop is shared in ModalContainer. */}
      <motion.div
        initial={{ opacity: 0, scale: ANIMATION_SCALE.SURFACE, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: ANIMATION_SCALE.SURFACE, y: 16 }}
        transition={{ duration: ANIMATION_DURATION.OVERLAY, ease: ANIMATION_EASING.DECELERATE }}
        className="pointer-events-auto relative z-10 w-full max-w-lg min-h-[500px] sm:min-h-[530px] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-zinc-800/90 bg-zinc-950 shadow-2xl shadow-violet-950/30 p-5 sm:p-6 overflow-hidden"
      >
        {/* Ambient Top Accent Shimmer */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-violet-600/40 via-fuchsia-500/30 to-amber-400/25" />

        {/* 1. Header Frame */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-zinc-800/80 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="mt-0.5 h-9 w-9 rounded-xl bg-violet-600/15 border border-violet-500/25 flex items-center justify-center text-violet-400 shrink-0">
              <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
            </div>
            <div className="min-w-0 space-y-2">
              <div className="h-4 w-36 rounded-md bg-zinc-800 animate-pulse" />
              <div className="h-3 w-56 rounded-md bg-zinc-850 animate-pulse" />
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-500 hover:text-white hover:bg-zinc-900 transition-colors"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* 2. Structured Fake Content Body (Tall & Consistent Border Styling) */}
        <div className="py-4 space-y-4 flex-1">
          {/* Simulated Mode / Tabs Segment */}
          <div className="h-9 rounded-xl bg-zinc-900/60 border border-zinc-800/80 p-1 flex gap-2">
            <div className="h-full flex-1 rounded-lg bg-zinc-800/70 animate-pulse" />
            <div className="h-full flex-1 rounded-lg bg-zinc-900/40" />
          </div>

          {/* Simulated Input Field 1 */}
          <div className="space-y-1.5">
            <div className="h-3 w-20 rounded bg-zinc-800/90 animate-pulse" />
            <div className="h-10 rounded-xl bg-zinc-900/50 border border-zinc-800/80 px-3 flex items-center">
              <div className="h-2.5 w-32 rounded bg-zinc-800/60 animate-pulse" />
            </div>
          </div>

          {/* Simulated Input Field 2 (Text area / card block) */}
          <div className="space-y-1.5">
            <div className="h-3 w-28 rounded bg-zinc-800/90 animate-pulse" />
            <div className="h-24 rounded-xl bg-zinc-900/40 border border-zinc-800/80 p-3 space-y-2">
              <div className="h-2.5 w-full rounded bg-zinc-800/60 animate-pulse" />
              <div className="h-2.5 w-3/4 rounded bg-zinc-800/50 animate-pulse" />
              <div className="h-2.5 w-1/2 rounded bg-zinc-800/40 animate-pulse" />
            </div>
          </div>

          {/* Simulated Chips / Pills Row */}
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <div className="h-7 w-20 rounded-lg bg-zinc-900/50 border border-zinc-800/80 animate-pulse" />
            <div className="h-7 w-16 rounded-lg bg-zinc-900/50 border border-zinc-800/80 animate-pulse" />
            <div className="h-7 w-24 rounded-lg bg-zinc-900/50 border border-zinc-800/80 animate-pulse" />
            <div className="h-7 w-20 rounded-lg bg-zinc-900/50 border border-zinc-800/80 animate-pulse" />
          </div>
        </div>

        {/* 3. Footer Frame */}
        <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-end gap-2.5 shrink-0">
          <div className="h-9 w-20 rounded-xl bg-zinc-900/60 border border-zinc-800/80 animate-pulse" />
          <div className="h-9 w-28 rounded-xl bg-violet-600/20 border border-violet-500/30 animate-pulse" />
        </div>
      </motion.div>
    </div>
  );
}
