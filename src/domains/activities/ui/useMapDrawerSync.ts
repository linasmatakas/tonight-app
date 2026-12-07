import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { getMapPreferences, patchMapPreferences } from '#shared/services/storageService';
import { ActivityMapMode, GetActivitiesMapResponse } from '#shared/types';
import { PinSpotGroup } from '../utils/mapRendering';

export interface UseMapDrawerSyncParams {
  mapData?: GetActivitiesMapResponse;
  pinSpotGroups: readonly PinSpotGroup[];
  markersBySpotRef: React.RefObject<Map<string, L.Marker[]>>;
  isMobile: boolean;
}

const HOVER_SCROLL_DELAY_MS = 180;

/**
 * Manages the map pin list drawer state, spatial sorting, hover/scroll sync,
 * mobile center-scroll focus, wheel isolation, and marker highlight classes.
 */
export function useMapDrawerSync({ mapData, pinSpotGroups, markersBySpotRef, isMobile }: UseMapDrawerSyncParams) {
  const listDrawerRef = useRef<HTMLDivElement>(undefined);
  const listScrollRef = useRef<HTMLDivElement>(undefined);
  const listItemBySpotRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const mobileScrollRafRef = useRef<number>(undefined);
  const hoverScrollTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const [isListOpen, setIsListOpenState] = useState<boolean>(() => getMapPreferences().showListDrawer ?? false);
  const [listSpotKey, setListSpotKey] = useState<string>();
  const [scrollOnHover, setScrollOnHover] = useState<boolean>(() => getMapPreferences().scrollOnHover ?? true);
  const [highlightedSpotKey, setHighlightedSpotKey] = useState<string>();

  const setIsListOpen = useCallback((open: boolean) => {
    setIsListOpenState(open);
    patchMapPreferences({ showListDrawer: open });
  }, []);

  const scrollOnHoverRef = useRef(scrollOnHover);
  const isListOpenRef = useRef(isListOpen);
  const activeDomHighlightRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    scrollOnHoverRef.current = scrollOnHover;
  }, [scrollOnHover]);

  useEffect(() => {
    isListOpenRef.current = isListOpen;
  }, [isListOpen]);

  // Sort spatially (north -> south, west -> east) with co-located items grouped together
  const drawerPins = useMemo(() => {
    const groups =
      listSpotKey !== undefined ? pinSpotGroups.filter((group) => group.spotKey === listSpotKey) : pinSpotGroups;
    const sortedGroups = [...groups].sort((a, b) => b.lat - a.lat || a.lng - b.lng);
    return sortedGroups.flatMap((group) =>
      [...group.pins].sort((a, b) => b.plusOnesCount - a.plusOnesCount || a.id - b.id),
    );
  }, [pinSpotGroups, listSpotKey]);

  const isDrawerVisible = isListOpen && mapData?.mode === ActivityMapMode.PINS && drawerPins.length > 0;

  const applyMarkerHighlight = useCallback(
    (targetSpotKey: string | undefined) => {
      const prevSpotKey = activeDomHighlightRef.current;
      if (prevSpotKey !== undefined && prevSpotKey !== targetSpotKey) {
        const prevMarkers = markersBySpotRef.current.get(prevSpotKey);
        if (prevMarkers) {
          for (const marker of prevMarkers) {
            marker.getElement()?.classList.remove('tonight-map-pin--highlighted');
          }
        }
      }
      if (targetSpotKey !== undefined) {
        const nextMarkers = markersBySpotRef.current.get(targetSpotKey);
        if (nextMarkers) {
          for (const marker of nextMarkers) {
            marker.getElement()?.classList.add('tonight-map-pin--highlighted');
          }
        }
      }
      activeDomHighlightRef.current = targetSpotKey;
    },
    [markersBySpotRef],
  );

  // Sync highlighted marker(s) whenever React drawer highlight state changes
  useEffect(() => {
    applyMarkerHighlight(highlightedSpotKey);
  }, [highlightedSpotKey, applyMarkerHighlight]);

  const cancelHoverScroll = useCallback(() => {
    if (hoverScrollTimerRef.current !== undefined) {
      clearTimeout(hoverScrollTimerRef.current);
      hoverScrollTimerRef.current = undefined;
    }
  }, []);

  // Isolate native wheel, touch, click, and drag events on the list drawer so scrolling
  // never pans, zooms, or triggers map scroll hints underneath.
  useEffect(() => {
    const drawerEl = listDrawerRef.current;
    if (!drawerEl || !isDrawerVisible) {
      return;
    }
    L.DomEvent.disableScrollPropagation(drawerEl);
    L.DomEvent.disableClickPropagation(drawerEl);

    const stopNativeWheel = (event: WheelEvent) => {
      event.stopPropagation();
    };
    drawerEl.addEventListener('wheel', stopNativeWheel, { passive: true });
    return () => {
      drawerEl.removeEventListener('wheel', stopNativeWheel);
    };
  }, [isDrawerVisible]);

  // Cancel any pending timers / rAFs on unmount
  useEffect(() => {
    return () => {
      cancelHoverScroll();
      if (mobileScrollRafRef.current !== undefined) {
        cancelAnimationFrame(mobileScrollRafRef.current);
        mobileScrollRafRef.current = undefined;
      }
    };
  }, [cancelHoverScroll]);

  const scrollListToSpot = useCallback((spotKey: string) => {
    if (!scrollOnHoverRef.current || !isListOpenRef.current) {
      return;
    }
    const targetEl = listItemBySpotRef.current.get(spotKey);
    if (targetEl) {
      targetEl.scrollIntoView({ block: 'nearest' });
    }
  }, []);

  const actionScrollListDrawer = useCallback(() => {
    if (!isMobile || !listScrollRef.current) {
      return;
    }
    if (mobileScrollRafRef.current !== undefined) {
      cancelAnimationFrame(mobileScrollRafRef.current);
    }
    mobileScrollRafRef.current = requestAnimationFrame(() => {
      mobileScrollRafRef.current = undefined;
      const container = listScrollRef.current;
      if (!container) {
        return;
      }
      const containerRect = container.getBoundingClientRect();
      const midY = containerRect.top + containerRect.height / 2;
      const items = container.querySelectorAll<HTMLElement>('[data-spot-key]');
      let closestKey: string | undefined;
      let closestDist = Number.POSITIVE_INFINITY;

      items.forEach((item) => {
        const rect = item.getBoundingClientRect();
        const itemMidY = rect.top + rect.height / 2;
        const dist = Math.abs(itemMidY - midY);
        if (dist < closestDist) {
          closestDist = dist;
          closestKey = item.dataset.spotKey;
        }
      });

      if (closestKey !== undefined) {
        setHighlightedSpotKey(closestKey);
      }
    });
  }, [isMobile]);

  const actionToggleScrollOnHover = useCallback(() => {
    setScrollOnHover((prev) => {
      const next = !prev;
      patchMapPreferences({ scrollOnHover: next });
      return next;
    });
  }, []);

  const hoverMapSpot = useCallback(
    (spotKey: string) => {
      applyMarkerHighlight(spotKey);
      cancelHoverScroll();
      if (isListOpenRef.current) {
        setHighlightedSpotKey(spotKey);
        if (scrollOnHoverRef.current) {
          hoverScrollTimerRef.current = setTimeout(() => {
            hoverScrollTimerRef.current = undefined;
            scrollListToSpot(spotKey);
          }, HOVER_SCROLL_DELAY_MS);
        }
      }
    },
    [applyMarkerHighlight, cancelHoverScroll, scrollListToSpot],
  );

  const leaveMapSpot = useCallback(
    (spotKey: string) => {
      cancelHoverScroll();
      if (isListOpenRef.current) {
        setHighlightedSpotKey((prev) => (prev === spotKey ? undefined : prev));
      } else if (activeDomHighlightRef.current === spotKey) {
        applyMarkerHighlight(undefined);
      }
    },
    [applyMarkerHighlight, cancelHoverScroll],
  );

  const clearDrawerFocus = useCallback(() => {
    setListSpotKey(undefined);
    setHighlightedSpotKey(undefined);
  }, []);

  const resetDrawer = useCallback(() => {
    setIsListOpen(false);
    setListSpotKey(undefined);
    setHighlightedSpotKey(undefined);
  }, [setIsListOpen]);

  return {
    listDrawerRef,
    listScrollRef,
    listItemBySpotRef,
    isListOpen,
    setIsListOpen,
    isListOpenRef,
    listSpotKey,
    setListSpotKey,
    scrollOnHover,
    scrollOnHoverRef,
    highlightedSpotKey,
    setHighlightedSpotKey,
    drawerPins,
    isDrawerVisible,
    scrollListToSpot,
    hoverMapSpot,
    leaveMapSpot,
    actionScrollListDrawer,
    actionToggleScrollOnHover,
    clearDrawerFocus,
    resetDrawer,
  };
}
