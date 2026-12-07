import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin, Copy, Check, Sparkles, Star } from 'lucide-react';
import { useMapWheelZoom } from '#shared/hooks/ui';
import { ClipboardErrorReason, copyTextToClipboard } from '#shared/services/clipboardService';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '../store/useSelectedCity';
import { CITY_COORDINATES, findMatchingVenue } from '#shared/data/venues';
import {
  ModalType,
  PlanScope,
  ActivityCategory,
  CityCategory,
  VenueMapPayload,
  BaseModalProps,
  Coordinates,
  ToastVariant,
  ModalMaxWidth,
  BadgeVariant,
  BadgeSize,
  ButtonVariant,
  ButtonSize,
  AuthPromptReason,
  IconSize,
  IconTone,
} from '#shared/types';
import { toActivityCategory } from '#shared/schemas/common';
import { createNocturnalMap, createOrUpdateVenueMarker } from '#shared/utils/maps';
import { useVenueSearch } from '../state/usePlacesSearch';
import { Modal, Button, IconButton, Badge, Row, Icon } from '#shared/ui';
import { ExternalMapLinksBar } from '../widgets/ExternalMapLinksBar';
import { MapInteractionOverlays } from '../widgets/MapInteractionOverlays';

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
  const openModal = useModal((s) => s.openModal);
  const triggerToast = useToast((s) => s.triggerToast);
  const user = useAuth((s) => s.user);

  const venue = propVenue || payload?.venue || '';
  const city = propCity || payload?.city || '';
  const activityTitle = propActivityTitle || payload?.activityTitle;
  const category = propCategory || payload?.category;
  const lat = propLat ?? payload?.lat;
  const lng = propLng ?? payload?.lng;
  const address = propAddress || payload?.address;

  const canPlanHere = payload?.canPlanHere ?? true;
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const [copied, setCopied] = useState(false);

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
      : CITY_COORDINATES[city] || { lat: 40.7128, lng: -74.006, zoom: 12 };

  const hasExplicitCoords = lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng);
  const matchedCurated = venue ? findMatchingVenue(venue, city) : undefined;
  const needsGeocodeLookup = isOpen && !hasExplicitCoords && !matchedCurated && venue.trim().length > 1;

  const { results: geocodedResults } = useVenueSearch({
    query: venue,
    city,
    center: cityCenter,
    enabled: needsGeocodeLookup,
    debounceMs: 0,
  });
  const bestGeocoded = needsGeocodeLookup ? geocodedResults[0] : undefined;

  const mapCoords: Coordinates = hasExplicitCoords
    ? { lat, lng }
    : matchedCurated
      ? { lat: matchedCurated.lat, lng: matchedCurated.lng }
      : bestGeocoded?.lat && bestGeocoded?.lng
        ? { lat: bestGeocoded.lat, lng: bestGeocoded.lng }
        : { lat: cityCenter.lat, lng: cityCenter.lng };

  const activeAddress = hasExplicitCoords
    ? address || matchedCurated?.address || ''
    : matchedCurated
      ? matchedCurated.address
      : bestGeocoded?.address || address || '';

  const activeRating = matchedCurated?.rating ?? bestGeocoded?.rating;

  const activeVenue = venue || city;
  const fullSearchQuery = activeAddress ? `${activeVenue}, ${activeAddress}` : `${activeVenue}, ${city}`;
  const hasPreciseCoords =
    Boolean(mapCoords.lat && mapCoords.lng) && (mapCoords.lat !== cityCenter.lat || mapCoords.lng !== cityCenter.lng);

  // Initialize or update Leaflet Map
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) {
      return;
    }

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

  const actionCopyAddress = async () => {
    const result = await copyTextToClipboard(fullSearchQuery);
    if (result.ok) {
      setCopied(true);
      triggerToast('Copied to clipboard', fullSearchQuery, ToastVariant.SUCCESS);
      setTimeout(() => setCopied(false), 2000);
      return;
    }

    if (result.reason === ClipboardErrorReason.UNAVAILABLE) {
      triggerToast('Clipboard unavailable', 'Your browser does not allow clipboard copying', ToastVariant.WARNING);
      return;
    }

    triggerToast('Copy failed', 'Clipboard access denied or unavailable', ToastVariant.ERROR);
  };

  const actionPlanHere = () => {
    if (!user) {
      onClose();
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      return;
    }
    if (!canPlanHere) {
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
      icon={<Icon icon={MapPin} size={IconSize.LG} tone={IconTone.WARNING} />}
      title={activeVenue}
      badge={
        activeRating ? (
          <Badge
            variant={BadgeVariant.WARNING}
            size={BadgeSize.XS}
            leftIcon={<Icon icon={Star} size={IconSize.XS} className="fill-warning-content" />}
          >
            {activeRating}
          </Badge>
        ) : undefined
      }
      subtitle={
        <Row sm>
          <span>{activeAddress || city}</span>
          {activityTitle && (
            <>
              <span>•</span>
              <span className="text-content-secondary italic truncate max-w-xs">"{activityTitle}"</span>
            </>
          )}
        </Row>
      }
      footer={
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 w-full">
          <Row wrap sm>
            <ExternalMapLinksBar
              lat={mapCoords.lat}
              lng={mapCoords.lng}
              label={activeVenue}
              query={fullSearchQuery}
              hasPreciseCoords={hasPreciseCoords}
            />

            <IconButton
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.XS}
              onClick={actionCopyAddress}
              aria-label="Copy place name and address"
              title="Copy place name and address"
              icon={
                copied ? (
                  <Icon icon={Check} size={IconSize.XS} tone={IconTone.SUCCESS} />
                ) : (
                  <Icon icon={Copy} size={IconSize.XS} tone={IconTone.MUTED} />
                )
              }
            />
          </Row>

          <Button
            variant={ButtonVariant.PRIMARY}
            size={ButtonSize.SM}
            onClick={actionPlanHere}
            disabled={!canPlanHere}
            title={
              !canPlanHere
                ? 'All 3 tonight slots are filled. Free a slot in your itinerary first.'
                : `Plan an activity at ${activeVenue}`
            }
            leftIcon={<Icon icon={Sparkles} size={IconSize.SM} />}
            className="w-full sm:w-auto shrink-0"
          >
            Plan activity here
          </Button>
        </div>
      }
    >
      {/* Embedded Interactive Map */}
      <div className="relative w-full h-72 sm:h-96 bg-surface-primary">
        <div
          ref={(el) => {
            mapContainerRef.current = el ?? undefined;
          }}
          className="w-full h-full z-0"
        />

        <MapInteractionOverlays
          showScrollZoomHint={showScrollZoomHint}
          tipPositionClassName="bottom-control-x left-control-x"
        />
      </div>
    </Modal>
  );
}
