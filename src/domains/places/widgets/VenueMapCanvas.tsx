import React, { useCallback, useState } from 'react';
import { DotTone } from '#shared/types';
import { DraggableMapPinControl, type PinDragState } from './DraggableMapPinControl';
import { MapAreaBadge } from './MapAreaBadge';
import { MapInteractionOverlays } from './MapInteractionOverlays';

export interface VenueMapCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | undefined>;
  city: string;
  hasPin: boolean;
  isPinLocked?: boolean;
  isReverseGeocoding: boolean;
  isResolvingCitySwitch?: boolean;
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
  hasPin,
  isPinLocked = false,
  isReverseGeocoding,
  isResolvingCitySwitch = false,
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

  const isBusyLookup = isResolvingCitySwitch || isReverseGeocoding;

  let statusText = `${city} area`;
  if (isResolvingCitySwitch) {
    statusText = 'Checking venue city...';
  } else if (isReverseGeocoding) {
    statusText = 'Finding street address...';
  } else if (wasClampedToCity) {
    statusText = `Pin kept inside ${city} area`;
  }

  let leadingTip: string | undefined;
  if (isPinLocked) {
    leadingTip = 'Venue pin locked';
  } else if (hasPin) {
    leadingTip = 'Drag pin to move';
  }

  return (
    <div
      className={`relative rounded-control border overflow-hidden bg-surface-primary transition-shadow ${
        dragState.isOverMap ? 'border-accent-fill ring-2 ring-accent-fill/70' : 'border-line-default'
      }`}
    >
      <div ref={attachMapContainer} className="w-full h-48 sm:h-52 z-0" />

      <MapAreaBadge
        label={statusText}
        tone={isBusyLookup || wasClampedToCity ? DotTone.WARNING : DotTone.SUCCESS}
        pulse={isBusyLookup || hasPin}
      />

      <DraggableMapPinControl
        mapContainerRef={containerRef}
        city={city}
        hasPin={hasPin}
        isPinLocked={isPinLocked}
        disabled={disabled || isResolvingCitySwitch}
        onDragStateChange={actionDragStateChange}
        onDropAtClientPoint={onDropPinAtClientPoint}
        onDropAtCenter={onDropPinAtCenter}
        onClearPin={onClearPin}
      />

      <MapInteractionOverlays
        showScrollZoomHint={showScrollZoomHint}
        tipPositionClassName="bottom-control-x left-control-x"
        leadingTip={leadingTip}
      />
    </div>
  );
}
