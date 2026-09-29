import React, { useState, useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Search,
  Check,
  ChevronDown,
  Loader2,
  Star,
} from 'lucide-react';
import { ActivityCategory, VenueSuggestion, PlaceSearchResult, PlaceSource, Coordinates } from '../../../types';
import { searchVenues, getVenuesForCity, CITY_COORDINATES, findMatchingVenue } from '../../../data/venues';
import { useFilters, useMapWheelZoom } from '../../../hooks';
import {
  createNocturnalMap,
  createOrUpdateVenueMarker,
} from '../../../utils/maps';
import { placesApi } from '../../../services';
import { Label, AutocompleteSearch } from '../../ui';
import { VenueCuratedChips } from './VenueCuratedChips';
import { VenueMapCanvas } from './VenueMapCanvas';

interface VenuePickerWithMapProps {
  venue: string;
  address?: string;
  lat?: number;
  lng?: number;
  city: string;
  category: ActivityCategory;
  onSelectVenue: (venue: string, address?: string, coords?: Coordinates) => void;
}

export const VenuePickerWithMap: React.FC<VenuePickerWithMapProps> = ({
  venue,
  address,
  lat,
  lng,
  city,
  category,
  onSelectVenue,
}) => {
  const { selectedCity } = useFilters();
  const [query, setQuery] = useState(venue || '');
  const [isOpenDropdown, setIsOpenDropdown] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<Coordinates | undefined>(
    lat && lng ? { lat, lng } : undefined
  );

  // Keep latest onSelectVenue and query in refs for map click listener without re-creating map
  const onSelectVenueRef = useRef(onSelectVenue);
  useEffect(() => {
    onSelectVenueRef.current = onSelectVenue;
  }, [onSelectVenue]);

  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  // Live Free Search State (Google Places API & OSM)
  const [liveResults, setLiveResults] = useState<PlaceSearchResult[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveSource, setLiveSource] = useState<PlaceSource>();
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map>();
  const markerRef = useRef<L.Marker>();

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: mapContainerRef,
    mapRef: mapInstanceRef,
  });

  // Curated fallback search
  const curatedResults = searchVenues(query, city, category);
  const curatedSuggestions = getVenuesForCity(city, category).slice(0, 4);

  // City center fallback - prefer selectedCity's coordinates if matching
  const cityMeta =
    selectedCity.city.toLowerCase() === city.toLowerCase() && selectedCity.lat && selectedCity.lng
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

  // Sync with prop when venue changes outside
  useEffect(() => {
    setQuery((prev) => (prev !== (venue || '') ? (venue || '') : prev));
    if (lat && lng) {
      setSelectedCoords((prev) => {
        if (prev?.lat === lat && prev?.lng === lng) {return prev;}
        return { lat, lng };
      });
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([lat, lng], 15);
        updateMarker(mapInstanceRef.current, lat, lng, venue || city);
      }
    } else if (venue) {
      setSelectedCoords((prev) => {
        if (prev) {return prev;}
        const matched = findMatchingVenue(venue, city);
        if (matched) {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([matched.lat, matched.lng], 15);
            updateMarker(mapInstanceRef.current, matched.lat, matched.lng, matched.name);
          }
          return { lat: matched.lat, lng: matched.lng };
        }
        return undefined;
      });
    }
  }, [venue, city, lat, lng, updateMarker]);

  const selectedCoordsLat = selectedCoords?.lat;
  const selectedCoordsLng = selectedCoords?.lng;

  // Live Debounced Free Search (Google Maps Places API New + OSM fallback)
  useEffect(() => {
    const trimmedQuery = query.trim();
    if (trimmedQuery.length < 2) {
      setLiveResults([]);
      setIsSearchingLive(false);
      setLiveSource(undefined);
      return;
    }

    setIsSearchingLive(true);
    const timer = setTimeout(async () => {
      const centerLat = selectedCoordsLat || cityMeta.lat;
      const centerLng = selectedCoordsLng || cityMeta.lng;

      const res = await placesApi.searchPlaces(trimmedQuery, city, {
        lat: centerLat,
        lng: centerLng,
      });

      if (res.ok) {
        setLiveResults(res.data.results);
        setLiveSource(res.data.source || 'google');
      } else {
        setLiveResults([]);
        setLiveSource(undefined);
      }
      setIsSearchingLive(false);
    }, 280);

    return () => clearTimeout(timer);
  }, [query, city, selectedCoordsLat, selectedCoordsLng, cityMeta.lat, cityMeta.lng]);

  const effectiveLiveResults = query.trim().length < 2 ? [] : liveResults;
  const effectiveLiveSource = query.trim().length < 2 ? undefined : liveSource;

  // Setup / update Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) {return;}

    const initialLat = selectedCoordsLat || lat || cityMeta.lat;
    const initialLng = selectedCoordsLng || lng || cityMeta.lng;
    const initialZoom = selectedCoordsLat !== undefined && selectedCoordsLng !== undefined ? 15 : cityMeta.zoom;

    if (!mapInstanceRef.current) {
      const map = createNocturnalMap(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: initialZoom,
        attributionControl: false,
      });

      // Interactive map click: Drop pin & reverse-geocode to real address
      map.on('click', async (e: L.LeafletMouseEvent) => {
        const clickedCoords = { lat: e.latlng.lat, lng: e.latlng.lng };
        setSelectedCoords(clickedCoords);
        updateMarker(map, clickedCoords.lat, clickedCoords.lng, 'Finding address...');
        setIsReverseGeocoding(true);

        const revRes = await placesApi.reverseGeocode(clickedCoords.lat, clickedCoords.lng);
        if (revRes.ok) {
          const revData = revRes.data;
          const resolvedName = queryRef.current || revData.displayName || 'Custom Pinned Spot';
          const resolvedAddress = revData.address || `${clickedCoords.lat.toFixed(4)}, ${clickedCoords.lng.toFixed(4)}`;
          setQuery(resolvedName);
          updateMarker(map, clickedCoords.lat, clickedCoords.lng, resolvedName);
          onSelectVenueRef.current(resolvedName, resolvedAddress, clickedCoords);
          setIsReverseGeocoding(false);
          return;
        }

        setIsReverseGeocoding(false);
        const fallbackAddress = `Near ${clickedCoords.lat.toFixed(4)}, ${clickedCoords.lng.toFixed(4)}`;
        updateMarker(map, clickedCoords.lat, clickedCoords.lng, queryRef.current || 'Pinned Spot');
        onSelectVenueRef.current(queryRef.current || `${city} Spot`, fallbackAddress, clickedCoords);
      });

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([initialLat, initialLng], initialZoom);
    }

    const currentMap = mapInstanceRef.current;
    if ((selectedCoordsLat !== undefined && selectedCoordsLng !== undefined) || (lat && lng)) {
      const pinLat = selectedCoordsLat || lat!;
      const pinLng = selectedCoordsLng || lng!;
      updateMarker(currentMap, pinLat, pinLng, venue || 'Selected Venue');
    }

    // Leaflet needs invalidateSize after modal layout mount
    const timer = setTimeout(() => {
      currentMap?.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, [city, selectedCoordsLat, selectedCoordsLng, lat, lng, venue, cityMeta.lat, cityMeta.lng, cityMeta.zoom, updateMarker]);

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
    setQuery(item.name);
    setIsOpenDropdown(false);
    const coords = { lat: item.lat, lng: item.lng };
    setSelectedCoords(coords);
    onSelectVenue(item.name, item.address, coords);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([item.lat, item.lng], 16, { duration: 1 });
      updateMarker(mapInstanceRef.current, item.lat, item.lng, item.name);
    }
  };

  const actionSelectLivePlace = (place: PlaceSearchResult) => {
    setQuery(place.name);
    setIsOpenDropdown(false);
    const coords = { lat: place.lat, lng: place.lng };
    setSelectedCoords(coords);
    onSelectVenue(place.name, place.address, coords);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([place.lat, place.lng], 16, { duration: 1.2 });
      updateMarker(mapInstanceRef.current, place.lat, place.lng, place.name);
    }
  };

  const actionCustomUse = () => {
    setIsOpenDropdown(false);
    onSelectVenue(query, address, selectedCoords);
  };

  const actionInputChange = (val: string) => {
    setQuery(val);
    setIsOpenDropdown(true);
    onSelectVenue(val, address, selectedCoords);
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
      {/* Label and optional indicator */}
      <div className="flex items-center justify-between">
        <Label htmlFor="activity-venue-input" variant="uppercase-muted">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-rose-400" />
            <span>Place / Venue & Live Map</span>
          </span>
        </Label>
        <span className="text-[10px] text-zinc-500 font-normal">Optional</span>
      </div>

      {/* Free Search Autocomplete Input */}
      <AutocompleteSearch<CombinedVenueOption>
        id="activity-venue-input"
        options={combinedVenueOptions}
        value={query}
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
          query.trim().length > 0 ? (
            <div className="flex flex-col items-center gap-2 py-1 text-center">
              <span className="text-zinc-400 text-xs truncate">No match for "{query}"</span>
              <button
                type="button"
                onClick={actionCustomUse}
                className="text-xs px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer transition shrink-0 flex items-center gap-1.5"
              >
                <Check className="h-3 w-3" />
                <span>Use "{query}"</span>
              </button>
            </div>
          ) : (
            'Search any venue, restaurant, or landmark...'
          )
        }
        placeholder={`Search any venue, restaurant, bar, address, or landmark in ${city}...`}
        leftIcon={
          isSearchingLive ? (
            <Loader2 className="h-3.5 w-3.5 text-amber-400 animate-spin shrink-0" />
          ) : (
            <Search className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          )
        }
        actionButton={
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
        selectedName={query}
        onSelectCurated={actionSelectCurated}
      />

      {/* Embedded Interactive Nocturnal Map */}
      <VenueMapCanvas
        containerRef={mapContainerRef}
        city={city}
        query={query}
        isReverseGeocoding={isReverseGeocoding}
        showScrollZoomHint={showScrollZoomHint}
      />
    </div>
  );
};
