import { useState, useEffect, useRef, RefObject } from 'react';
import L from 'leaflet';

interface UseMapWheelZoomOptions {
  containerRef: RefObject<HTMLElement | undefined>;
  mapRef: RefObject<L.Map | undefined>;
  enabled?: boolean;
}

/**
 * Custom hook to manage wheel zoom behavior on Leaflet maps:
 * Prevents map scroll hijacking unless modifier keys (Shift, Ctrl, Cmd) are held.
 * Shows a temporary hint overlay when user attempts to scroll without modifier keys.
 */
export function useMapWheelZoom({ containerRef, mapRef, enabled = true }: UseMapWheelZoomOptions) {
  const [showScrollZoomHint, setShowScrollZoomHint] = useState(false);
  const hintTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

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

    const listenWheel = (e: WheelEvent) => {
      const isModifierPressed = e.shiftKey || e.ctrlKey || e.metaKey;

      if (isModifierPressed) {
        e.preventDefault();
        e.stopPropagation();

        wheelAccumulator += e.deltaY;
        const now = Date.now();

        if (Math.abs(wheelAccumulator) >= 30 && now - lastZoomTimestamp > 120) {
          if (mapRef.current) {
            if (wheelAccumulator < 0) {
              mapRef.current.zoomIn();
            } else {
              mapRef.current.zoomOut();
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
        }, 1200);
      }
    };

    container.addEventListener('wheel', listenWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', listenWheel);
      if (hintTimeoutRef.current) {
        clearTimeout(hintTimeoutRef.current);
      }
    };
  }, [containerRef, mapRef, enabled]);

  return { showScrollZoomHint };
}
