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
  ButtonVariant,
  ButtonSize,
  LayoutAlign,
  IconSize,
  IconTone,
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
import { placesApi } from '../services/placesApi';
import { Autocomplete, Button, IconButton, Stack, Row, Badge, Icon } from '#shared/ui';
import { BadgeVariant, BadgeSize } from '#shared/types';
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
    <Stack sm>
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
            <div className="py-1 text-center">
              <Stack center sm>
                <span className="text-body-muted truncate">No match for "{activeVenue}"</span>
                <Button
                  type="button"
                  variant={ButtonVariant.PRIMARY}
                  size={ButtonSize.XS}
                  leftIcon={<Icon icon={Check} size={IconSize.XS} />}
                  onClick={actionCustomUse}
                >
                  Use "{activeVenue}"
                </Button>
              </Stack>
            </div>
          ) : (
            'Search any venue, restaurant, or landmark...'
          )
        }
        placeholder={`Search any venue, restaurant, bar, address, or landmark in ${city}...`}
        leftElement={
          isSearchingLive ? (
            <Icon icon={Loader2} size={IconSize.MD} tone={IconTone.WARNING} spin />
          ) : (
            <Icon icon={Search} size={IconSize.MD} tone={IconTone.MUTED} />
          )
        }
        rightElement={
          <IconButton
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            onClick={actionToggleDropdown}
            aria-label="Toggle venue dropdown"
            icon={<Icon icon={ChevronDown} size={IconSize.SM} className={`transition-transform ${isOpenDropdown ? 'rotate-180' : ''}`} />}
          />
        }
        renderOption={(opt) => {
          if (opt.kind === 'live') {
            const item = opt.item;
            return (
              <Row align={LayoutAlign.START} between sm fullWidth>
                <Stack none className="min-w-0 flex-1">
                  <Row wrap xs>
                    <span className="text-body-strong text-accent-content">{item.name}</span>
                    {item.category && (
                      <Badge variant={BadgeVariant.WARNING} size={BadgeSize.XS}>
                        {item.category}
                      </Badge>
                    )}
                  </Row>
                  <p className="text-caption truncate">{item.address}</p>
                </Stack>
                {item.rating && (
                  <Badge
                    variant={BadgeVariant.WARNING}
                    size={BadgeSize.XS}
                    leftIcon={<Icon icon={Star} size={IconSize.TWO_XS} className="fill-warning-content" />}
                  >
                    {item.rating}
                  </Badge>
                )}
              </Row>
            );
          }

          const item = opt.item;
          return (
            <Row align={LayoutAlign.START} between sm fullWidth>
              <Stack none className="min-w-0 flex-1">
                <Row wrap xs>
                  <span className="text-body-strong">{item.name}</span>
                  <Badge variant={BadgeVariant.WARNING} size={BadgeSize.XS}>
                    {item.neighborhood}
                  </Badge>
                </Row>
                <p className="text-caption line-clamp-1">{item.popularFor}</p>
                <p className="text-caption font-mono truncate">{item.address}</p>
              </Stack>
              {item.rating && (
                <Badge variant={BadgeVariant.WARNING} size={BadgeSize.XS}>
                  ★ {item.rating}
                </Badge>
              )}
            </Row>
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
    </Stack>
  );
}
