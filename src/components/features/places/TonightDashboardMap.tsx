import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useFilters } from '../../../context/FilterContext';
import { useActivities } from '../../../context/ActivitiesContext';
import { useModal } from '../../../context/ModalContext';
import { Activity, isHomeActivity, getHomeSpaceDisplay, ModalType } from '../../../types';
import { CATEGORIES } from '../../../data/categories';
import { CITY_COORDINATES, findMatchingVenue } from '../../../data/venues';
import { Badge, Button, SelectableItem, IconButton } from '../../ui';
import { MapPin, ExternalLink, Check, Compass, Home as HomeIcon, X, Users } from 'lucide-react';

interface TonightDashboardMapProps {
  activities: Activity[];
  onSwitchToCards?: () => void;
}

export const TonightDashboardMap: React.FC<TonightDashboardMapProps> = ({ activities }) => {
  const { scope, selectedCity } = useFilters();
  const { togglePlusOne, mySlotsUsed, maxSlots } = useActivities();
  const { openModal } = useModal();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [showHomeTray, setShowHomeTray] = useState<boolean>(scope === 'home');
  const [showScrollZoomHint, setShowScrollZoomHint] = useState(false);
  const hintTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (scope === 'home') {
      setShowHomeTray(true);
    }
  }, [scope]);

  // City center - dynamic from selected city coordinates or curated fallback
  const cityCenter = (selectedCity.lat && selectedCity.lng)
    ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
    : (CITY_COORDINATES[selectedCity.city] || { lat: 40.7128, lng: -74.006, zoom: 12 });

  // Physical Map Pins: Exclude ANY at-home plan (Home has no actual location on the map)
  const mappableActivities = activities.filter((act) => {
    if (isHomeActivity(act)) return false;

    const isCity =
      scope === 'worldwide' ||
      act.city.toLowerCase() === selectedCity.city.toLowerCase() ||
      selectedCity.city.toLowerCase() === 'all';
    if (!isCity) return false;
    if (activeCategoryFilter !== 'all') {
      return act.category === activeCategoryFilter;
    }
    return true;
  });

  // At-Home plans (Staying in, no travel or coordinates required)
  const atHomeActivities = activities.filter((act) => {
    if (!isHomeActivity(act)) return false;
    if (activeCategoryFilter !== 'all') {
      return act.category === activeCategoryFilter;
    }
    return true;
  });

  // Assign deterministic coordinates to activities if not explicitly provided
  const getCoordinatesForActivity = (act: Activity, index: number): [number, number] => {
    if (act.lat && act.lng) {
      return [act.lat, act.lng];
    }

    // Try finding matching curated venue
    if (act.venueOrPlace) {
      const matched = findMatchingVenue(act.venueOrPlace, act.city);
      if (matched) {
        return [matched.lat, matched.lng];
      }
    }

    // Spread slightly around city center using index angle
    const angle = (index * 137.5 * Math.PI) / 180;
    const radius = 0.012 + (index % 4) * 0.008; // ~1-3 km
    const latOffset = Math.sin(angle) * radius;
    const lngOffset = Math.cos(angle) * radius * 1.3;
    return [cityCenter.lat + latOffset, cityCenter.lng + lngOffset];
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [cityCenter.lat, cityCenter.lng],
        zoom: cityCenter.zoom,
        zoomControl: false,
        scrollWheelZoom: false, // Prevents intercepting page scroll
      });

      // Standard 100% free OpenStreetMap tiles (no API keys, no watermarks)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);

      L.control.zoom({ position: 'topright' }).addTo(map);

      const markersGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = markersGroup;
      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([cityCenter.lat, cityCenter.lng], cityCenter.zoom);
    }

    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 200);

    return () => clearTimeout(timer);
  }, [selectedCity]);

  // Handle wheel scrolling: Zoom ONLY when Shift / Ctrl / Cmd is pressed; otherwise scroll page freely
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
      if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
    };
  }, []);

  // Render markers ONLY for mappable physical activities (NEVER for Home)
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    const markersGroup = markersLayerRef.current;
    markersGroup.clearLayers();

    mappableActivities.forEach((act, idx) => {
      const [mLat, mLng] = getCoordinatesForActivity(act, idx);
      const catMeta = CATEGORIES[act.category];
      const isDoing = act.hasPlusOned;

      const borderClass = isDoing ? 'border-emerald-300' : 'border-violet-500/50';
      const pinColor = isDoing ? 'bg-emerald-500' : 'bg-violet-600';

      const markerHtml = `
        <div class="cursor-pointer group relative flex flex-col items-center">
          <div class="px-2 py-0.5 rounded-full ${
            isDoing
              ? 'bg-emerald-500 text-slate-950 font-extrabold border ' + borderClass
              : 'bg-zinc-900/95 text-zinc-100 border ' + borderClass
          } shadow-xl text-[11px] font-semibold flex items-center gap-1 transition-transform group-hover:scale-110">
            <span>${catMeta?.emoji || '✨'}</span>
            <span>+${act.plusOnesCount}</span>
          </div>
          <div class="w-3.5 h-3.5 -mt-1 rotate-45 ${pinColor} border-r border-b border-black/40"></div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'tonight-map-pin',
        html: markerHtml,
        iconSize: [60, 36],
        iconAnchor: [30, 36],
      });

      const marker = L.marker([mLat, mLng], { icon }).addTo(markersGroup);

      marker.on('click', () => {
        setSelectedActivity(act);
        mapInstanceRef.current?.panTo([mLat, mLng]);
      });
    });

    if (mappableActivities.length > 0 && !selectedActivity && mapInstanceRef.current) {
      const coordsList = mappableActivities.map((act, idx) => getCoordinatesForActivity(act, idx));
      const bounds = L.latLngBounds(coordsList.map(([lat, lng]) => [lat, lng]));
      if (bounds.isValid()) {
        mapInstanceRef.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
    }
  }, [mappableActivities, selectedActivity]);

  return (
    <div className="relative rounded-3xl border border-zinc-800 bg-zinc-950/90 overflow-hidden shadow-2xl">
      {/* Category Filter Pills on Map Top */}
      <div className="p-3 sm:p-4 bg-zinc-900/90 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 z-10 relative">
        <div className="flex flex-wrap items-center gap-2">
          <Compass className="h-4 w-4 text-violet-400" />
          <h3 className="text-xs sm:text-sm font-bold text-zinc-100">
            Tonight Map • <span className="text-violet-300">{selectedCity.displayName}</span>
          </h3>
          <Badge variant="default" size="xs">
            {mappableActivities.length} venue pins
          </Badge>

          {/* At Home pill indicator (never on map) */}
          {atHomeActivities.length > 0 && (
            <Badge
              variant={showHomeTray ? 'amber' : 'default'}
              size="xs"
              leftIcon={<HomeIcon className="h-3 w-3 text-amber-400" />}
              onClick={() => setShowHomeTray((prev) => !prev)}
              className="cursor-pointer hover:border-amber-400/50"
              title="At Home activities don't have physical coordinates on the map"
            >
              {atHomeActivities.length} at home (no map pin)
            </Badge>
          )}
        </div>

        {/* Quick Category Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
          <SelectableItem
            variant="chip"
            isSelected={activeCategoryFilter === 'all'}
            onClick={() => setActiveCategoryFilter('all')}
            label="All Categories"
            className="!rounded-xl text-[11px] whitespace-nowrap"
          />
          {Object.values(CATEGORIES).map((c) => (
            <SelectableItem
              key={c.id}
              variant="chip"
              isSelected={activeCategoryFilter === c.id}
              onClick={() => setActiveCategoryFilter(c.id)}
              icon={<span>{c.emoji}</span>}
              label={c.name.split(' ')[0]}
              accentColor={`${c.accentColor} font-semibold ring-1 ring-white/20`}
              className="!rounded-xl text-[11px] whitespace-nowrap"
            />
          ))}
        </div>
      </div>

      {/* Main Leaflet Map Stage */}
      <div className="relative w-full h-[420px] sm:h-[480px]">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Selected Activity Floating Overlay Sheet / Card */}
        {selectedActivity && (
          <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-sm z-20 bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 rounded-2xl p-4 shadow-2xl text-zinc-100 animate-in fade-in slide-in-from-bottom-3 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded-md bg-zinc-800 text-amber-300 font-medium">
                    {CATEGORIES[selectedActivity.category]?.emoji} {CATEGORIES[selectedActivity.category]?.name}
                  </span>
                  <span className="text-[11px] text-zinc-400">{selectedActivity.timeSlot}</span>
                </div>
                <h4 className="text-sm font-bold text-white line-clamp-2">{selectedActivity.title}</h4>
                {selectedActivity.venueOrPlace && (
                  <p className="text-xs text-zinc-300 flex items-center gap-1 font-medium">
                    {isHomeActivity(selectedActivity) ? (
                      <HomeIcon className="h-3 w-3 text-amber-400 shrink-0" />
                    ) : (
                      <MapPin className="h-3 w-3 text-rose-400 shrink-0" />
                    )}
                    <span>
                      {isHomeActivity(selectedActivity)
                        ? getHomeSpaceDisplay(selectedActivity.venueOrPlace)
                        : selectedActivity.venueOrPlace}
                    </span>
                  </p>
                )}
              </div>

              <IconButton
                icon={<X className="h-4 w-4" />}
                aria-label="Close activity preview"
                size="xs"
                variant="ghost"
                onClick={() => setSelectedActivity(null)}
                className="text-zinc-400 hover:text-white"
              />
            </div>

            {selectedActivity.description && (
              <p className="mt-2 text-xs text-zinc-400 line-clamp-2">{selectedActivity.description}</p>
            )}

            {/* Actions: +1 I'm in (Active) or count badge (Expired), and Google Maps (for non-home) */}
            <div className="mt-3 pt-3 border-t border-zinc-800 flex items-center gap-2">
              {selectedActivity.isExpired ? (
                <div
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs text-zinc-400 select-none"
                  title={`${selectedActivity.plusOnesCount} ${selectedActivity.plusOnesCount === 1 ? 'person joined' : 'people joined'}`}
                >
                  <Users className="h-3.5 w-3.5 text-zinc-500" />
                  <span>Joined:</span>
                  <span className="font-mono font-semibold text-zinc-200">{selectedActivity.plusOnesCount}</span>
                </div>
              ) : (
                <Button
                  variant={selectedActivity.hasPlusOned ? 'secondary' : 'gradient'}
                  size="sm"
                  onClick={() => togglePlusOne(selectedActivity.id)}
                  disabled={!selectedActivity.hasPlusOned && mySlotsUsed >= maxSlots}
                  className="flex-1 !rounded-xl"
                >
                  {selectedActivity.hasPlusOned ? (
                    <span className="flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 stroke-[2.5] text-emerald-400" />
                      <span>I'm in</span>
                      <span className="font-mono text-[11px] font-bold bg-emerald-500/30 px-1.5 py-0.2 rounded-full">
                        {selectedActivity.plusOnesCount}
                      </span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white/20 text-white text-[10px] font-extrabold">+1</span>
                      <span>I'm in</span>
                      <span className="font-mono text-[11px] font-bold bg-white/20 px-1.5 py-0.2 rounded-full">
                        {selectedActivity.plusOnesCount}
                      </span>
                    </span>
                  )}
                </Button>
              )}

              {!isHomeActivity(selectedActivity) && (
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() =>
                    openModal(ModalType.VENUE_MAP, {
                      venue: selectedActivity.venueOrPlace || selectedActivity.title,
                      city: selectedActivity.city,
                      activityTitle: selectedActivity.title,
                      lat: selectedActivity.lat,
                      lng: selectedActivity.lng,
                      address: selectedActivity.venueAddress,
                      category: selectedActivity.category,
                    })
                  }
                  className="!h-9 !w-9 !rounded-xl text-amber-400 hover:text-amber-300"
                  title="View venue details & map"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Legend / Quick Add helper pill on top-left */}
        <div className="absolute top-4 left-4 z-10 pointer-events-none hidden sm:flex items-center gap-2 bg-zinc-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-zinc-800 text-[11px] text-zinc-300">
          <span className="h-2 w-2 rounded-full bg-violet-400 animate-pulse" />
          <span>Click any pin to inspect or +1 the plan</span>
        </div>

        {/* Zoom hint overlay when scrolling without Shift */}
        <div
          className={`absolute inset-0 z-20 pointer-events-none flex items-center justify-center bg-black/50 backdrop-blur-[1px] transition-opacity duration-200 ${
            showScrollZoomHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="bg-zinc-900/95 border border-zinc-700 text-zinc-100 px-3.5 py-1.5 rounded-xl text-xs font-medium shadow-2xl flex items-center gap-2">
            <span>Use <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-600 text-[11px] font-mono text-amber-300">⇧ Shift</kbd> + scroll to zoom map</span>
          </div>
        </div>

        {/* Tip helper overlay bottom right */}
        <div className="absolute bottom-3 right-3 z-10 bg-black/75 px-2.5 py-1 rounded text-[10px] text-zinc-300 pointer-events-none hidden sm:flex items-center gap-2">
          <span>Hold <kbd className="px-1 py-0.2 rounded bg-zinc-800 border border-zinc-700 text-[9px] font-mono text-amber-300">⇧ Shift</kbd> + scroll to zoom</span>
        </div>
      </div>
    </div>
  );
};
