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
import { useModal, useToast, useActivities, useFilters, useMapWheelZoom, useAuth } from '#shared/hooks';
import { CITY_COORDINATES, findMatchingVenue } from '#shared/data/venues';
import { ModalType, PlanScope, ActivityCategory, CityCategory, VenueMapPayload, BaseModalProps, Coordinates, ToastVariant, ModalMaxWidth, BadgeVariant, BadgeSize, ButtonVariant, ButtonSize, ButtonAsTag, AuthPromptReason } from '#shared/types';
import { toActivityCategory } from '#shared/schemas/validation';
import { createNocturnalMap, createOrUpdateVenueMarker } from '#shared/utils/maps';
import { placesApi } from '#shared/services';
import { Modal, Button, Badge } from '#shared/ui';

export interface VenueMapModalProps extends BaseModalProps<VenueMapPayload> {
  venue?: string;
  city?: string;
  activityTitle?: string;
  category?: ActivityCategory;
  lat?: number;
  lng?: number;
  address?: string;
}

export function VenueMapModal({
  isOpen,
  onClose,
  payload,
  onExitComplete,
  venue: propVenue,
  city: propCity,
  activityTitle: propActivityTitle,
  category: propCategory,
  lat: propLat,
  lng: propLng,
  address: propAddress,
}: VenueMapModalProps) {
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { user } = useAuth();

  const venue = propVenue || payload?.venue || '';
  const city = propCity || payload?.city || '';
  const activityTitle = propActivityTitle || payload?.activityTitle;
  const category = propCategory || payload?.category;
  const lat = propLat ?? payload?.lat;
  const lng = propLng ?? payload?.lng;
  const address = propAddress || payload?.address;

  const { mySlotsRemaining } = useActivities();
  const { selectedCity } = useFilters();
  const [copied, setCopied] = useState(false);
  const [activeAddress, setActiveAddress] = useState<string>(address || '');
  const [activeRating, setActiveRating] = useState<number>();

  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markerRef = useRef<L.Marker>(undefined);

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: mapContainerRef,
    mapRef: mapInstanceRef,
    enabled: isOpen,
  });

  // City center fallback
  const cityCenter =
    selectedCity.city.toLowerCase() === city.toLowerCase() && selectedCity.lat && selectedCity.lng
      ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
      : (CITY_COORDINATES[city] || { lat: 40.7128, lng: -74.006, zoom: 12 });

  // Determine initial coordinates: coords > matched curated venue > city center
  const initialMatched = venue ? findMatchingVenue(venue, city) : undefined;
  const initialLat = (lat !== undefined && !isNaN(lat)) ? lat : (initialMatched?.lat || cityCenter.lat);
  const initialLng = (lng !== undefined && !isNaN(lng)) ? lng : (initialMatched?.lng || cityCenter.lng);

  const [mapCoords, setMapCoords] = useState<Coordinates>({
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
    if (!isOpen) {return;}

    // Case 1: Exact coordinates provided
    if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
      setMapCoords({ lat, lng });
      setActiveAddress(address || '');
      const matched = findMatchingVenue(venue, city);
      if (matched) {
        setActiveRating(matched.rating);
        if (!address) {setActiveAddress(matched.address);}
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
      void placesApi.searchPlaces(venue, city, { lat: cityCenter.lat, lng: cityCenter.lng })
        .then((res) => {
          if (!isCancelled && res.ok && res.data.results.length > 0) {
            const best = res.data.results[0];
            if (best.lat && best.lng) {
              setMapCoords({ lat: best.lat, lng: best.lng });
              if (best.address) {setActiveAddress(best.address);}
              if (best.rating) {setActiveRating(best.rating);}
            }
          }
        });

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
    if (!isOpen || !mapContainerRef.current) {return;}

    if (!mapInstanceRef.current) {
      const map = createNocturnalMap(mapContainerRef.current, {
        center: [mapCoords.lat, mapCoords.lng],
        zoom: 15,
      });

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([mapCoords.lat, mapCoords.lng], 15);
    }

    const currentMap = mapInstanceRef.current;

    // Place marker using shared utility
    markerRef.current = createOrUpdateVenueMarker(currentMap, markerRef.current, {
      title: activeVenue,
      subtitle: activeAddress || city,
      lat: mapCoords.lat,
      lng: mapCoords.lng,
    });

    const timer = setTimeout(() => {
      currentMap?.invalidateSize();
    }, 200);

    return () => clearTimeout(timer);
  }, [isOpen, mapCoords.lat, mapCoords.lng, activeVenue, activeAddress, city]);

  // Cleanup Leaflet map cleanly when modal finishes exiting and unmounts
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = undefined;
      }
    };
  }, []);


  const actionCopyAddress = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullSearchQuery)
        .then(() => {
          setCopied(true);
          triggerToast('Copied to clipboard', fullSearchQuery, ToastVariant.SUCCESS);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {
          triggerToast('Copy failed', 'Clipboard access denied or unavailable', ToastVariant.ERROR);
        });
    } else {
      triggerToast('Clipboard unavailable', 'Your browser does not allow clipboard copying', ToastVariant.WARNING);
    }
  };

  const actionPlanHere = () => {
    if (!user) {
      onClose();
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      return;
    }
    if (mySlotsRemaining <= 0) {
      triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
      return;
    }
    onClose();
    openModal(ModalType.ADD_ACTIVITY, {
      venueOrPlace: venue,
      venueAddress: activeAddress || city,
      coords: mapCoords,
      scope: PlanScope.CITY,
      category: toActivityCategory(category, CityCategory.DINING),
    });
    triggerToast('Venue Selected 📍', `Prefilled ${venue} in your new activity plan.`, ToastVariant.SUCCESS);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.TWO_XL}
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
            variant={BadgeVariant.AMBER}
            size={BadgeSize.XS}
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
              as={ButtonAsTag.A}
              href={mapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
              className="flex-1 sm:flex-none !bg-blue-600 hover:!bg-blue-500 text-white shadow-md"
              title="Open location on Google Maps in a new tab"
            >
              Open in Google Maps
            </Button>

            {/* Get Directions */}
            <Button
              as={ButtonAsTag.A}
              href={mapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              leftIcon={<Navigation className="w-3.5 h-3.5 text-emerald-400" />}
              title="Get turn-by-turn directions on Google Maps"
            >
              <span className="hidden sm:inline">Directions</span>
            </Button>

            {/* Copy Address */}
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.ICON}
              onClick={actionCopyAddress}
              className="!h-9 !w-9"
              title="Copy place name and city"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
            </Button>
          </div>

          {/* Plan this venue option */}
          {mySlotsRemaining > 0 && (
            <Button
              variant={ButtonVariant.OUTLINE}
              size={ButtonSize.SM}
              onClick={actionPlanHere}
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
          <Badge variant={BadgeVariant.EMERALD} size={BadgeSize.SM} dot={true} className="!bg-zinc-900/90 !backdrop-blur-md shadow-lg">
            Interactive Venue Map: {activeVenue}
          </Badge>
        </div>

        {/* Zoom hint overlay when scrolling without Shift */}
        <div
          className={`absolute inset-0 z-20 pointer-events-none flex items-center justify-center bg-black/50 backdrop-blur-[1px] transition-opacity duration-panel ease-decelerate ${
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

