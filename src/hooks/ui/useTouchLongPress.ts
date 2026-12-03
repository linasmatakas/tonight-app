import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';

const DEFAULT_LONG_PRESS_DELAY_MS = 450;
const DEFAULT_LONG_PRESS_MOVE_TOLERANCE_PX = 8;
const SUPPRESS_CLICK_RESET_MS = 300;

export interface UseTouchLongPressOptions {
  /** Enables touch/pen long-press detection when true. */
  enabled?: boolean;
  /** Hold duration in milliseconds before triggering long-press. */
  delayMs?: number;
  /** Pointer movement threshold in pixels that cancels an in-progress hold (e.g. scrolling). */
  moveTolerancePx?: number;
  /** Runs on any pointer down (mouse, touch, or pen) before long-press scheduling. */
  onPressStart?: () => void;
  /** Runs when a touch/pen hold completes without moving beyond `moveTolerancePx`. */
  onLongPressStart: () => void;
  /** Runs when the held touch/pen pointer releases or cancels after triggering. */
  onLongPressEnd?: () => void;
}

/**
 * Reusable touch/pen long-press gesture hook (Material-style preview hold).
 * Cancels on scroll movement, suppresses the follow-up synthetic click and native
 * context menu when triggered, and cleans up all timers on unmount.
 */
export function useTouchLongPress({
  enabled = true,
  delayMs = DEFAULT_LONG_PRESS_DELAY_MS,
  moveTolerancePx = DEFAULT_LONG_PRESS_MOVE_TOLERANCE_PX,
  onPressStart,
  onLongPressStart,
  onLongPressEnd,
}: UseTouchLongPressOptions) {
  const isMountedRef = useRef(true);
  const longPressTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const suppressClickResetRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const longPressOriginRef = useRef<{ x: number; y: number }>(undefined);
  const longPressTriggeredRef = useRef(false);
  const suppressNextClickRef = useRef(false);

  const onPressStartRef = useRef(onPressStart);
  onPressStartRef.current = onPressStart;
  const onLongPressStartRef = useRef(onLongPressStart);
  onLongPressStartRef.current = onLongPressStart;
  const onLongPressEndRef = useRef(onLongPressEnd);
  onLongPressEndRef.current = onLongPressEnd;

  const cancelLongPress = useCallback(() => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = undefined;
    }
    longPressOriginRef.current = undefined;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (longPressTimeoutRef.current) {
        clearTimeout(longPressTimeoutRef.current);
      }
      if (suppressClickResetRef.current) {
        clearTimeout(suppressClickResetRef.current);
      }
    };
  }, []);

  const onPointerDownCapture = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      cancelLongPress();
      onPressStartRef.current?.();

      if (!enabled || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) {
        return;
      }

      longPressOriginRef.current = { x: event.clientX, y: event.clientY };
      longPressTriggeredRef.current = false;
      suppressNextClickRef.current = false;

      longPressTimeoutRef.current = setTimeout(() => {
        if (!isMountedRef.current) {
          return;
        }
        longPressTimeoutRef.current = undefined;
        longPressTriggeredRef.current = true;
        suppressNextClickRef.current = true;
        onLongPressStartRef.current();
      }, delayMs);
    },
    [cancelLongPress, delayMs, enabled],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const origin = longPressOriginRef.current;
      if (!origin) {
        return;
      }
      if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > moveTolerancePx) {
        cancelLongPress();
      }
    },
    [cancelLongPress, moveTolerancePx],
  );

  const onPointerEnd = useCallback(() => {
    cancelLongPress();
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      onLongPressEndRef.current?.();
      if (suppressClickResetRef.current) {
        clearTimeout(suppressClickResetRef.current);
      }
      suppressClickResetRef.current = setTimeout(() => {
        suppressNextClickRef.current = false;
        suppressClickResetRef.current = undefined;
      }, SUPPRESS_CLICK_RESET_MS);
    }
  }, [cancelLongPress]);

  const onClickCapture = useCallback((event: React.MouseEvent<HTMLElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      if (suppressClickResetRef.current) {
        clearTimeout(suppressClickResetRef.current);
        suppressClickResetRef.current = undefined;
      }
      event.preventDefault();
      event.stopPropagation();
    }
  }, []);

  const onContextMenu = useCallback((event: React.MouseEvent<HTMLElement>) => {
    if (longPressOriginRef.current || longPressTriggeredRef.current) {
      event.preventDefault();
    }
  }, []);

  return {
    cancelLongPress,
    longPressHandlers: {
      onPointerDownCapture,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClickCapture,
      onContextMenu,
    },
  };
}
