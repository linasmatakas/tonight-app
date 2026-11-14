import React, { useState, useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import {
  Search,
  Check,
  ChevronDown,
  Loader2,
  Star,
} from 'lucide-react';
import {
  ActivityCategory,
  VenueSuggestion,
  PlaceSearchResult,
  PlaceSource,
  Coordinates,
  LabelVariant,
  type FormFieldBindingProps,
  type FormFieldStore,
} from '#shared/types';
import { searchVenues, getVenuesForCity, CITY_COORDINATES, findMatchingVenue } from '#shared/data/venues';
import {
  useFilters,
  useMapWheelZoom,
  useFormFieldProps,
  useFormFieldValue,
} from '#shared/hooks';
import {
  createNocturnalMap,
  createOrUpdateVenueMarker,
} from '#shared/utils/maps';
import { placesApi } from '#shared/services';
import { Autocomplete } from '#shared/ui';
import { VenueCuratedChips } from './VenueCuratedChips';
import { VenueMapCanvas } from './VenueMapCanvas';

export interface VenuePickerWithMapProps extends FormFieldBindingProps<string> {
  coordsStore: FormFieldStore<Coordinates | undefined>;
  categoryStore: FormFieldStore<ActivityCategory>;
  onSelectVenue?: (address?: string, coords?: Coordinates) => void;
}

export function VenuePickerWithMap(props: VenuePickerWithMapProps): React.ReactElement {
  const {
    coordsStore,
    categoryStore,
    onSelectVenue,
    ...fieldProps
  } = props;
  const { restProps } = useFormFieldProps(fieldProps);
  const { value: activeVenue = '', disabled, onChange } = restProps;
  const coords = useFormFieldValue(coordsStore);
  const category = useFormFieldValue(categoryStore);
  const { selectedCity } = useFilters();
  const city = selectedCity.city;

  const matchedCuratedVenue =
    !coords && activeVenue ? findMatchingVenue(activeVenue, city) : undefined;
  const resolvedCoords: Coordinates | undefined =
    coords ??
    (matchedCuratedVenue
      ? { lat: matchedCuratedVenue.lat, lng: matchedCuratedVenue.lng }
      : undefined);

  const lat = resolvedCoords?.lat;
  const lng = resolvedCoords?.lng;

  const [isOpenDropdown, setIsOpenDropdown] = useState(false);

  // Keep latest callbacks, disabled flag, and activeVenue in refs for map click listener without re-creating map
  const onSelectVenueRef = useRef(onSelectVenue);
  useEffect(() => {
    onSelectVenueRef.current = onSelectVenue;
  }, [onSelectVenue]);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const disabledRef = useRef(disabled);
  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  const activeVenueRef = useRef(activeVenue);
  useEffect(() => {
    activeVenueRef.current = activeVenue;
  }, [activeVenue]);

  // Live Free Search State (Google Places API & OSM)
  const [liveResults, setLiveResults] = useState<PlaceSearchResult[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveSource, setLiveSource] = useState<PlaceSource>();
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markerRef = useRef<L.Marker>(undefined);

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: mapContainerRef,
    mapRef: mapInstanceRef,
  });

  // Curated fallback search
  const curatedResults = searchVenues(activeVenue, city, category);
  const curatedSuggestions = getVenuesForCity(city, category).slice(0, 4);

  // City center fallback - prefer selectedCity coordinates if available
  const cityMeta =
    selectedCity.lat !== undefined && selectedCity.lng !== undefined
      ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
      : (CITY_COORDINATES[city] || { lat: 40.7128, lng: -74.006, zoom: 12 });

  const updateMarker = useCallback((map: L.Map, markerLat: number, markerLng: number, titleText: string) => {
    markerRef.current = createOrUpdateVenueMarker(map, markerRef.current, {
      title: titleText,
      subtitle: city,
      lat: markerLat,
      lng: markerLng,
    });
  }, [city]);

  // Live Debounced Free Search (Google Maps Places API New + OSM fallback)
  useEffect(() => {
    const trimmedQuery = activeVenue.trim();
    if (trimmedQuery.length < 2) {
      setLiveResults([]);
      setIsSearchingLive(false);
      setLiveSource(undefined);
      return;
    }

    setIsSearchingLive(true);
    const timer = setTimeout(async () => {
      const centerLat = lat ?? cityMeta.lat;
      const centerLng = lng ?? cityMeta.lng;

      const res = await placesApi.searchPlaces(trimmedQuery, city, {
        lat: centerLat,
        lng: centerLng,
      });

      if (res.ok) {
        setLiveResults(res.data.results);
        setLiveSource(res.data.source || PlaceSource.GOOGLE);
      } else {
        setLiveResults([]);
        setLiveSource(undefined);
      }
      setIsSearchingLive(false);
    }, 280);

    return () => clearTimeout(timer);
  }, [activeVenue, city, lat, lng, cityMeta.lat, cityMeta.lng]);

  const effectiveLiveResults = activeVenue.trim().length < 2 ? [] : liveResults;
  const effectiveLiveSource = activeVenue.trim().length < 2 ? undefined : liveSource;

  // Initialize Leaflet Map & sync city viewport when city changes
  useEffect(() => {
    if (!mapContainerRef.current) {return;}

    const initialLat = lat ?? cityMeta.lat;
    const initialLng = lng ?? cityMeta.lng;
    const initialZoom = lat !== undefined && lng !== undefined ? 15 : cityMeta.zoom;

    if (!mapInstanceRef.current) {
      const map = createNocturnalMap(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: initialZoom,
        attributionControl: false,
      });

      // Interactive map click: Drop pin & reverse-geocode to real address
      map.on('click', async (e: L.LeafletMouseEvent) => {
        if (disabledRef.current) {return;}
        const clickedCoords = { lat: e.latlng.lat, lng: e.latlng.lng };
        updateMarker(map, clickedCoords.lat, clickedCoords.lng, 'Finding address...');
        setIsReverseGeocoding(true);

        const revRes = await placesApi.reverseGeocode(clickedCoords.lat, clickedCoords.lng);
        if (revRes.ok) {
          const revData = revRes.data;
          const resolvedName = activeVenueRef.current || revData.displayName || 'Custom Pinned Spot';
          const resolvedAddress = revData.address || `${clickedCoords.lat.toFixed(4)}, ${clickedCoords.lng.toFixed(4)}`;
          updateMarker(map, clickedCoords.lat, clickedCoords.lng, resolvedName);
          onChangeRef.current?.(resolvedName);
          onSelectVenueRef.current?.(resolvedAddress, clickedCoords);
          setIsReverseGeocoding(false);
          return;
        }

        setIsReverseGeocoding(false);
        const fallbackAddress = `Near ${clickedCoords.lat.toFixed(4)}, ${clickedCoords.lng.toFixed(4)}`;
        const fallbackName = activeVenueRef.current || `${city} Spot`;
        updateMarker(map, clickedCoords.lat, clickedCoords.lng, fallbackName);
        onChangeRef.current?.(fallbackName);
        onSelectVenueRef.current?.(fallbackAddress, clickedCoords);
      });

      mapInstanceRef.current = map;
    } else if (lat === undefined || lng === undefined) {
      mapInstanceRef.current.setView([cityMeta.lat, cityMeta.lng], cityMeta.zoom);
    }

    const currentMap = mapInstanceRef.current;
    // Leaflet needs invalidateSize after modal layout mount
    const timer = setTimeout(() => {
      currentMap?.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, [city, cityMeta.lat, cityMeta.lng, cityMeta.zoom, lat, lng, updateMarker]);

  // Sync map marker with resolved coordinates and activeVenue
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) {return;}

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
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = undefined;
      }
    };
  }, []);

  const actionSelectCurated = (item: VenueSuggestion) => {
    setIsOpenDropdown(false);
    const nextCoords = { lat: item.lat, lng: item.lng };
    onChange?.(item.name);
    onSelectVenue?.(item.address || item.neighborhood, nextCoords);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([item.lat, item.lng], 16, { duration: 1 });
      updateMarker(mapInstanceRef.current, item.lat, item.lng, item.name);
    }
  };

  const actionSelectLivePlace = (place: PlaceSearchResult) => {
    setIsOpenDropdown(false);
    const nextCoords = { lat: place.lat, lng: place.lng };
    onChange?.(place.name);
    onSelectVenue?.(place.address, nextCoords);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([place.lat, place.lng], 16, { duration: 1.2 });
      updateMarker(mapInstanceRef.current, place.lat, place.lng, place.name);
    }
  };

  const actionCustomUse = () => {
    setIsOpenDropdown(false);
    if (coords !== undefined) {
      onSelectVenue?.(undefined, undefined);
    }
  };

  const actionInputChange = (val: string) => {
    setIsOpenDropdown(true);
    onChange?.(val);
    if (coords !== undefined) {
      onSelectVenue?.(undefined, undefined);
    }
  };

  const actionSelectOption = (option: CombinedVenueOption) => {
    if (option.kind === 'live') {
      actionSelectLivePlace(option.item);
    } else {
      actionSelectCurated(option.item);
    }
  };

  const actionOpenChange = (open: boolean) => {
    setIsOpenDropdown(open);
  };

  const actionToggleDropdown = () => {
    if (disabled) {return;}
    setIsOpenDropdown((prev) => !prev);
  };

  type CombinedVenueOption =
    | { kind: 'live'; item: PlaceSearchResult }
    | { kind: 'curated'; item: VenueSuggestion };

  const combinedVenueOptions: CombinedVenueOption[] = [
    ...effectiveLiveResults.map((item) => ({ kind: 'live' as const, item })),
    ...curatedResults.map((item) => ({ kind: 'curated' as const, item })),
  ];

  return (
    <div className="space-y-2.5">
      {/* Free Search Autocomplete Input */}
      <Autocomplete<CombinedVenueOption>
        {...fieldProps}
        label="Place / Venue & Live Map"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        options={combinedVenueOptions}
        value={activeVenue}
        onInputChange={actionInputChange}
        onSelect={actionSelectOption}
        isOpen={isOpenDropdown}
        onOpenChange={actionOpenChange}
        getKey={(opt) => (opt.kind === 'live' ? `live-${opt.item.id}` : `curated-${opt.item.id}`)}
        getDisplayValue={(opt) => opt.item.name}
        isLoading={isSearchingLive}
        headerLabel={
          effectiveLiveResults.length > 0
            ? effectiveLiveSource === 'google'
              ? 'Google Maps Verified Places'
              : 'Search Results'
            : `Curated Spots in ${city}`
        }
        emptyStateMessage={
          activeVenue.trim().length > 0 ? (
            <div className="flex flex-col items-center gap-2 py-1 text-center">
              <span className="text-zinc-400 text-xs truncate">No match for "{activeVenue}"</span>
              <button
                type="button"
                onClick={actionCustomUse}
                className="text-xs px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer transition shrink-0 flex items-center gap-1.5"
              >
                <Check className="h-3 w-3" />
                <span>Use "{activeVenue}"</span>
              </button>
            </div>
          ) : (
            'Search any venue, restaurant, or landmark...'
          )
        }
        placeholder={`Search any venue, restaurant, bar, address, or landmark in ${city}...`}
        leftElement={
          isSearchingLive ? (
            <Loader2 className="h-3.5 w-3.5 text-amber-400 animate-spin shrink-0" />
          ) : (
            <Search className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          )
        }
        rightElement={
          <button
            type="button"
            onClick={actionToggleDropdown}
            className="text-zinc-400 hover:text-zinc-200 p-1 cursor-pointer shrink-0"
            aria-label="Toggle venue dropdown"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpenDropdown ? 'rotate-180' : ''}`} />
          </button>
        }
        renderOption={(opt) => {
          if (opt.kind === 'live') {
            const item = opt.item;
            return (
              <div className="flex w-full items-start justify-between gap-2 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-zinc-100 flex items-center gap-1.5 flex-wrap">
                    <span className="text-violet-200">{item.name}</span>
                    {item.category && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 text-amber-300 border border-zinc-700/60">
                        {item.category}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400 mt-0.5 truncate">{item.address}</p>
                </div>
                {item.rating && (
                  <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded flex items-center gap-0.5 shrink-0">
                    <Star className="h-2.5 w-2.5 fill-amber-400" />
                    {item.rating}
                  </span>
                )}
              </div>
            );
          }

          const item = opt.item;
          return (
            <div className="flex w-full items-start justify-between gap-2 text-xs">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-zinc-100 flex items-center gap-1.5 flex-wrap">
                  <span>{item.name}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 text-amber-300">
                    {item.neighborhood}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1">{item.popularFor}</p>
                <p className="text-[10px] text-zinc-500 font-mono mt-0.5 truncate">{item.address}</p>
              </div>
              {item.rating && (
                <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded shrink-0">
                  ★ {item.rating}
                </span>
              )}
            </div>
          );
        }}
      />

      {/* Quick Curated Venue Suggestion Chips */}
      <VenueCuratedChips
        city={city}
        curatedSuggestions={curatedSuggestions}
        selectedName={activeVenue}
        onSelectCurated={actionSelectCurated}
        disabled={disabled}
      />

      {/* Embedded Interactive Nocturnal Map */}
      <VenueMapCanvas
        containerRef={mapContainerRef}
        city={city}
        query={activeVenue}
        isReverseGeocoding={isReverseGeocoding}
        showScrollZoomHint={showScrollZoomHint}
      />
    </div>
  );
};
