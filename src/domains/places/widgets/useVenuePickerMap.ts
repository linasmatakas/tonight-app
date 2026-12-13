import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type L from 'leaflet';
import { LocationKind, type Coordinates, type UserLocation } from '#shared/types';
import { PINNED_SPOT_LABEL } from '#shared/utils/activity';
import { ANIMATION_DURATION } from '#shared/utils/animations';
import { useMapWheelZoom } from '#shared/hooks/ui';
import { useReverseGeocode } from '../state/usePlacesSearch';
import { buildCityHexRing, buildCityPanBounds, clampPointToCityHex, isPointInHex } from '../utils/cityHexBounds';

type MapsModule = typeof import('#shared/utils/maps');

const MODAL_SETTLE_DELAY_MS = Math.ceil(ANIMATION_DURATION.OVERLAY * 1000) + 20;
const INITIAL_CITY_ZOOM = 11;
const MIN_CITY_HEX_ZOOM = 6;

export enum VenueSelectionMode {
  EMPTY = 'empty',
  TEXT_ONLY = 'text_only',
  CUSTOM_PIN = 'custom_pin',
  SELECTED_VENUE = 'selected_venue',
}

function resolveInitialSelectionMode(
  activeVenue: string,
  coords?: Coordinates,
  initialLocationKind?: LocationKind,
): VenueSelectionMode {
  const hasName = activeVenue.trim().length > 0;
  if (coords !== undefined) {
    if (initialLocationKind === LocationKind.CUSTOM_PIN) {
      return VenueSelectionMode.CUSTOM_PIN;
    }
    if (initialLocationKind === LocationKind.VENUE || hasName) {
      return VenueSelectionMode.SELECTED_VENUE;
    }
    return VenueSelectionMode.CUSTOM_PIN;
  }
  return hasName ? VenueSelectionMode.TEXT_ONLY : VenueSelectionMode.EMPTY;
}

export interface UseVenuePickerMapOptions {
  location: UserLocation;
  activeVenue: string;
  coords?: Coordinates;
  initialLocationKind?: LocationKind;
  disabled?: boolean;
  onChange?: (value: string) => void;
  onSelectVenue?: (address?: string, coords?: Coordinates, locationKind?: LocationKind) => void;
}

export function useVenuePickerMap({
  location,
  activeVenue,
  coords,
  initialLocationKind,
  disabled,
  onChange,
  onSelectVenue,
}: UseVenuePickerMapOptions) {
  const { city, lat: cityLat, lng: cityLng } = location;
  const lat = coords?.lat;
  const lng = coords?.lng;

  const [selectionMode, setSelectionMode] = useState<VenueSelectionMode>(() =>
    resolveInitialSelectionMode(activeVenue, coords, initialLocationKind),
  );
  const [wasClampedToCity, setWasClampedToCity] = useState(false);
  const [activeGeocodeId, setActiveGeocodeId] = useState<number | undefined>(undefined);

  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markerRef = useRef<L.Marker>(undefined);
  const hexLayerRef = useRef<L.Polygon>(undefined);
  const mapsModuleRef = useRef<MapsModule>(undefined);
  const modeRef = useRef<VenueSelectionMode>(selectionMode);
  const isCustomPinLabelRef = useRef(selectionMode === VenueSelectionMode.CUSTOM_PIN && activeVenue.trim().length > 0);
  const geocodeRequestIdRef = useRef(0);

  const latRef = useRef(lat);
  const lngRef = useRef(lng);
  const disabledRef = useRef(disabled);
  const activeVenueRef = useRef(activeVenue);
  const onChangeRef = useRef(onChange);
  const onSelectVenueRef = useRef(onSelectVenue);

  useEffect(() => {
    latRef.current = lat;
    lngRef.current = lng;
    disabledRef.current = disabled;
    activeVenueRef.current = activeVenue;
    onChangeRef.current = onChange;
    onSelectVenueRef.current = onSelectVenue;
  }, [lat, lng, disabled, activeVenue, onChange, onSelectVenue]);

  const { reverseGeocode } = useReverseGeocode();
  const reverseGeocodeRef = useRef(reverseGeocode);
  useEffect(() => {
    reverseGeocodeRef.current = reverseGeocode;
  }, [reverseGeocode]);

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: mapContainerRef,
    mapRef: mapInstanceRef,
  });

  const cityCenter = useMemo(() => ({ lat: cityLat, lng: cityLng }), [cityLat, cityLng]);

  const cityHexRing = useMemo(() => buildCityHexRing(cityCenter), [cityCenter]);

  const searchCenter = useMemo(() => ({ lat: lat ?? cityLat, lng: lng ?? cityLng }), [lat, lng, cityLat, cityLng]);

  const clampToCity = useCallback(
    (point: Coordinates) => clampPointToCityHex(point, cityCenter, cityHexRing),
    [cityCenter, cityHexRing],
  );

  const isWithinCityHex = useCallback((point: Coordinates) => isPointInHex(point, cityHexRing), [cityHexRing]);

  const updateSelectionMode = useCallback((nextMode: VenueSelectionMode) => {
    modeRef.current = nextMode;
    setSelectionMode(nextMode);
  }, []);

  const cancelPendingGeocode = useCallback(() => {
    geocodeRequestIdRef.current += 1;
    setActiveGeocodeId(undefined);
  }, []);

  const commitPinRef = useRef<(rawCoords: Coordinates, map: L.Map) => Promise<void>>(async () => undefined);

  const updateMarker = useCallback(
    (map: L.Map, markerLat: number, markerLng: number, titleText: string, draggable: boolean) => {
      const mapsMod = mapsModuleRef.current;
      if (!mapsMod) {
        return;
      }
      const nextMarker = mapsMod.createOrUpdateVenueMarker(map, markerRef.current, {
        title: titleText,
        subtitle: city,
        lat: markerLat,
        lng: markerLng,
        draggable,
      });

      if (draggable) {
        nextMarker.on('dragend', () => {
          if (disabledRef.current || modeRef.current !== VenueSelectionMode.CUSTOM_PIN) {
            return;
          }
          const pos = nextMarker.getLatLng();
          void commitPinRef.current({ lat: pos.lat, lng: pos.lng }, map);
        });
      }

      markerRef.current = nextMarker;
    },
    [city],
  );

  const commitPinPosition = useCallback(
    async (rawCoords: Coordinates, map: L.Map) => {
      const requestId = ++geocodeRequestIdRef.current;
      setActiveGeocodeId(requestId);

      const clamped = clampToCity(rawCoords);
      const nextCoords = clamped.coords;
      setWasClampedToCity(clamped.wasClamped);

      const currentName = activeVenueRef.current.trim();
      const shouldPreserveName =
        currentName.length > 0 && (modeRef.current === VenueSelectionMode.TEXT_ONLY || isCustomPinLabelRef.current);

      updateSelectionMode(VenueSelectionMode.CUSTOM_PIN);
      isCustomPinLabelRef.current = shouldPreserveName;

      // Commit coordinates immediately so hasPin, Clear pin, and form submission stay in sync during lookup
      latRef.current = nextCoords.lat;
      lngRef.current = nextCoords.lng;
      updateMarker(
        map,
        nextCoords.lat,
        nextCoords.lng,
        shouldPreserveName ? activeVenueRef.current : 'Finding address...',
        !disabledRef.current,
      );
      onSelectVenueRef.current?.(undefined, nextCoords, LocationKind.CUSTOM_PIN);

      if (clamped.wasClamped) {
        map.panTo([nextCoords.lat, nextCoords.lng], { animate: true });
      }

      const revRes = await reverseGeocodeRef.current(nextCoords);
      if (requestId !== geocodeRequestIdRef.current) {
        return;
      }
      setActiveGeocodeId(undefined);

      const resolvedAddress = revRes.ok
        ? revRes.data.address || `${nextCoords.lat.toFixed(4)}, ${nextCoords.lng.toFixed(4)}`
        : `Near ${nextCoords.lat.toFixed(4)}, ${nextCoords.lng.toFixed(4)}`;

      // Re-evaluate after await so any custom name typed while geocoding is never overwritten
      if (!isCustomPinLabelRef.current) {
        const resolvedName = revRes.ok
          ? revRes.data.name || revRes.data.displayName || PINNED_SPOT_LABEL
          : `${city} Spot`;
        activeVenueRef.current = resolvedName;
        onChangeRef.current?.(resolvedName);
      }

      onSelectVenueRef.current?.(resolvedAddress, nextCoords, LocationKind.CUSTOM_PIN);
    },
    [city, clampToCity, updateMarker, updateSelectionMode],
  );

  useEffect(() => {
    commitPinRef.current = commitPinPosition;
  }, [commitPinPosition]);

  const isPinDraggable = !disabled && selectionMode === VenueSelectionMode.CUSTOM_PIN;

  // Initialize Leaflet map, render city hex boundary, and settle cleanly after modal entrance animation
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) {
      return;
    }

    let cancelled = false;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    const initialPinLat = latRef.current;
    const initialPinLng = lngRef.current;
    const initialLat = initialPinLat ?? cityCenter.lat;
    const initialLng = initialPinLng ?? cityCenter.lng;
    const initialZoom = initialPinLat !== undefined && initialPinLng !== undefined ? 15 : INITIAL_CITY_ZOOM;

    const fitInitialView = (map: L.Map) => {
      if (latRef.current !== undefined && lngRef.current !== undefined) {
        return;
      }
      map.setView([cityCenter.lat, cityCenter.lng], INITIAL_CITY_ZOOM, { animate: false });
    };

    const initOrSyncMap = async () => {
      if (!mapsModuleRef.current) {
        const mod = await import('#shared/utils/maps');
        if (cancelled) {
          return;
        }
        mapsModuleRef.current = mod;
      }

      const L = (await import('leaflet')).default;
      if (cancelled) {
        return;
      }

      const panBounds = buildCityPanBounds(cityCenter);
      if (!mapInstanceRef.current) {
        const map = mapsModuleRef.current.createNocturnalMap(container, {
          center: [initialLat, initialLng],
          zoom: initialZoom,
          minZoom: MIN_CITY_HEX_ZOOM,
          zoomSnap: 0.25,
          attributionControl: false,
          maxBounds: panBounds,
          maxBoundsViscosity: 0.85,
        });

        mapInstanceRef.current = map;

        if (initialPinLat !== undefined && initialPinLng !== undefined) {
          updateMarker(
            map,
            initialPinLat,
            initialPinLng,
            activeVenueRef.current || 'Selected Venue',
            !disabledRef.current && modeRef.current === VenueSelectionMode.CUSTOM_PIN,
          );
        }
      } else {
        mapInstanceRef.current.setMaxBounds(panBounds);
        mapInstanceRef.current.setMinZoom(MIN_CITY_HEX_ZOOM);
      }

      const currentMap = mapInstanceRef.current;
      if (hexLayerRef.current) {
        hexLayerRef.current.remove();
        hexLayerRef.current = undefined;
      }
      if (currentMap) {
        hexLayerRef.current = L.polygon(cityHexRing, {
          color: 'var(--color-accent-fill)',
          weight: 2,
          opacity: 0.7,
          dashArray: '6 5',
          fillColor: 'var(--color-accent-fill)',
          fillOpacity: 0.06,
          interactive: false,
        }).addTo(currentMap);

        fitInitialView(currentMap);

        // Wait out the modal's CSS entrance animation before final Leaflet measurement
        settleTimer = setTimeout(() => {
          if (cancelled || !mapInstanceRef.current) {
            return;
          }
          mapInstanceRef.current.invalidateSize({ animate: false });
          fitInitialView(mapInstanceRef.current);
        }, MODAL_SETTLE_DELAY_MS);
      }
    };

    void initOrSyncMap();

    return () => {
      cancelled = true;
      if (settleTimer) {
        clearTimeout(settleTimer);
      }
    };
  }, [city, cityCenter, cityHexRing, updateMarker]);

  // Sync map marker with form coordinates, venue name, and locked/draggable state
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) {
      return;
    }

    if (lat !== undefined && lng !== undefined) {
      updateMarker(map, lat, lng, activeVenue || 'Selected Venue', isPinDraggable);
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = undefined;
    }
  }, [lat, lng, activeVenue, isPinDraggable, updateMarker]);

  // Cleanup map instance on unmount
  useEffect(() => {
    return () => {
      geocodeRequestIdRef.current += 1;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = undefined;
      }
      hexLayerRef.current = undefined;
      markerRef.current = undefined;
    };
  }, []);

  const selectVerifiedVenue = useCallback(
    (name: string, address: string, exactCoords: Coordinates, overrideCityCenter?: Coordinates) => {
      cancelPendingGeocode();
      setWasClampedToCity(false);
      isCustomPinLabelRef.current = false;
      updateSelectionMode(VenueSelectionMode.SELECTED_VENUE);

      latRef.current = exactCoords.lat;
      lngRef.current = exactCoords.lng;
      activeVenueRef.current = name;

      if (mapInstanceRef.current) {
        if (overrideCityCenter) {
          mapInstanceRef.current.setMaxBounds(buildCityPanBounds(overrideCityCenter));
        }
        mapInstanceRef.current.flyTo([exactCoords.lat, exactCoords.lng], 16, { duration: 1.2 });
        updateMarker(mapInstanceRef.current, exactCoords.lat, exactCoords.lng, name, false);
      }

      onChangeRef.current?.(name);
      onSelectVenueRef.current?.(address, exactCoords, LocationKind.VENUE);
    },
    [cancelPendingGeocode, updateMarker, updateSelectionMode],
  );

  const dropPinAtClientPoint = (clientX: number, clientY: number) => {
    const map = mapInstanceRef.current;
    const container = mapContainerRef.current;
    if (!map || !container || disabled || modeRef.current === VenueSelectionMode.SELECTED_VENUE) {
      return;
    }
    const rect = container.getBoundingClientRect();
    const latLng = map.containerPointToLatLng([clientX - rect.left, clientY - rect.top]);
    void commitPinPosition({ lat: latLng.lat, lng: latLng.lng }, map);
  };

  const dropPinAtCenter = () => {
    const map = mapInstanceRef.current;
    if (!map || disabled || modeRef.current === VenueSelectionMode.SELECTED_VENUE) {
      return;
    }
    const center = map.getCenter();
    void commitPinPosition({ lat: center.lat, lng: center.lng }, map);
  };

  const handleTextInputChange = (nextValue: string) => {
    const hasText = nextValue.trim().length > 0;
    activeVenueRef.current = nextValue;
    onChange?.(nextValue);

    if (modeRef.current === VenueSelectionMode.CUSTOM_PIN) {
      isCustomPinLabelRef.current = true;
      return;
    }

    if (modeRef.current === VenueSelectionMode.SELECTED_VENUE) {
      cancelPendingGeocode();
      setWasClampedToCity(false);
      isCustomPinLabelRef.current = false;
      latRef.current = undefined;
      lngRef.current = undefined;
      onSelectVenue?.(undefined, undefined, hasText ? LocationKind.TEXT_ONLY : undefined);
      updateSelectionMode(hasText ? VenueSelectionMode.TEXT_ONLY : VenueSelectionMode.EMPTY);
      return;
    }

    setWasClampedToCity(false);
    onSelectVenue?.(undefined, undefined, hasText ? LocationKind.TEXT_ONLY : undefined);
    updateSelectionMode(hasText ? VenueSelectionMode.TEXT_ONLY : VenueSelectionMode.EMPTY);
  };

  const handleUseCustomText = () => {
    const hasText = activeVenueRef.current.trim().length > 0;
    if (modeRef.current === VenueSelectionMode.CUSTOM_PIN) {
      isCustomPinLabelRef.current = true;
      return;
    }
    if (modeRef.current === VenueSelectionMode.SELECTED_VENUE) {
      cancelPendingGeocode();
      setWasClampedToCity(false);
      latRef.current = undefined;
      lngRef.current = undefined;
      onSelectVenue?.(undefined, undefined, hasText ? LocationKind.TEXT_ONLY : undefined);
      updateSelectionMode(hasText ? VenueSelectionMode.TEXT_ONLY : VenueSelectionMode.EMPTY);
    }
  };

  const clearPin = () => {
    cancelPendingGeocode();
    setWasClampedToCity(false);
    latRef.current = undefined;
    lngRef.current = undefined;

    if (modeRef.current === VenueSelectionMode.SELECTED_VENUE) {
      isCustomPinLabelRef.current = false;
      activeVenueRef.current = '';
      onChange?.('');
      onSelectVenue?.(undefined, undefined, undefined);
      updateSelectionMode(VenueSelectionMode.EMPTY);
      return;
    }

    const keepCustomName = isCustomPinLabelRef.current && activeVenueRef.current.trim().length > 0;
    isCustomPinLabelRef.current = false;

    if (!keepCustomName) {
      activeVenueRef.current = '';
      onChange?.('');
    }
    onSelectVenue?.(undefined, undefined, keepCustomName ? LocationKind.TEXT_ONLY : undefined);
    updateSelectionMode(keepCustomName ? VenueSelectionMode.TEXT_ONLY : VenueSelectionMode.EMPTY);
  };

  const clearAll = () => {
    cancelPendingGeocode();
    setWasClampedToCity(false);
    isCustomPinLabelRef.current = false;
    latRef.current = undefined;
    lngRef.current = undefined;
    activeVenueRef.current = '';
    onChange?.('');
    onSelectVenue?.(undefined, undefined, undefined);
    updateSelectionMode(VenueSelectionMode.EMPTY);
  };

  return {
    mapContainerRef,
    searchCenter,
    selectionMode,
    isReverseGeocoding: activeGeocodeId !== undefined,
    wasClampedToCity,
    showScrollZoomHint,
    isWithinCityHex,
    selectVerifiedVenue,
    dropPinAtClientPoint,
    dropPinAtCenter,
    handleTextInputChange,
    handleUseCustomText,
    clearPin,
    clearAll,
  };
}
