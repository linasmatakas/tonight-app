import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Search,
  Sparkles,
  Check,
  ChevronDown,
  Loader2,
  Star,
} from 'lucide-react';
import { ActivityCategory, VenueSuggestion, PlaceSearchResult } from '../../../types';
import { searchVenues, getVenuesForCity, CITY_COORDINATES, findMatchingVenue } from '../../../data/venues';
import { useFilters } from '../../../context/FilterContext';
import { Label, InputField, SelectableItem, AutocompleteSearch } from '../../ui';

interface VenuePickerWithMapProps {
  venue: string;
  address?: string;
  lat?: number;
  lng?: number;
  city: string;
  category: ActivityCategory;
  onSelectVenue: (venue: string, address?: string, coords?: { lat: number; lng: number }) => void;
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
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(
    lat && lng ? { lat, lng } : null
  );

  // Live Free Search State (Google Places API & OSM)
  const [liveResults, setLiveResults] = useState<PlaceSearchResult[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveSource, setLiveSource] = useState<'google' | 'photon' | null>(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [showScrollZoomHint, setShowScrollZoomHint] = useState(false);
  const hintTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  // Curated fallback search
  const curatedResults = searchVenues(query, city, category);
  const curatedSuggestions = getVenuesForCity(city, category).slice(0, 4);

  // City center fallback - prefer selectedCity's coordinates if matching
  const cityMeta =
    selectedCity.city.toLowerCase() === city.toLowerCase() && selectedCity.lat && selectedCity.lng
      ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
      : (CITY_COORDINATES[city] || { lat: 40.7128, lng: -74.006, zoom: 12 });

  // Sync with prop when venue changes outside
  useEffect(() => {
    setQuery((prev) => (prev !== (venue || '') ? (venue || '') : prev));
    if (lat && lng) {
      setSelectedCoords({ lat, lng });
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([lat, lng], 15);
        updateMarker(mapInstanceRef.current, lat, lng, venue || city);
      }
    } else if (venue && !selectedCoords) {
      const matched = findMatchingVenue(venue, city);
      if (matched) {
        setSelectedCoords({ lat: matched.lat, lng: matched.lng });
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([matched.lat, matched.lng], 15);
          updateMarker(mapInstanceRef.current, matched.lat, matched.lng, matched.name);
        }
      }
    }
  }, [venue, city, lat, lng]);

  // Live Debounced Free Search (Google Maps Places API New + OSM fallback)
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setLiveResults([]);
      setIsSearchingLive(false);
      setLiveSource(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingLive(true);
      try {
        const centerLat = selectedCoords?.lat || cityMeta.lat;
        const centerLng = selectedCoords?.lng || cityMeta.lng;

        const res = await fetch(
          `/api/places/search?query=${encodeURIComponent(query)}&city=${encodeURIComponent(
            city
          )}&lat=${centerLat}&lng=${centerLng}`
        );

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.results)) {
            setLiveResults(data.results);
            setLiveSource(data.source || 'google');
          } else {
            setLiveResults([]);
          }
        }
      } catch (err) {
        console.warn('Live place search failed:', err);
      } finally {
        setIsSearchingLive(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query, city, selectedCoords, cityMeta.lat, cityMeta.lng]);

  // Setup / update Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialLat = selectedCoords?.lat || lat || cityMeta.lat;
    const initialLng = selectedCoords?.lng || lng || cityMeta.lng;
    const initialZoom = selectedCoords ? 15 : cityMeta.zoom;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: initialZoom,
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: false, // Prevents intercepting dialog scroll
      });

      // Standard 100% free OpenStreetMap tiles (no API keys, no watermarks)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);

      // Minimal zoom control
      L.control.zoom({ position: 'topright' }).addTo(map);

      // Interactive map click: Drop pin & reverse-geocode to real address
      map.on('click', async (e: L.LeafletMouseEvent) => {
        const clickedCoords = { lat: e.latlng.lat, lng: e.latlng.lng };
        setSelectedCoords(clickedCoords);
        updateMarker(map, clickedCoords.lat, clickedCoords.lng, 'Finding address...');
        setIsReverseGeocoding(true);

        try {
          const revRes = await fetch(
            `/api/places/reverse-geocode?lat=${clickedCoords.lat}&lng=${clickedCoords.lng}`
          );
          if (revRes.ok) {
            const data = await revRes.json();
            const resolvedName = data.name || query || 'Custom Pinned Spot';
            const resolvedAddress = data.address || `${clickedCoords.lat.toFixed(4)}, ${clickedCoords.lng.toFixed(4)}`;
            setQuery(resolvedName);
            updateMarker(map, clickedCoords.lat, clickedCoords.lng, resolvedName);
            onSelectVenue(resolvedName, resolvedAddress, clickedCoords);
            setIsReverseGeocoding(false);
            return;
          }
        } catch (err) {
          console.warn('Reverse geocoding error:', err);
        }

        setIsReverseGeocoding(false);
        const fallbackAddress = `Near ${clickedCoords.lat.toFixed(4)}, ${clickedCoords.lng.toFixed(4)}`;
        updateMarker(map, clickedCoords.lat, clickedCoords.lng, query || 'Pinned Spot');
        onSelectVenue(query || `${city} Spot`, fallbackAddress, clickedCoords);
      });

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([initialLat, initialLng], initialZoom);
    }

    const currentMap = mapInstanceRef.current;
    if (selectedCoords || (lat && lng)) {
      const pinLat = selectedCoords?.lat || lat!;
      const pinLng = selectedCoords?.lng || lng!;
      updateMarker(currentMap, pinLat, pinLng, venue || 'Selected Venue');
    }

    // Leaflet needs invalidateSize after modal layout mount
    const timer = setTimeout(() => {
      currentMap?.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, [city, selectedCoords, lat, lng]);

  // Cleanup map instance on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      if (hintTimeoutRef.current) {
        clearTimeout(hintTimeoutRef.current);
      }
    };
  }, []);

  // Handle wheel scrolling: Zoom ONLY when Shift / Ctrl / Cmd is pressed; otherwise scroll parent dialog freely
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let wheelAccumulator = 0;
    let lastZoomTimestamp = 0;

    const handleWheel = (e: WheelEvent) => {
      const isModifierPressed = e.shiftKey || e.ctrlKey || e.metaKey;

      if (isModifierPressed) {
        e.preventDefault();
        e.stopPropagation();

        wheelAccumulator += e.deltaY;
        const now = Date.now();

        if (Math.abs(wheelAccumulator) >= 30 && now - lastZoomTimestamp > 120) {
          if (mapInstanceRef.current) {
            if (wheelAccumulator < 0) {
              mapInstanceRef.current.zoomIn();
            } else {
              mapInstanceRef.current.zoomOut();
            }
          }
          wheelAccumulator = 0;
          lastZoomTimestamp = now;
        }
      } else {
        setShowScrollZoomHint(true);
        if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
        hintTimeoutRef.current = setTimeout(() => {
          setShowScrollZoomHint(false);
        }, 1200);
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const updateMarker = (map: L.Map, markerLat: number, markerLng: number, titleText: string) => {
    if (markerRef.current) {
      markerRef.current.remove();
    }

    const customIcon = L.divIcon({
      className: 'custom-venue-pin',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="w-8 h-8 rounded-full bg-violet-600 border-2 border-amber-400 flex items-center justify-center text-white shadow-lg shadow-violet-900/80 animate-bounce">
            <span style="font-size: 14px;">📍</span>
          </div>
          <div class="absolute -bottom-1 w-2.5 h-1 bg-black/60 rounded-full blur-[1px]"></div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 30],
      popupAnchor: [0, -28],
    });

    const newMarker = L.marker([markerLat, markerLng], { icon: customIcon }).addTo(map);
    newMarker.bindPopup(`
      <div style="padding: 6px 10px; font-size: 12px; font-family: sans-serif; min-width: 140px;">
        <strong style="color: #f4f4f5; display: block;">${titleText}</strong>
        <span style="color: #a1a1aa; font-size: 11px;">${city}</span>
      </div>
    `);
    markerRef.current = newMarker;
  };

  const handleSelectCurated = (item: VenueSuggestion) => {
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

  const handleSelectLivePlace = (place: PlaceSearchResult) => {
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

  const handleCustomUse = () => {
    setIsOpenDropdown(false);
    onSelectVenue(query, address, selectedCoords || undefined);
  };

  const handleInputChange = (val: string) => {
    setQuery(val);
    setIsOpenDropdown(true);
    onSelectVenue(val, address, selectedCoords || undefined);
  };

  const totalResultsCount = curatedResults.length + liveResults.length;

  type CombinedVenueOption =
    | { kind: 'live'; item: PlaceSearchResult }
    | { kind: 'curated'; item: VenueSuggestion };

  const combinedVenueOptions: CombinedVenueOption[] = [
    ...liveResults.map((item) => ({ kind: 'live' as const, item })),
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
        onInputChange={handleInputChange}
        onSelect={(option) => {
          if (option.kind === 'live') {
            handleSelectLivePlace(option.item);
          } else {
            handleSelectCurated(option.item);
          }
        }}
        isOpen={isOpenDropdown}
        onOpenChange={(open) => setIsOpenDropdown(open)}
        getKey={(opt) => (opt.kind === 'live' ? `live-${opt.item.id}` : `curated-${opt.item.id}`)}
        getDisplayValue={(opt) => opt.item.name}
        isLoading={isSearchingLive}
        headerLabel={
          liveResults.length > 0
            ? liveSource === 'google'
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
                onClick={handleCustomUse}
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
            onClick={() => setIsOpenDropdown(!isOpenDropdown)}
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
      <div className="space-y-1">
        <div className="text-[10px] text-zinc-400 flex items-center justify-between">
          <span className="flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-400" />
            <span>Popular spots in {city}:</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {curatedSuggestions.map((item) => (
            <SelectableItem
              key={item.id}
              variant="chip"
              isSelected={query === item.name}
              onClick={() => handleSelectCurated(item)}
              icon={<MapPin className="h-3 w-3 text-rose-400" />}
              label={
                <span className="flex items-center gap-1">
                  <span>{item.name}</span>
                  <span className="text-zinc-500 text-[10px]">({item.neighborhood})</span>
                </span>
              }
              accentColor="bg-violet-600/30 text-violet-200 border border-violet-500 font-medium"
              className="text-[11px]"
            />
          ))}
        </div>
      </div>

      {/* Embedded Interactive Nocturnal Map */}
      <div className="relative rounded-xl border border-zinc-800 overflow-hidden bg-zinc-950">
        <div ref={mapContainerRef} className="w-full h-44 sm:h-48 z-0" />

        {/* Map Header / Location Indicator Badge */}
        <div className="absolute top-2 left-2 z-10 bg-zinc-900/90 backdrop-blur-md px-2.5 py-1 rounded-lg border border-zinc-700/80 text-[11px] text-zinc-200 flex items-center gap-1.5 shadow-md max-w-[80%] truncate">
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              isReverseGeocoding ? 'bg-amber-400 animate-spin' : 'bg-emerald-400 animate-pulse'
            }`}
          />
          <span className="truncate">
            {isReverseGeocoding
              ? 'Finding street address...'
              : query
              ? `${query} (${city})`
              : `Click map to pin a spot in ${city}`}
          </span>
        </div>

        {/* Zoom hint overlay when scrolling without Shift */}
        <div
          className={`absolute inset-0 z-20 pointer-events-none flex items-center justify-center bg-black/50 backdrop-blur-[1px] transition-opacity duration-200 ${
            showScrollZoomHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="bg-zinc-900/95 border border-zinc-700 text-zinc-100 px-3.5 py-1.5 rounded-xl text-xs font-medium shadow-2xl flex items-center gap-2">
            <span>Use <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-600 text-[11px] font-mono text-amber-300">⇧ Shift</kbd> + scroll to zoom</span>
          </div>
        </div>

        {/* Tip helper overlay */}
        <div className="absolute bottom-2 left-2 z-10 bg-black/75 px-2.5 py-1 rounded text-[10px] text-zinc-300 pointer-events-none flex items-center gap-2">
          <span>Click to drop pin</span>
          <span className="text-zinc-600">•</span>
          <span className="text-zinc-400">Hold <kbd className="px-1 py-0.2 rounded bg-zinc-800 border border-zinc-700 text-[9px] font-mono text-amber-300">⇧ Shift</kbd> + scroll to zoom</span>
        </div>
      </div>
    </div>
  );
};
