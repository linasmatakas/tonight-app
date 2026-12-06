import { useState, useEffect, useRef, RefObject } from 'react';
import L from 'leaflet';

interface UseMapWheelZoomOptions {
  containerRef: RefObject<HTMLElement | undefined>;
  mapRef: RefObject<L.Map | undefined>;
  enabled?: boolean;
  /** When false (e.g. fullscreen map), wheel scrolling zooms directly without requiring Shift/Ctrl/Cmd. */
  requireModifier?: boolean;
}

const WHEEL_ZOOM_THRESHOLD_PX = 20;
const WHEEL_ZOOM_THROTTLE_MS = 40;
const WHEEL_ZOOM_STEP = 1;
const ZOOM_SYNC_IDLE_MS = 280;
const HINT_HIDE_DELAY_MS = 1200;

function normalizeWheelDelta(event: WheelEvent): number {
  // Holding Shift on Windows/macOS converts vertical wheel into horizontal deltaX
  const rawDelta = event.deltaY !== 0 ? event.deltaY : event.deltaX;
  if (event.deltaMode === 1) {
    return rawDelta * 16;
  }
  if (event.deltaMode === 2) {
    return rawDelta * 120;
  }
  return rawDelta;
}

/**
 * Custom hook to manage smooth, cursor-centered wheel zoom on Leaflet maps:
 * - Prevents page scroll hijacking unless modifier keys (Shift, Ctrl, Cmd) are held
 *   (or zooms directly when `requireModifier` is false, such as fullscreen mode).
 * - Handles OS Shift+wheel `deltaX` conversion and zooms around the mouse pointer.
 */
export function useMapWheelZoom({
  containerRef,
  mapRef,
  enabled = true,
  requireModifier = true,
}: UseMapWheelZoomOptions) {
  const [showScrollZoomHint, setShowScrollZoomHint] = useState(false);
  const hintTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!requireModifier) {
      setShowScrollZoomHint(false);
    }
  }, [requireModifier]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let wheelAccumulator = 0;
    let lastZoomTimestamp = 0;
    let pendingZoom: number | undefined;

    const listenWheel = (e: WheelEvent) => {
      const isModifierPressed = e.shiftKey || e.ctrlKey || e.metaKey;
      const shouldZoom = !requireModifier || isModifierPressed;

      if (shouldZoom) {
        e.preventDefault();
        e.stopPropagation();

        const delta = normalizeWheelDelta(e);
        if (delta === 0) {
          return;
        }

        // Reset accumulator immediately when scroll direction reverses
        if ((wheelAccumulator > 0 && delta < 0) || (wheelAccumulator < 0 && delta > 0)) {
          wheelAccumulator = 0;
        }

        wheelAccumulator += delta;
        const now = Date.now();

        if (
          Math.abs(wheelAccumulator) >= WHEEL_ZOOM_THRESHOLD_PX &&
          now - lastZoomTimestamp >= WHEEL_ZOOM_THROTTLE_MS
        ) {
          const map = mapRef.current;
          if (map) {
            // Stack rapid wheel ticks instead of re-reading stale map.getZoom() mid-animation
            const baseZoom =
              pendingZoom !== undefined && now - lastZoomTimestamp < ZOOM_SYNC_IDLE_MS ? pendingZoom : map.getZoom();
            const minZoom = map.getMinZoom();
            const maxZoom = map.getMaxZoom();
            const zoomDelta = wheelAccumulator < 0 ? WHEEL_ZOOM_STEP : -WHEEL_ZOOM_STEP;
            const targetZoom = Math.max(minZoom, Math.min(maxZoom, baseZoom + zoomDelta));

            if (targetZoom !== baseZoom) {
              pendingZoom = targetZoom;
              const containerPoint = map.mouseEventToContainerPoint(e);
              const pointerLatLng = map.containerPointToLatLng(containerPoint);
              map.setZoomAround(pointerLatLng, targetZoom, { animate: true });
            }
          }
          wheelAccumulator = 0;
          lastZoomTimestamp = now;
        }
      } else {
        setShowScrollZoomHint(true);
        if (hintTimeoutRef.current) {
          clearTimeout(hintTimeoutRef.current);
        }
        hintTimeoutRef.current = setTimeout(() => {
          setShowScrollZoomHint(false);
        }, HINT_HIDE_DELAY_MS);
      }
    };

    container.addEventListener('wheel', listenWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', listenWheel);
      if (hintTimeoutRef.current) {
        clearTimeout(hintTimeoutRef.current);
      }
    };
  }, [containerRef, mapRef, enabled, requireModifier]);

  return { showScrollZoomHint };
}
