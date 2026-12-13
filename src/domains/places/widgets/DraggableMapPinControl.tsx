import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GripHorizontal, MapPin, X } from 'lucide-react';
import { ButtonSize, ButtonVariant, IconSize } from '#shared/types';
import { Button, Icon } from '#shared/ui';

export interface PinDragState {
  isDragging: boolean;
  isOverMap: boolean;
}

export interface DraggableMapPinControlProps {
  mapContainerRef: React.RefObject<HTMLDivElement | undefined>;
  city: string;
  hasPin: boolean;
  isPinLocked?: boolean;
  disabled?: boolean;
  onDragStateChange: (state: PinDragState) => void;
  onDropAtClientPoint: (clientX: number, clientY: number) => void;
  onDropAtCenter: () => void;
  onClearPin: () => void;
}

interface DragGhostPosition {
  x: number;
  y: number;
  isOverMap: boolean;
}

const DRAG_THRESHOLD_PX = 6;

export function DraggableMapPinControl({
  mapContainerRef,
  city,
  hasPin,
  isPinLocked = false,
  disabled = false,
  onDragStateChange,
  onDropAtClientPoint,
  onDropAtCenter,
  onClearPin,
}: DraggableMapPinControlProps): React.ReactElement {
  const [dragGhost, setDragGhost] = useState<DragGhostPosition | undefined>(undefined);
  const startPointRef = useRef<{ x: number; y: number } | undefined>(undefined);
  const didDragRef = useRef(false);
  const cleanupListenersRef = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    return () => {
      cleanupListenersRef.current?.();
      cleanupListenersRef.current = undefined;
    };
  }, []);

  const actionPinKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onDropAtCenter();
    }
  };

  const actionStartPinDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) {
      return;
    }
    event.preventDefault();
    cleanupListenersRef.current?.();
    startPointRef.current = { x: event.clientX, y: event.clientY };
    didDragRef.current = false;

    const isInsideMap = (clientX: number, clientY: number): boolean => {
      const rect = mapContainerRef.current?.getBoundingClientRect();
      if (!rect) {
        return false;
      }
      return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    };

    const detachListeners = () => {
      window.removeEventListener('pointermove', listenPointerMove);
      window.removeEventListener('pointerup', listenPointerUp);
      window.removeEventListener('pointercancel', listenPointerCancel);
      cleanupListenersRef.current = undefined;
    };

    const resetDragState = () => {
      detachListeners();
      setDragGhost(undefined);
      onDragStateChange({ isDragging: false, isOverMap: false });
      startPointRef.current = undefined;
    };

    const listenPointerMove = (moveEvent: PointerEvent) => {
      const start = startPointRef.current;
      if (!start) {
        return;
      }
      const dist = Math.hypot(moveEvent.clientX - start.x, moveEvent.clientY - start.y);
      if (dist >= DRAG_THRESHOLD_PX) {
        didDragRef.current = true;
      }
      if (didDragRef.current) {
        const isOverMap = isInsideMap(moveEvent.clientX, moveEvent.clientY);
        setDragGhost({ x: moveEvent.clientX, y: moveEvent.clientY, isOverMap });
        onDragStateChange({ isDragging: true, isOverMap });
      }
    };

    const listenPointerCancel = () => {
      resetDragState();
    };

    const listenPointerUp = (upEvent: PointerEvent) => {
      const wasDrag = didDragRef.current;
      resetDragState();

      if (wasDrag) {
        if (isInsideMap(upEvent.clientX, upEvent.clientY)) {
          onDropAtClientPoint(upEvent.clientX, upEvent.clientY);
        }
      } else {
        onDropAtCenter();
      }
    };

    cleanupListenersRef.current = detachListeners;
    window.addEventListener('pointermove', listenPointerMove);
    window.addEventListener('pointerup', listenPointerUp);
    window.addEventListener('pointercancel', listenPointerCancel);
  };

  return (
    <>
      <div className="absolute bottom-control-x right-control-x z-10 flex items-center gap-1.5">
        {hasPin ? (
          <Button
            type="button"
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.XS}
            compact
            disabled={disabled}
            leftIcon={<Icon icon={X} size={IconSize.XS} />}
            onClick={onClearPin}
          >
            {isPinLocked ? 'Clear venue' : 'Clear pin'}
          </Button>
        ) : (
          <Button
            type="button"
            variant={ButtonVariant.PRIMARY}
            size={ButtonSize.SM}
            pill
            disabled={disabled}
            onPointerDown={actionStartPinDrag}
            onKeyDown={actionPinKeyDown}
            title={`Drag onto the map to place a pin inside ${city}`}
            leftIcon={<Icon icon={GripHorizontal} size={IconSize.SM} />}
            rightIcon={<Icon icon={MapPin} size={IconSize.SM} />}
            className="touch-none cursor-grab active:cursor-grabbing px-3.5 py-2 shadow-lg"
          >
            Drag pin
          </Button>
        )}
      </div>

      {dragGhost && typeof document !== 'undefined'
        ? createPortal(
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-tooltip -translate-x-1/2 -translate-y-full"
              style={{ left: `${dragGhost.x}px`, top: `${dragGhost.y}px` }}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-lg transition-transform ${
                  dragGhost.isOverMap
                    ? 'scale-110 border-accent-fill bg-surface-primary text-accent-content neon-art-glow'
                    : 'scale-95 border-line-strong bg-surface-secondary text-content-muted opacity-75'
                }`}
              >
                <Icon icon={MapPin} size={IconSize.MD} />
              </div>
            </div>,
            document.body,
          )
        : undefined}
    </>
  );
}
