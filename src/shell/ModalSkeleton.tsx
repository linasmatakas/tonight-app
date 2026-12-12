import React from 'react';
import { motion } from 'motion/react';
import { Loader2, X } from 'lucide-react';
import { useEscapeLayer } from '#shared/hooks/ui';
import { ANIMATION_DURATION, ANIMATION_SCALE, ANIMATION_EASING } from '#shared/utils/animations';
import { Icon, IconButton, Row, Skeleton, Stack } from '#shared/ui';
import { ButtonSize, ButtonVariant, IconSize, IconTone, LayoutAlign, LayoutJustify } from '#shared/types';

export interface ModalSkeletonProps {
  onClose?: () => void;
}

export function ModalSkeleton({ onClose }: ModalSkeletonProps): React.ReactElement {
  useEscapeLayer(Boolean(onClose), () => {
    onClose?.();
  });

  return (
    <div role="dialog" aria-modal="true" aria-busy="true" aria-label="Loading dialog" className="modal-overlay-frame">
      {/* Skeleton Card Dialog:
          Taller profile (min-h-[500px]) with consistent border colors matching real modals.
          No backdrop here — the persistent backdrop is shared in ModalContainer. */}
      <motion.div
        initial={{ opacity: 0, scale: ANIMATION_SCALE.SURFACE, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: ANIMATION_SCALE.SURFACE, y: 16 }}
        transition={{ duration: ANIMATION_DURATION.OVERLAY, ease: ANIMATION_EASING.DECELERATE }}
        className="pointer-events-auto relative z-10 w-full max-w-lg min-h-[min(500px,calc(100dvh-2rem))] sm:min-h-[min(530px,calc(100dvh-var(--modal-offset-top)-1.5rem))] modal-surface-bounds flex flex-col justify-between rounded-surface border border-line-subtle bg-surface-primary shadow-2xl shadow-accent-surface p-modal overflow-hidden"
      >
        {/* Ambient Top Accent Shimmer */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-accent-line via-accent-surface to-warning-line" />

        {/* 1. Header Frame */}
        <div className="pb-4 border-b border-line-subtle shrink-0">
          <Row align={LayoutAlign.START} between md>
            <Row align={LayoutAlign.START} md className="min-w-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-control bg-accent-surface border border-accent-line text-accent-content shrink-0">
                <Icon icon={Loader2} size={IconSize.MD} tone={IconTone.ACCENT} spin />
              </div>
              <Stack sm className="min-w-0">
                <Skeleton className="h-4 w-36 rounded-compact" />
                <Skeleton className="h-3 w-56 rounded-compact bg-surface-secondary" />
              </Stack>
            </Row>

            {onClose && (
              <IconButton
                variant={ButtonVariant.GHOST}
                size={ButtonSize.SM}
                onClick={onClose}
                icon={<Icon icon={X} size={IconSize.LG} />}
                aria-label="Close dialog"
                className="rounded-control"
              />
            )}
          </Row>
        </div>

        {/* 2. Structured Fake Content Body (Tall & Consistent Border Styling) */}
        <div className="py-4 flex-1">
          <Stack form>
            {/* Simulated Mode / Tabs Segment */}
            <div className="h-9 rounded-control bg-surface-secondary border border-line-default p-1">
              <Row sm className="h-full">
                <Skeleton className="h-full flex-1 rounded-compact" />
                <div className="h-full flex-1 rounded-compact bg-surface-primary" />
              </Row>
            </div>

            {/* Simulated Input Field 1 */}
            <div className="flex flex-col gap-field-label">
              <Skeleton className="h-3 w-20 rounded-compact" />
              <div className="flex items-center h-control rounded-control bg-surface-secondary border border-line-default px-3">
                <Skeleton className="h-2.5 w-32 rounded-compact" />
              </div>
            </div>

            {/* Simulated Input Field 2 (Text area / card block) */}
            <div className="flex flex-col gap-field-label">
              <Skeleton className="h-3 w-28 rounded-compact" />
              <div className="h-24 rounded-control bg-surface-secondary border border-line-default p-3">
                <Stack sm>
                  <Skeleton className="h-2.5 w-full rounded-compact" />
                  <Skeleton className="h-2.5 w-3/4 rounded-compact" />
                  <Skeleton className="h-2.5 w-1/2 rounded-compact" />
                </Stack>
              </div>
            </div>

            {/* Simulated Chips / Pills Row */}
            <Row wrap sm>
              <Skeleton className="h-7 w-20 rounded-compact bg-surface-secondary" />
              <Skeleton className="h-7 w-16 rounded-compact bg-surface-secondary" />
              <Skeleton className="h-7 w-24 rounded-compact bg-surface-secondary" />
              <Skeleton className="h-7 w-20 rounded-compact bg-surface-secondary" />
            </Row>
          </Stack>
        </div>

        {/* 3. Footer Frame */}
        <div className="pt-3 border-t border-line-subtle shrink-0">
          <Row justify={LayoutJustify.END} sm>
            <Skeleton className="h-9 w-20 rounded-control bg-surface-secondary" />
            <Skeleton className="h-9 w-28 rounded-control bg-accent-surface border-accent-line" />
          </Row>
        </div>
      </motion.div>
    </div>
  );
}
