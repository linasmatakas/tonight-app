import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  MapPin,
  ExternalLink,
  Navigation,
  Copy,
  Check,
  Sparkles,
  Star,
} from 'lucide-react';
import { useModal } from '../../../context/ModalContext';
import { useActivities } from '../../../context/ActivitiesContext';
import { useFilters } from '../../../context/FilterContext';
import { CITY_COORDINATES, findMatchingVenue } from '../../../data/venues';
import { ModalType, PlanScope, ActivityCategory } from '../../../types';
import { Modal, Button, Badge } from '../../ui';

export interface VenueMapModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  venue?: string;
  city?: string;
  activityTitle?: string;
  category?: string;
  lat?: number;
  lng?: number;
  address?: string;
}

export const VenueMapModal: React.FC<VenueMapModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
  venue: propVenue,
  city: propCity,
  activityTitle: propActivityTitle,
  category: propCategory,
  lat: propLat,
  lng: propLng,
  address: propAddress,
}) => {
  const { activeModal, closeModal, triggerToast, openModal } = useModal();
  const payload = activeModal?.type === ModalType.VENUE_MAP ? activeModal.payload : undefined;

  const isOpen = propIsOpen !== undefined ? propIsOpen : activeModal?.type === ModalType.VENUE_MAP;
  const onClose = propOnClose || closeModal;

  const venue = propVenue !== undefined ? propVenue : (payload?.venue || '');
  const city = propCity !== undefined ? propCity : (payload?.city || '');
  const activityTitle = propActivityTitle !== undefined ? propActivityTitle : payload?.activityTitle;
  const category = propCategory !== undefined ? propCategory : payload?.category;
  const lat = propLat !== undefined ? propLat : payload?.lat;
  const lng = propLng !== undefined ? propLng : payload?.lng;
  const address = propAddress !== undefined ? propAddress : payload?.address;

  const { mySlotsRemaining } = useActivities();
  const { selectedCity } = useFilters();
  const [copied, setCopied] = useState(false);
  const [activeAddress, setActiveAddress] = useState<string>(address || '');
  const [activeRating, setActiveRating] = useState<number | undefined>(undefined);

  const [showScrollZoomHint, setShowScrollZoomHint] = useState(false);
  const hintTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  // City center fallback
  const cityCenter =
    selectedCity.city.toLowerCase() === city.toLowerCase() && selectedCity.lat && selectedCity.lng
      ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
      : (CITY_COORDINATES[city] || { lat: 40.7128, lng: -74.006, zoom: 12 });

  // Determine initial coordinates: coords > matched curated venue > city center
  const initialMatched = venue ? findMatchingVenue(venue, city) : undefined;
  const initialLat = (lat !== undefined && !isNaN(lat)) ? lat : (initialMatched?.lat || cityCenter.lat);
  const initialLng = (lng !== undefined && !isNaN(lng)) ? lng : (initialMatched?.lng || cityCenter.lng);

  const [mapCoords, setMapCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });

  const activeVenue = venue || city;
  const fullSearchQuery = activeAddress ? `${activeVenue}, ${activeAddress}` : `${activeVenue}, ${city}`;
  const mapsSearchUrl = activeAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeVenue}, ${activeAddress}`)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeVenue}, ${city}`)}`;
  const mapsDirectionsUrl =
    mapCoords.lat && mapCoords.lng && (mapCoords.lat !== cityCenter.lat || mapCoords.lng !== cityCenter.lng)
      ? `https://www.google.com/maps/dir/?api=1&destination=${mapCoords.lat},${mapCoords.lng}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullSearchQuery)}`;

  // Sync state and resolve coordinates whenever modal opens or venue/props change
  useEffect(() => {
    if (!isOpen) return;

    // Case 1: Exact coordinates provided
    if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
      setMapCoords({ lat, lng });
      setActiveAddress(address || '');
      const matched = findMatchingVenue(venue, city);
      if (matched) {
        setActiveRating(matched.rating);
        if (!address) setActiveAddress(matched.address);
      }
      return;
    }

    // Case 2: Curated venue match
    const matched = findMatchingVenue(venue, city);
    if (matched) {
      setMapCoords({ lat: matched.lat, lng: matched.lng });
      setActiveAddress(matched.address);
      setActiveRating(matched.rating);
      return;
    }

    // Case 3: Unknown venue without coordinates - geocode automatically via search API
    if (venue && venue.trim().length > 1) {
      let isCancelled = false;
      fetch(
        `/api/places/search?query=${encodeURIComponent(venue)}&city=${encodeURIComponent(
          city
        )}&lat=${cityCenter.lat}&lng=${cityCenter.lng}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!isCancelled && data && Array.isArray(data.results) && data.results.length > 0) {
            const best = data.results[0];
            if (best.lat && best.lng) {
              setMapCoords({ lat: best.lat, lng: best.lng });
              if (best.address) setActiveAddress(best.address);
              if (best.rating) setActiveRating(best.rating);
            }
          }
        })
        .catch((err) => console.warn('Auto-geocoding venue failed:', err));

      return () => {
        isCancelled = true;
      };
    }

    // Fallback: reset to city center
    setMapCoords({ lat: cityCenter.lat, lng: cityCenter.lng });
    setActiveAddress(address || '');
  }, [isOpen, venue, city, lat, lng, address, cityCenter.lat, cityCenter.lng]);

  // Initialize or update Leaflet Map
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [mapCoords.lat, mapCoords.lng],
        zoom: 15,
        zoomControl: false,
        scrollWheelZoom: false, // Prevents intercepting dialog scroll
      });

      // Standard OpenStreetMap tiles
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);

      L.control.zoom({ position: 'topright' }).addTo(map);

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([mapCoords.lat, mapCoords.lng], 15);
    }

    const currentMap = mapInstanceRef.current;

    // Place marker
    if (markerRef.current) {
      markerRef.current.remove();
    }

    const customIcon = L.divIcon({
      className: 'custom-venue-pin',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="w-10 h-10 rounded-full bg-violet-600 border-2 border-amber-400 flex items-center justify-center text-white shadow-xl shadow-violet-900/80 animate-bounce">
            <span style="font-size: 18px;">📍</span>
          </div>
          <div class="absolute -bottom-1 w-3 h-1 bg-black/70 rounded-full blur-[1px]"></div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 36],
    });

    const marker = L.marker([mapCoords.lat, mapCoords.lng], { icon: customIcon }).addTo(currentMap);
    marker.bindPopup(`
      <div style="padding: 6px 10px; font-size: 13px; font-family: sans-serif; min-width: 140px;">
        <strong style="color: #f4f4f5; display: block;">${activeVenue}</strong>
        <span style="color: #a1a1aa; font-size: 11px;">${activeAddress || city}</span>
      </div>
    `);
    markerRef.current = marker;

    const timer = setTimeout(() => {
      currentMap?.invalidateSize();
    }, 200);

    return () => clearTimeout(timer);
  }, [isOpen, mapCoords, activeVenue, activeAddress, city]);

  // Cleanup on close
  useEffect(() => {
    if (!isOpen && mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
    if (hintTimeoutRef.current) {
      clearTimeout(hintTimeoutRef.current);
    }
  }, [isOpen]);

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
  }, [isOpen]);

  const handleCopy = () => {
    navigator.clipboard.writeText(fullSearchQuery);
    setCopied(true);
    triggerToast('Copied to clipboard', fullSearchQuery);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePlanHere = () => {
    onClose();
    openModal(ModalType.ADD_ACTIVITY, {
      venueOrPlace: venue,
      venueAddress: activeAddress || city,
      coords: mapCoords,
      scope: PlanScope.CITY,
      category: category as ActivityCategory,
    });
    triggerToast('Venue Selected 📍', `Prefilled ${venue} in your new activity plan.`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      noPadding={true}
      scrollable={false}
      icon={<MapPin className="w-5 h-5 text-amber-400" />}
      title={
        <span className="flex items-center gap-2">
          <span>{activeVenue}</span>
        </span>
      }
      badge={
        activeRating ? (
          <Badge
            variant="amber"
            size="xs"
            leftIcon={<Star className="h-3 w-3 fill-amber-400" />}
          >
            {activeRating}
          </Badge>
        ) : undefined
      }
      subtitle={
        <span className="flex items-center gap-2">
          <span>{activeAddress || city}</span>
          {activityTitle && (
            <>
              <span>•</span>
              <span className="text-zinc-300 italic truncate max-w-xs">"{activityTitle}"</span>
            </>
          )}
        </span>
      }
      footer={
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Open in Google Maps */}
            <Button
              as="a"
              href={mapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="primary"
              size="sm"
              rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
              className="flex-1 sm:flex-none !bg-blue-600 hover:!bg-blue-500 text-white shadow-md"
              title="Open location on Google Maps in a new tab"
            >
              Open in Google Maps
            </Button>

            {/* Get Directions */}
            <Button
              as="a"
              href={mapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="secondary"
              size="sm"
              leftIcon={<Navigation className="w-3.5 h-3.5 text-emerald-400" />}
              title="Get turn-by-turn directions on Google Maps"
            >
              <span className="hidden sm:inline">Directions</span>
            </Button>

            {/* Copy Address */}
            <Button
              variant="secondary"
              size="icon"
              onClick={handleCopy}
              className="!h-9 !w-9"
              title="Copy place name and city"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
            </Button>
          </div>

          {/* Plan this venue option */}
          {mySlotsRemaining > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handlePlanHere}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
              className="w-full sm:w-auto !border-amber-500/30 !bg-gradient-to-r !from-violet-600/30 !to-amber-500/30 hover:!from-violet-600/40 hover:!to-amber-500/40 text-amber-300 font-semibold"
            >
              Plan activity here
            </Button>
          )}
        </div>
      }
    >
      {/* Embedded Interactive Map */}
      <div className="relative w-full h-72 sm:h-96 bg-zinc-950">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Quick overlay helper badge */}
        <div className="absolute top-3 left-3 z-10">
          <Badge variant="emerald" size="sm" dot={true} className="!bg-zinc-900/90 !backdrop-blur-md shadow-lg">
            Interactive Venue Map: {activeVenue}
          </Badge>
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
        <div className="absolute bottom-3 left-3 z-10 bg-black/75 px-2.5 py-1 rounded text-[10px] text-zinc-300 pointer-events-none flex items-center gap-2">
          <span>Hold <kbd className="px-1 py-0.2 rounded bg-zinc-800 border border-zinc-700 text-[9px] font-mono text-amber-300">⇧ Shift</kbd> + scroll to zoom</span>
        </div>
      </div>
    </Modal>
  );
};

