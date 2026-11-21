import React from 'react';
import { DotSize, DotTone } from '#shared/types';
import { Dot } from '#shared/ui';
import { MapInteractionOverlays } from './MapInteractionOverlays';

export interface VenueMapCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | undefined>;
  city: string;
  query: string;
  isReverseGeocoding: boolean;
  showScrollZoomHint: boolean;
}

export function VenueMapCanvas({
  containerRef,
  city,
  query,
  isReverseGeocoding,
  showScrollZoomHint,
}: VenueMapCanvasProps) {
  return (
    <div className="relative rounded-control border border-line-default overflow-hidden bg-surface-primary">
      <div
        ref={(el) => {
          containerRef.current = el ?? undefined;
        }}
        className="w-full h-44 sm:h-48 z-0"
      />

      {/* Map Header / Location Indicator Badge */}
      <div className="absolute top-2 left-2 z-10 bg-surface-secondary/90 backdrop-blur-md px-2.5 py-1 rounded-compact border border-line-strong text-micro text-content-primary flex items-center gap-1.5 shadow-md max-w-[80%] truncate">
        <Dot
          size={DotSize.SM}
          tone={isReverseGeocoding ? DotTone.WARNING : DotTone.SUCCESS}
          pulse
        />
        <span className="truncate">
          {isReverseGeocoding
            ? 'Finding street address...'
            : query
            ? `${query} (${city})`
            : `Click map to pin a spot in ${city}`}
        </span>
      </div>

      <MapInteractionOverlays
        showScrollZoomHint={showScrollZoomHint}
        tipPositionClassName="bottom-2 left-2"
        leadingTip="Click to drop pin"
      />
    </div>
  );
}
