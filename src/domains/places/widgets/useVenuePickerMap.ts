import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type L from 'leaflet';
import type { CityOption, Coordinates } from '#shared/types';
import { ANIMATION_DURATION } from '#shared/utils/animations';
import { useMapWheelZoom } from '#shared/hooks/ui';
import { useReverseGeocode } from '../state/usePlacesSearch';
import { buildCityHexRing, buildCityPanBounds, clampPointToCityHex } from '../utils/cityHexBounds';

type MapsModule = typeof import('#shared/utils/maps');

const MODAL_SETTLE_DELAY_MS = Math.ceil(ANIMATION_DURATION.OVERLAY * 1000) + 20;

export interface UseVenuePickerMapOptions {
  selectedCity: CityOption;
  activeVenue: string;
  coords?: Coordinates;
  disabled?: boolean;
  onChange?: (value: string) => void;
  onSelectVenue?: (address?: string, coords?: Coordinates) => void;
}

export function useVenuePickerMap({
  selectedCity,
  activeVenue,
  coords,
  disabled,
  onChange,
  onSelectVenue,
}: UseVenuePickerMapOptions) {
  const city = selectedCity.city;
  const lat = coords?.lat;
  const lng = coords?.lng;

  const [wasClampedToCity, setWasClampedToCity] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markerRef = useRef<L.Marker>(undefined);
  const hexLayerRef = useRef<L.Polygon>(undefined);
  const mapsModuleRef = useRef<MapsModule>(undefined);
  const lastAutoFilledNameRef = useRef<string | undefined>(undefined);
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

  const { reverseGeocode, isReverseGeocoding } = useReverseGeocode();
  const reverseGeocodeRef = useRef(reverseGeocode);
  useEffect(() => {
    reverseGeocodeRef.current = reverseGeocode;
  }, [reverseGeocode]);

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: mapContainerRef,
    mapRef: mapInstanceRef,
  });

  const hasCityCoords = selectedCity.lat !== undefined && selectedCity.lng !== undefined;
  const cityMeta = useMemo(
    () => (hasCityCoords ? { lat: selectedCity.lat!, lng: selectedCity.lng!, zoom: 11 } : { lat: 20, lng: 0, zoom: 2 }),
    [hasCityCoords, selectedCity.lat, selectedCity.lng],
  );

  const cityHexRing = useMemo(
    () => (hasCityCoords ? buildCityHexRing({ lat: cityMeta.lat, lng: cityMeta.lng }) : undefined),
    [hasCityCoords, cityMeta.lat, cityMeta.lng],
  );

  const searchCenter = useMemo(
    () => ({ lat: lat ?? cityMeta.lat, lng: lng ?? cityMeta.lng }),
    [lat, lng, cityMeta.lat, cityMeta.lng],
  );

  const clampToCity = useCallback(
    (point: Coordinates) =>
      cityHexRing
        ? clampPointToCityHex(point, { lat: cityMeta.lat, lng: cityMeta.lng }, cityHexRing)
        : { coords: point, wasClamped: false },
    [cityHexRing, cityMeta.lat, cityMeta.lng],
  );

  const commitPinPosition = useCallback(
    async (rawCoords: Coordinates, map: L.Map) => {
      const requestId = ++geocodeRequestIdRef.current;
      const clamped = clampToCity(rawCoords);
      setWasClampedToCity(clamped.wasClamped);
      const nextCoords = clamped.coords;

      markerRef.current?.setLatLng([nextCoords.lat, nextCoords.lng]);

      const currentName = activeVenueRef.current.trim();
      const isCustomUserName = currentName.length > 0 && currentName !== lastAutoFilledNameRef.current;

      const revRes = await reverseGeocodeRef.current(nextCoords);
      if (requestId !== geocodeRequestIdRef.current) {
        return;
      }
      if (revRes.ok) {
        const revData = revRes.data;
        const resolvedName = isCustomUserName
          ? activeVenueRef.current
          : revData.name || revData.displayName || 'Pinned Spot';
        if (!isCustomUserName) {
          lastAutoFilledNameRef.current = resolvedName;
        }
        const resolvedAddress = revData.address || `${nextCoords.lat.toFixed(4)}, ${nextCoords.lng.toFixed(4)}`;
        onChangeRef.current?.(resolvedName);
        onSelectVenueRef.current?.(resolvedAddress, nextCoords);
        return;
      }

      const fallbackAddress = `Near ${nextCoords.lat.toFixed(4)}, ${nextCoords.lng.toFixed(4)}`;
      const fallbackName = isCustomUserName ? activeVenueRef.current : `${city} Spot`;
      if (!isCustomUserName) {
        lastAutoFilledNameRef.current = fallbackName;
      }
      onChangeRef.current?.(fallbackName);
      onSelectVenueRef.current?.(fallbackAddress, nextCoords);
      map.panTo([nextCoords.lat, nextCoords.lng], { animate: true });
    },
    [city, clampToCity],
  );

  const commitPinRef = useRef(commitPinPosition);
  useEffect(() => {
    commitPinRef.current = commitPinPosition;
  }, [commitPinPosition]);

  const updateMarker = useCallback(
    (map: L.Map, markerLat: number, markerLng: number, titleText: string) => {
      const mapsMod = mapsModuleRef.current;
      if (!mapsMod) {
        return;
      }
      const nextMarker = mapsMod.createOrUpdateVenueMarker(map, markerRef.current, {
        title: titleText,
        subtitle: city,
        lat: markerLat,
        lng: markerLng,
        draggable: !disabledRef.current,
      });

      nextMarker.on('dragend', () => {
        if (disabledRef.current) {
          return;
        }
        const pos = nextMarker.getLatLng();
        void commitPinRef.current({ lat: pos.lat, lng: pos.lng }, map);
      });

      markerRef.current = nextMarker;
    },
    [city],
  );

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
    const initialLat = initialPinLat ?? cityMeta.lat;
    const initialLng = initialPinLng ?? cityMeta.lng;
    const initialZoom = initialPinLat !== undefined && initialPinLng !== undefined ? 15 : cityMeta.zoom;

    const fitInitialView = (map: L.Map, hexLayer: L.Polygon | undefined) => {
      if (latRef.current !== undefined && lngRef.current !== undefined) {
        return;
      }
      if (hexLayer) {
        map.fitBounds(hexLayer.getBounds(), { padding: [14, 14], animate: false });
      } else {
        map.setView([cityMeta.lat, cityMeta.lng], cityMeta.zoom, { animate: false });
      }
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

      if (!mapInstanceRef.current) {
        const panBounds = hasCityCoords ? buildCityPanBounds({ lat: cityMeta.lat, lng: cityMeta.lng }) : undefined;
        const map = mapsModuleRef.current.createNocturnalMap(container, {
          center: [initialLat, initialLng],
          zoom: initialZoom,
          minZoom: hasCityCoords ? 8 : 2,
          zoomSnap: 0.25,
          attributionControl: false,
          ...(panBounds ? { maxBounds: panBounds, maxBoundsViscosity: 0.85 } : {}),
        });

        mapInstanceRef.current = map;

        if (initialPinLat !== undefined && initialPinLng !== undefined) {
          updateMarker(map, initialPinLat, initialPinLng, activeVenueRef.current || 'Selected Venue');
        }
      } else if (hasCityCoords) {
        mapInstanceRef.current.setMaxBounds(buildCityPanBounds({ lat: cityMeta.lat, lng: cityMeta.lng }));
        mapInstanceRef.current.setMinZoom(8);
      }

      const currentMap = mapInstanceRef.current;
      if (hexLayerRef.current) {
        hexLayerRef.current.remove();
        hexLayerRef.current = undefined;
      }
      if (currentMap && cityHexRing) {
        hexLayerRef.current = L.polygon(cityHexRing, {
          color: 'var(--color-accent-fill)',
          weight: 2,
          opacity: 0.7,
          dashArray: '6 5',
          fillColor: 'var(--color-accent-fill)',
          fillOpacity: 0.06,
          interactive: false,
        }).addTo(currentMap);
      }

      if (currentMap) {
        fitInitialView(currentMap, hexLayerRef.current);

        // Wait out the modal's CSS entrance animation before final Leaflet measurement
        settleTimer = setTimeout(() => {
          if (cancelled || !mapInstanceRef.current) {
            return;
          }
          mapInstanceRef.current.invalidateSize({ animate: false });
          fitInitialView(mapInstanceRef.current, hexLayerRef.current);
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
  }, [city, cityHexRing, cityMeta.lat, cityMeta.lng, cityMeta.zoom, hasCityCoords, updateMarker]);

  // Sync map marker with form coordinates and venue name
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) {
      return;
    }

    if (lat !== undefined && lng !== undefined) {
      updateMarker(map, lat, lng, activeVenue || 'Selected Venue');
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = undefined;
    }
  }, [lat, lng, activeVenue, updateMarker]);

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

  const focusSelectedPlace = (name: string, rawCoords: Coordinates): Coordinates => {
    geocodeRequestIdRef.current += 1;
    lastAutoFilledNameRef.current = undefined;
    const clamped = clampToCity(rawCoords);
    setWasClampedToCity(clamped.wasClamped);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([clamped.coords.lat, clamped.coords.lng], 16, { duration: 1.2 });
      updateMarker(mapInstanceRef.current, clamped.coords.lat, clamped.coords.lng, name);
    }
    return clamped.coords;
  };

  const dropPinAtClientPoint = (clientX: number, clientY: number) => {
    const map = mapInstanceRef.current;
    const container = mapContainerRef.current;
    if (!map || !container || disabled) {
      return;
    }
    const rect = container.getBoundingClientRect();
    const latLng = map.containerPointToLatLng([clientX - rect.left, clientY - rect.top]);
    const clamped = clampToCity({ lat: latLng.lat, lng: latLng.lng });
    updateMarker(map, clamped.coords.lat, clamped.coords.lng, activeVenueRef.current || 'Finding address...');
    void commitPinPosition(clamped.coords, map);
  };

  const dropPinAtCenter = () => {
    const map = mapInstanceRef.current;
    if (!map || disabled) {
      return;
    }
    const center = map.getCenter();
    const clamped = clampToCity({ lat: center.lat, lng: center.lng });
    updateMarker(map, clamped.coords.lat, clamped.coords.lng, activeVenueRef.current || 'Finding address...');
    void commitPinPosition(clamped.coords, map);
  };

  const clearPin = () => {
    geocodeRequestIdRef.current += 1;
    setWasClampedToCity(false);
    if (lastAutoFilledNameRef.current && activeVenueRef.current.trim() === lastAutoFilledNameRef.current) {
      onChange?.('');
    }
    lastAutoFilledNameRef.current = undefined;
    onSelectVenue?.(undefined, undefined);
  };

  const markManualNameEdit = (nextValue?: string) => {
    if (nextValue === undefined || nextValue.trim() !== lastAutoFilledNameRef.current) {
      lastAutoFilledNameRef.current = undefined;
    }
  };

  return {
    mapContainerRef,
    searchCenter,
    isReverseGeocoding,
    wasClampedToCity,
    showScrollZoomHint,
    focusSelectedPlace,
    dropPinAtClientPoint,
    dropPinAtCenter,
    clearPin,
    markManualNameEdit,
  };
}
