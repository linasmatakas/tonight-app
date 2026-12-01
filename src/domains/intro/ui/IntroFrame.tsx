import React from 'react';
import { cn } from '#shared/utils/classNames';

export interface IntroFrameProps {
  src: string;
  alt: string;
  label: string;
  frameAccentClassName: string;
  badgeAccentClassName: string;
  alignRightOnMobile?: boolean;
}

/**
 * Shared responsive image-frame wrapper for the onboarding intro gallery cards.
 */
export function IntroFrame({
  src,
  alt,
  label,
  frameAccentClassName,
  badgeAccentClassName,
  alignRightOnMobile = false,
}: IntroFrameProps): React.ReactElement {
  return (
    <div
      className={cn(
        'relative w-full h-full md:aspect-video overflow-hidden rounded-none md:rounded-surface border-b md:border bg-gradient-to-br from-surface-primary to-surface-secondary shadow-xl group',
        frameAccentClassName,
      )}
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-cover select-none transition-transform duration-700 ease-out group-hover:scale-105"
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-app-surface/70 via-transparent to-app-surface/15 pointer-events-none" />
      <div
        className={cn(
          'absolute bottom-2 pointer-events-none',
          alignRightOnMobile ? 'right-3 md:right-auto md:left-3' : 'left-3',
        )}
      >
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-compact border text-micro font-semibold backdrop-blur-sm shadow-sm',
            badgeAccentClassName,
          )}
        >
          <span>{label}</span>
        </span>
      </div>
    </div>
  );
}
