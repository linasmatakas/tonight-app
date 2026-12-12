import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { useBodyScrollLock } from '#shared/hooks/ui';
import { useModal } from '#shared/store/ui';
import { getMapPreferences, saveMapViewPreference } from '#shared/services/storageService';
import { CityOption, MAX_MAP_PINS, MapBounds, MapHexCell, SavedMapView, ScopeFilter } from '#shared/types';
import { createNocturnalMap } from '#shared/utils/maps';
import {
  computeSingleWorldMinZoom,
  FOCUS_HEX_FADE_MS,
  FOCUS_HEX_HOLD_MS,
  getMapViewStorageKey,
  getViewportDebounceMs,
  readMapViewport,
  ViewportSnapshot,
  WORLDWIDE_INITIAL_VIEW,
} from '../utils/mapRendering';

function readSavedMapView(key: string): SavedMapView | undefined {
  const saved = getMapPreferences().lastViewByKey?.[key];
  if (
    saved &&
    typeof saved.lat === 'number' &&
    Number.isFinite(saved.lat) &&
    typeof saved.lng === 'number' &&
    Number.isFinite(saved.lng) &&
    typeof saved.zoom === 'number' &&
    Number.isFinite(saved.zoom)
  ) {
    return saved;
  }
  return undefined;
}

function persistMapView(key: string, map: L.Map): void {
  const center = map.getCenter();
  const zoom = map.getZoom();
  if (!Number.isFinite(center.lat) || !Number.isFinite(center.lng) || !Number.isFinite(zoom)) {
    return;
  }
  saveMapViewPreference(key, { lat: center.lat, lng: center.lng, zoom });
}

export interface UseDashboardMapInstanceParams {
  scope: ScopeFilter;
  selectedCity?: CityOption;
  initialUrlBounds?: MapBounds;
  setMapBounds: (bounds: MapBounds | undefined) => void;
  isFullscreen: boolean;
  onExitFullscreen: () => void;
}

/**
 * Manages the Leaflet map instance lifecycle, layer groups, saved-view persistence,
 * zoom-adaptive viewport syncing, fullscreen scroll lock, and hex-click zoom framing.
 */
export function useDashboardMapInstance({
  scope,
  selectedCity,
  initialUrlBounds,
  setMapBounds,
  isFullscreen,
  onExitFullscreen,
}: UseDashboardMapInstanceParams) {
  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markersLayerRef = useRef<L.LayerGroup>(undefined);
  const focusHexLayerRef = useRef<L.LayerGroup>(undefined);
  const crawlLayerRef = useRef<L.LayerGroup>(undefined);
  const walkHaloLayerRef = useRef<L.LayerGroup>(undefined);
  const focusHexHoldTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const focusHexClearTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const viewportTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const [viewport, setViewport] = useState<ViewportSnapshot>();
  const [isViewportPending, setIsViewportPending] = useState(false);

  const activeCity = scope === ScopeFilter.CITY ? (selectedCity?.city ?? '') : '';
  const activeRegion = scope === ScopeFilter.CITY ? (selectedCity?.region ?? '') : '';
  const mapViewKey = getMapViewStorageKey(scope, activeCity);
  const mapViewKeyRef = useRef(mapViewKey);
  const initialUrlBoundsRef = useRef(initialUrlBounds);
  const setMapBoundsRef = useRef(setMapBounds);
  const onExitFullscreenRef = useRef(onExitFullscreen);
  const prevFullscreenRef = useRef(isFullscreen);

  useEffect(() => {
    mapViewKeyRef.current = mapViewKey;
  }, [mapViewKey]);

  useEffect(() => {
    setMapBoundsRef.current = setMapBounds;
  }, [setMapBounds]);

  useEffect(() => {
    onExitFullscreenRef.current = onExitFullscreen;
  }, [onExitFullscreen]);

  const cityCenter = useMemo(
    () =>
      selectedCity?.lat !== undefined && selectedCity?.lng !== undefined
        ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
        : WORLDWIDE_INITIAL_VIEW,
    [selectedCity?.lat, selectedCity?.lng],
  );

  const targetInitialView = useMemo(
    () => (scope === ScopeFilter.WORLDWIDE ? WORLDWIDE_INITIAL_VIEW : cityCenter),
    [scope, cityCenter],
  );

  const persistCurrentView = useCallback(() => {
    if (mapInstanceRef.current) {
      persistMapView(mapViewKeyRef.current, mapInstanceRef.current);
    }
  }, []);

  const syncViewportImmediate = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) {
      return;
    }
    if (viewportTimerRef.current) {
      clearTimeout(viewportTimerRef.current);
      viewportTimerRef.current = undefined;
    }
    setIsViewportPending(false);
    const nextViewport = readMapViewport(map);
    setViewport(nextViewport);
    setMapBoundsRef.current(nextViewport.bounds);
  }, []);

  const markViewportMoving = useCallback(() => {
    setIsViewportPending(true);
  }, []);

  const scheduleViewportSync = useCallback(() => {
    setIsViewportPending(true);
    if (viewportTimerRef.current) {
      clearTimeout(viewportTimerRef.current);
    }
    const currentZoom = mapInstanceRef.current?.getZoom() ?? 12;
    const debounceMs = getViewportDebounceMs(currentZoom);

    viewportTimerRef.current = setTimeout(() => {
      const map = mapInstanceRef.current;
      setIsViewportPending(false);
      if (map) {
        const nextViewport = readMapViewport(map);
        setViewport(nextViewport);
        setMapBoundsRef.current(nextViewport.bounds);
        persistMapView(mapViewKeyRef.current, map);
      }
    }, debounceMs);
  }, []);

  // Lock page scroll & allow Escape to exit fullscreen map
  useBodyScrollLock(isFullscreen);

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }

    const listenKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !useModal.getState().isDialogOpen &&
        !document.querySelector('[role="dialog"][aria-modal="true"]')
      ) {
        onExitFullscreenRef.current();
      }
    };
    window.addEventListener('keydown', listenKeyDown);

    return () => {
      window.removeEventListener('keydown', listenKeyDown);
    };
  }, [isFullscreen]);

  const syncSingleWorldMinZoom = useCallback(() => {
    const map = mapInstanceRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) {
      return;
    }
    const minZoom = computeSingleWorldMinZoom(container.clientWidth);
    map.setMinZoom(minZoom);
    if (map.getZoom() < minZoom) {
      map.setZoom(minZoom, { animate: false });
    }
  }, []);

  // Recalculate Leaflet viewport dimensions and single-world minZoom whenever fullscreen toggles
  useEffect(() => {
    if (prevFullscreenRef.current === isFullscreen) {
      return;
    }
    prevFullscreenRef.current = isFullscreen;
    const frameId = requestAnimationFrame(() => {
      mapInstanceRef.current?.invalidateSize();
      syncSingleWorldMinZoom();
    });
    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
      syncSingleWorldMinZoom();
      syncViewportImmediate();
    }, 180);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
    };
  }, [isFullscreen, syncSingleWorldMinZoom, syncViewportImmediate]);

  // Keep single-world minZoom synced when the window is resized
  useEffect(() => {
    const listenResize = () => {
      syncSingleWorldMinZoom();
    };
    window.addEventListener('resize', listenResize);
    return () => {
      window.removeEventListener('resize', listenResize);
    };
  }, [syncSingleWorldMinZoom]);

  // Initialize Leaflet map once and re-center only when scope or selected city changes
  useEffect(() => {
    if (!mapContainerRef.current) {
      return;
    }

    if (!mapInstanceRef.current) {
      const minZoom = computeSingleWorldMinZoom(mapContainerRef.current.clientWidth);
      const savedView = readSavedMapView(mapViewKey);
      const startLat = savedView?.lat ?? targetInitialView.lat;
      const startLng = savedView?.lng ?? targetInitialView.lng;
      const startZoom = Math.max(minZoom, savedView?.zoom ?? targetInitialView.zoom);
      const map = createNocturnalMap(mapContainerRef.current, {
        center: [startLat, startLng],
        zoom: startZoom,
        minZoom,
      });

      const savedBounds = initialUrlBoundsRef.current;
      if (savedBounds) {
        map.fitBounds(
          [
            [savedBounds.south, savedBounds.west],
            [savedBounds.north, savedBounds.east],
          ],
          { animate: false },
        );
      }

      walkHaloLayerRef.current = L.layerGroup().addTo(map);
      markersLayerRef.current = L.layerGroup().addTo(map);
      focusHexLayerRef.current = L.layerGroup().addTo(map);
      crawlLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      map.on('movestart', markViewportMoving);
      map.on('zoomstart', markViewportMoving);
      map.on('moveend', scheduleViewportSync);
      map.on('zoomend', scheduleViewportSync);
    } else {
      const savedView = readSavedMapView(mapViewKey);
      const nextLat = savedView?.lat ?? targetInitialView.lat;
      const nextLng = savedView?.lng ?? targetInitialView.lng;
      const nextZoom = savedView?.zoom ?? targetInitialView.zoom;
      mapInstanceRef.current.setView([nextLat, nextLng], nextZoom, {
        animate: true,
      });
    }

    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
      syncViewportImmediate();
    }, 150);

    return () => clearTimeout(timer);
  }, [
    scope,
    activeCity,
    activeRegion,
    mapViewKey,
    targetInitialView.lat,
    targetInitialView.lng,
    targetInitialView.zoom,
    markViewportMoving,
    scheduleViewportSync,
    syncViewportImmediate,
  ]);

  // Cleanup Leaflet map instance and timers on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        persistMapView(mapViewKeyRef.current, mapInstanceRef.current);
      }
      if (viewportTimerRef.current) {
        clearTimeout(viewportTimerRef.current);
        viewportTimerRef.current = undefined;
      }
      if (focusHexHoldTimerRef.current) {
        clearTimeout(focusHexHoldTimerRef.current);
        focusHexHoldTimerRef.current = undefined;
      }
      if (focusHexClearTimerRef.current) {
        clearTimeout(focusHexClearTimerRef.current);
        focusHexClearTimerRef.current = undefined;
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = undefined;
        walkHaloLayerRef.current = undefined;
        markersLayerRef.current = undefined;
        focusHexLayerRef.current = undefined;
        crawlLayerRef.current = undefined;
      }
    };
  }, []);

  const showFadingFocusHex = useCallback((polygonCoords: [number, number][]) => {
    const focusLayer = focusHexLayerRef.current;
    if (!focusLayer) {
      return;
    }

    if (focusHexHoldTimerRef.current) {
      clearTimeout(focusHexHoldTimerRef.current);
      focusHexHoldTimerRef.current = undefined;
    }
    if (focusHexClearTimerRef.current) {
      clearTimeout(focusHexClearTimerRef.current);
      focusHexClearTimerRef.current = undefined;
    }

    focusLayer.clearLayers();

    const ghost = L.polygon(polygonCoords, {
      className: 'tonight-hex-focus-ghost',
      interactive: false,
      smoothFactor: 0,
    }).addTo(focusLayer);

    focusHexHoldTimerRef.current = setTimeout(() => {
      const el = ghost.getElement();
      if (el) {
        el.classList.add('tonight-hex-focus-ghost--fading');
      }
      focusHexClearTimerRef.current = setTimeout(() => {
        focusLayer.clearLayers();
      }, FOCUS_HEX_FADE_MS);
    }, FOCUS_HEX_HOLD_MS);
  }, []);

  const zoomMapToHexCell = useCallback(
    (cell: MapHexCell) => {
      const map = mapInstanceRef.current;
      if (!map) {
        return;
      }

      showFadingFocusHex(cell.polygon);

      const currentZoom = map.getZoom();
      if (cell.atMaxZoom) {
        map.setView([cell.center.lat, cell.center.lng], Math.max(currentZoom, 17), { animate: true });
        return;
      }

      const hasDistinctContentBounds =
        cell.contentBounds !== undefined &&
        (cell.contentBounds.north > cell.contentBounds.south || cell.contentBounds.east > cell.contentBounds.west);

      const targetBounds = hasDistinctContentBounds ? (cell.contentBounds ?? cell.bounds) : cell.bounds;

      const leafletBounds = L.latLngBounds(
        [targetBounds.south, targetBounds.west],
        [targetBounds.north, targetBounds.east],
      );

      const padding: [number, number] = [36, 36];
      const fittedZoom = map.getBoundsZoom(leafletBounds, false, L.point(padding[0], padding[1]));

      if (cell.count > MAX_MAP_PINS && fittedZoom <= currentZoom) {
        map.setView(leafletBounds.getCenter(), Math.min(17, currentZoom + 1.5), { animate: true });
        return;
      }

      map.fitBounds(leafletBounds, {
        padding,
        maxZoom: 17,
        animate: true,
      });
    },
    [showFadingFocusHex],
  );

  return {
    mapContainerRef,
    mapInstanceRef,
    markersLayerRef,
    walkHaloLayerRef,
    crawlLayerRef,
    viewport,
    isViewportPending,
    persistCurrentView,
    zoomMapToHexCell,
  };
}
