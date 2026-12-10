import React from 'react';
import { cn } from '#shared/utils/classNames';

export interface IntroFrameProps {
  src: string;
  alt: string;
  frameAccentClassName: string;
}

/**
 * Clean full-bleed film-frame artwork wrapper for the 35mm reel intro sequence.
 */
export function IntroFrame({ src, alt, frameAccentClassName }: IntroFrameProps): React.ReactElement {
  return (
    <div
      className={cn(
        'relative w-full h-full overflow-hidden rounded-control border bg-gradient-to-br from-surface-primary to-surface-secondary shadow-2xl',
        frameAccentClassName,
      )}
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-cover select-none"
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-app-surface/45 via-transparent to-app-surface/15 pointer-events-none" />
    </div>
  );
}
