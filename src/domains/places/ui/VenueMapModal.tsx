import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin, Copy, Check, MoonStar, Star } from 'lucide-react';
import { useMapWheelZoom } from '#shared/hooks/ui';
import { ClipboardErrorReason, copyTextToClipboard } from '#shared/services/clipboardService';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '../store/useSelectedCity';
import { placesApi } from '../services/placesApi';
import {
  ModalType,
  PlanScope,
  ActivityCategory,
  CityCategory,
  CityOption,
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
  SlotAvailabilityStatus,
  IconSize,
  IconTone,
} from '#shared/types';
import { toActivityCategory } from '#shared/schemas/common';
import { formatCityDisplayName } from '#shared/utils/geo';
import { createNocturnalMap, createOrUpdateVenueMarker } from '#shared/utils/maps';
import { useVenueSearch } from '../state/usePlacesSearch';
import { Modal, Button, IconButton, Badge, Row, Icon } from '#shared/ui';
import { ExternalMapLinksBar } from '../widgets/ExternalMapLinksBar';
import { MapInteractionOverlays } from '../widgets/MapInteractionOverlays';

const WORLD_FALLBACK_CENTER = { lat: 20, lng: 0, zoom: 2 } as const;

function pickClosestCityOption(candidates: readonly CityOption[], targetCoords?: Coordinates): CityOption | undefined {
  const withCoords = candidates.filter((c) => c.lat !== undefined && c.lng !== undefined);
  const pool = withCoords.length > 0 ? withCoords : candidates;
  if (pool.length === 0) {
    return undefined;
  }
  if (!targetCoords) {
    return pool[0];
  }
  let best = pool[0];
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const candidate of pool) {
    if (candidate.lat === undefined || candidate.lng === undefined) {
      continue;
    }
    const dLat = candidate.lat - targetCoords.lat;
    const dLng = candidate.lng - targetCoords.lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = candidate;
    }
  }
  return best;
}

/**
 * Resolves a venue's city name into a verified `CityOption` (with full country, region,
 * displayName, and true city-center coordinates) so profile switches never overwrite
 * account city metadata with raw venue coordinates.
 */
async function resolveCanonicalVenueCity(
  venueCity: string,
  venueCoords?: Coordinates,
): Promise<CityOption | undefined> {
  let cityName = venueCity.trim();
  let reverseFallback: CityOption | undefined;

  if (!cityName && venueCoords) {
    const revRes = await placesApi.reverseGeocode(venueCoords.lat, venueCoords.lng);
    if (revRes.ok && revRes.data.city) {
      cityName = revRes.data.city.trim();
      const region = revRes.data.region || cityName;
      const country = revRes.data.country || '';
      reverseFallback = {
        city: cityName,
        region,
        country,
        displayName: revRes.data.displayName || formatCityDisplayName(cityName, region, country),
        lat: venueCoords.lat,
        lng: venueCoords.lng,
      };
    }
  }

  if (!cityName) {
    return undefined;
  }

  const autoRes = await placesApi.autocompleteCities(cityName);
  if (autoRes.ok && autoRes.data.length > 0) {
    const verified = autoRes.data.filter((item) => item.lat !== undefined && item.lng !== undefined);
    const normalized = cityName.toLowerCase();
    const exactMatches = verified.filter((item) => item.city.toLowerCase() === normalized);
    const picked = pickClosestCityOption(exactMatches.length > 0 ? exactMatches : verified, venueCoords);
    if (picked) {
      return picked;
    }
  }

  if (reverseFallback) {
    return reverseFallback;
  }

  if (!venueCoords) {
    return undefined;
  }

  return {
    city: cityName,
    region: cityName,
    country: '',
    displayName: cityName,
    lat: venueCoords.lat,
    lng: venueCoords.lng,
  };
}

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
  const triggerToast = useToast((s) => s.triggerToast);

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
  const [isPreparingPlan, setIsPreparingPlan] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markerRef = useRef<L.Marker>(undefined);

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: mapContainerRef,
    mapRef: mapInstanceRef,
    enabled: isOpen,
  });

  // Only bias search & fallback center to selectedCity when the venue is actually in that city
  const matchesSelectedCity = Boolean(
    selectedCity &&
    city.trim().length > 0 &&
    selectedCity.city.toLowerCase() === city.trim().toLowerCase() &&
    selectedCity.lat !== undefined &&
    selectedCity.lng !== undefined,
  );
  const searchCenter: Coordinates | undefined = matchesSelectedCity
    ? { lat: selectedCity!.lat!, lng: selectedCity!.lng! }
    : undefined;
  const fallbackView = searchCenter
    ? { lat: searchCenter.lat, lng: searchCenter.lng, zoom: 12 }
    : WORLD_FALLBACK_CENTER;

  const hasExplicitCoords = lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng);
  const needsGeocodeLookup = isOpen && !hasExplicitCoords && venue.trim().length > 1;

  const { results: geocodedResults } = useVenueSearch({
    query: venue,
    city,
    center: searchCenter,
    enabled: needsGeocodeLookup,
    debounceMs: 0,
  });
  const bestGeocoded = needsGeocodeLookup ? geocodedResults[0] : undefined;

  const hasGeocodedCoords = bestGeocoded?.lat !== undefined && bestGeocoded?.lng !== undefined;
  const hasPreciseCoords = hasExplicitCoords || hasGeocodedCoords;
  const mapCoords: Coordinates = hasExplicitCoords
    ? { lat, lng }
    : hasGeocodedCoords
      ? { lat: bestGeocoded.lat, lng: bestGeocoded.lng }
      : { lat: fallbackView.lat, lng: fallbackView.lng };
  const initialMapZoom = hasPreciseCoords ? 15 : fallbackView.zoom;

  const activeAddress = hasExplicitCoords ? address || '' : bestGeocoded?.address || address || '';
  const activeRating = bestGeocoded?.rating;

  const activeVenue = venue || city;
  const fullSearchQuery = activeAddress ? `${activeVenue}, ${activeAddress}` : `${activeVenue}, ${city}`;

  // Initialize or update Leaflet Map
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) {
      return;
    }

    if (!mapInstanceRef.current) {
      const map = createNocturnalMap(mapContainerRef.current, {
        center: [mapCoords.lat, mapCoords.lng],
        zoom: initialMapZoom,
      });

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([mapCoords.lat, mapCoords.lng], initialMapZoom);
    }

    const currentMap = mapInstanceRef.current;

    if (hasPreciseCoords) {
      markerRef.current = createOrUpdateVenueMarker(currentMap, markerRef.current, {
        title: activeVenue,
        subtitle: activeAddress || city,
        lat: mapCoords.lat,
        lng: mapCoords.lng,
      });
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = undefined;
    }

    const timer = setTimeout(() => {
      currentMap?.invalidateSize();
    }, 200);

    return () => clearTimeout(timer);
  }, [isOpen, mapCoords.lat, mapCoords.lng, initialMapZoom, hasPreciseCoords, activeVenue, activeAddress, city]);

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

  const actionPlanHere = async () => {
    if (isPreparingPlan) {
      return;
    }

    const resolveSlot = payload?.resolveAvailableSlot;
    if (!resolveSlot) {
      return;
    }

    const continuePlanHere = async () => {
      const slotRes = await resolveSlot();
      if (slotRes.status === SlotAvailabilityStatus.FULL) {
        useToast
          .getState()
          .triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
        return;
      }
      if (slotRes.status === SlotAvailabilityStatus.ERROR) {
        useToast.getState().triggerToast('Couldn’t verify tonight slots', slotRes.error, ToastVariant.ERROR);
        return;
      }

      const resolvedSlot = slotRes.slot;
      const openDraftModal = () => {
        useModal.getState().openModal(ModalType.ADD_ACTIVITY, {
          venueOrPlace: venue,
          venueAddress: activeAddress || city,
          coords: hasPreciseCoords ? mapCoords : undefined,
          scope: PlanScope.CITY,
          category: toActivityCategory(category, CityCategory.EAT),
          slot: resolvedSlot,
        });
        useToast
          .getState()
          .triggerToast('Venue Selected 📍', `Prefilled ${venue} in your new activity plan.`, ToastVariant.SUCCESS);
      };

      const accountCity = useSelectedCity.getState().selectedCity;
      const trimmedVenueCity = city.trim();
      const isDifferentCity = Boolean(
        accountCity && trimmedVenueCity.length > 0 && trimmedVenueCity.toLowerCase() !== accountCity.city.toLowerCase(),
      );

      if (accountCity && isDifferentCity) {
        const canonicalTargetCity = await resolveCanonicalVenueCity(
          trimmedVenueCity,
          hasPreciseCoords ? mapCoords : undefined,
        );

        if (!canonicalTargetCity) {
          useToast
            .getState()
            .triggerToast(
              'Couldn’t verify venue city',
              `Could not resolve ${trimmedVenueCity}. Switch your city from the header and try again.`,
              ToastVariant.WARNING,
            );
          return;
        }

        if (canonicalTargetCity.city.toLowerCase() !== accountCity.city.toLowerCase()) {
          await useModal.getState().openCitySwitchConfirm({
            targetCity: canonicalTargetCity,
            currentCity: accountCity,
            venueName: activeVenue,
            afterConfirm: openDraftModal,
          });
          return;
        }
      }

      openDraftModal();
    };

    if (!useAuth.getState().user) {
      await useModal.getState().openAuthGate(AuthPromptReason.CREATE, {
        afterAuth: continuePlanHere,
      });
      return;
    }

    setIsPreparingPlan(true);
    try {
      await continuePlanHere();
    } finally {
      setIsPreparingPlan(false);
    }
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
            disabled={!canPlanHere || isPreparingPlan}
            isLoading={isPreparingPlan}
            title={
              !canPlanHere
                ? 'All 3 tonight slots are filled. Free a slot in your itinerary first.'
                : `Plan an activity at ${activeVenue}`
            }
            leftIcon={<Icon icon={MoonStar} size={IconSize.SM} />}
            className="w-full sm:w-auto shrink-0"
          >
            {isPreparingPlan ? 'Preparing...' : 'Plan activity here'}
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
