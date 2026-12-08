import React, { useCallback, useState } from 'react';
import { DotSize, DotTone } from '#shared/types';
import { Dot } from '#shared/ui';
import { DraggableMapPinControl, type PinDragState } from './DraggableMapPinControl';
import { MapInteractionOverlays } from './MapInteractionOverlays';

export interface VenueMapCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | undefined>;
  city: string;
  query: string;
  hasPin: boolean;
  isReverseGeocoding: boolean;
  wasClampedToCity: boolean;
  showScrollZoomHint: boolean;
  disabled?: boolean;
  onDropPinAtClientPoint: (clientX: number, clientY: number) => void;
  onDropPinAtCenter: () => void;
  onClearPin: () => void;
}

const IDLE_DRAG_STATE: PinDragState = { isDragging: false, isOverMap: false };

export function VenueMapCanvas({
  containerRef,
  city,
  query,
  hasPin,
  isReverseGeocoding,
  wasClampedToCity,
  showScrollZoomHint,
  disabled = false,
  onDropPinAtClientPoint,
  onDropPinAtCenter,
  onClearPin,
}: VenueMapCanvasProps) {
  const [dragState, setDragState] = useState<PinDragState>(IDLE_DRAG_STATE);

  const actionDragStateChange = (nextState: PinDragState) => {
    setDragState(nextState);
  };

  const attachMapContainer = useCallback(
    (el: HTMLDivElement | null) => {
      containerRef.current = el ?? undefined;
    },
    [containerRef],
  );

  const statusText = isReverseGeocoding
    ? 'Finding street address...'
    : wasClampedToCity
      ? `Pin kept inside ${city} hex`
      : dragState.isDragging
        ? dragState.isOverMap
          ? `Release to drop pin in ${city}`
          : 'Drag onto map to place pin'
        : hasPin
          ? query
            ? `${query} (${city})`
            : `Pinned in ${city} — drag pin to adjust`
          : `Drag pin onto map inside ${city} hex`;

  return (
    <div
      className={`relative rounded-control border overflow-hidden bg-surface-primary transition-shadow ${
        dragState.isOverMap ? 'border-accent-fill ring-2 ring-accent-fill/70' : 'border-line-default'
      }`}
    >
      <div ref={attachMapContainer} className="w-full h-48 sm:h-52 z-0" />

      {/* Map Header / Location Indicator Badge */}
      <div className="absolute top-control-x left-control-x z-10 bg-surface-secondary/90 backdrop-blur-md px-2.5 py-1 rounded-compact border border-line-strong text-micro text-content-primary flex items-center gap-1.5 shadow-md max-w-[76%] truncate">
        <Dot
          size={DotSize.SM}
          tone={isReverseGeocoding || wasClampedToCity ? DotTone.WARNING : DotTone.SUCCESS}
          pulse={isReverseGeocoding || hasPin}
        />
        <span className="truncate">{statusText}</span>
      </div>

      <DraggableMapPinControl
        mapContainerRef={containerRef}
        city={city}
        hasPin={hasPin}
        disabled={disabled}
        onDragStateChange={actionDragStateChange}
        onDropAtClientPoint={onDropPinAtClientPoint}
        onDropAtCenter={onDropPinAtCenter}
        onClearPin={onClearPin}
      />

      <MapInteractionOverlays
        showScrollZoomHint={showScrollZoomHint}
        tipPositionClassName="bottom-control-x left-control-x"
        leadingTip={hasPin ? 'Drag pin to move' : 'Drag pin onto map'}
      />
    </div>
  );
}
