import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { useMapWheelZoom } from '#shared/hooks/ui';
import { useModal } from '#shared/store/ui';
import { useFeedFilters } from './useFeedFilters';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { useActivityActions } from './useActivityActions';
import {
  Activity,
  ModalType,
  ScopeFilter,
  PlanScope,
  ALL_FILTER,
  BadgeVariant,
  BadgeSize,
  ButtonVariant,
  ButtonSize,
  CardVariant,
  DividerTone,
  LayoutAlign,
  IconSize,
  IconTone,
} from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { CATEGORIES, getCategoryMeta } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import { CITY_COORDINATES, findMatchingVenue } from '#shared/data/venues';
import { createNocturnalMap } from '#shared/utils/maps';
import { MapInteractionOverlays, useSelectedCity } from '#domains/places';
import { Badge, Button, Card, Divider, IconButton, Stack, Row, Icon } from '#shared/ui';
import { cn } from '#shared/utils/classNames';
import { MapPin, ExternalLink, Check, Compass, Home as HomeIcon, Maximize2, Minimize2, X, Users } from 'lucide-react';

interface TonightDashboardMapProps {
  activities: Activity[];
}

export function TonightDashboardMap({ activities }: TonightDashboardMapProps) {
  const { scope } = useFeedFilters();
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { mySlotsUsed, maxSlots } = useTonightItinerary();
  const { runTogglePlusOne } = useActivityActions();
  const openModal = useModal((s) => s.openModal);

  const stageContainerRef = useRef<HTMLDivElement>(undefined);
  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markersLayerRef = useRef<L.LayerGroup>(undefined);

  const [selectedActivityId, setSelectedActivityId] = useState<number>();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const selectedActivity =
    selectedActivityId !== undefined ? activities.find((act) => act.id === selectedActivityId) : undefined;

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: stageContainerRef,
    mapRef: mapInstanceRef,
    requireModifier: !isFullscreen,
  });

  const actionToggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
  };

  const actionClosePreview = () => {
    setSelectedActivityId(undefined);
  };

  const actionTogglePlusOne = (actId: number) => async () => {
    await runTogglePlusOne(actId);
  };

  const actionOpenVenueModal = (act: Activity) => () => {
    openModal(ModalType.VENUE_MAP, {
      venue: act.venueOrPlace || act.title,
      city: act.city ?? '',
      activityTitle: act.title,
      lat: act.lat,
      lng: act.lng,
      address: act.venueAddress,
      category: act.category,
      canPlanHere: mySlotsUsed < maxSlots,
    });
  };

  // Lock page scroll & allow Escape to exit fullscreen map
  useEffect(() => {
    if (!isFullscreen) {
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const listenKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', listenKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', listenKeyDown);
    };
  }, [isFullscreen]);

  // Recalculate Leaflet viewport dimensions whenever fullscreen mode toggles
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      mapInstanceRef.current?.invalidateSize();
    });
    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 150);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
    };
  }, [isFullscreen]);

  // City center - dynamic from selected city coordinates or curated fallback
  const cityCenter = useMemo(
    () =>
      selectedCity.lat && selectedCity.lng
        ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
        : CITY_COORDINATES[selectedCity.city] || { lat: 40.7128, lng: -74.006, zoom: 12 },
    [selectedCity.lat, selectedCity.lng, selectedCity.city],
  );

  // Physical Map Pins: Exclude ANY at-home plan (Home has no actual location on the map)
  const mappableActivities = useMemo(
    () =>
      activities.filter((act) => {
        if (act.scope === PlanScope.HOME) {
          return false;
        }

        return (
          scope === ScopeFilter.WORLDWIDE ||
          (act.city ?? '').toLowerCase() === selectedCity.city.toLowerCase() ||
          selectedCity.city.toLowerCase() === ALL_FILTER
        );
      }),
    [activities, scope, selectedCity.city],
  );

  // At-Home plans (Staying in, no travel or coordinates required)
  const atHomeActivities = useMemo(() => activities.filter((act) => act.scope === PlanScope.HOME), [activities]);

  // Stable key for auto-fitting bounds only when city, scope, or pin set actually changes
  const boundsKey = useMemo(
    () => `${scope}:${selectedCity.city}:${mappableActivities.map((act) => act.id).join(',')}`,
    [scope, selectedCity.city, mappableActivities],
  );

  // Assign deterministic coordinates to activities if not explicitly provided
  const getCoordinatesForActivity = useCallback(
    (act: Activity, index: number): [number, number] => {
      if (act.lat && act.lng) {
        return [act.lat, act.lng];
      }

      // Try finding matching curated venue
      if (act.venueOrPlace) {
        const matched = findMatchingVenue(act.venueOrPlace, act.city ?? '');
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
    },
    [cityCenter.lat, cityCenter.lng],
  );

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) {
      return;
    }

    if (!mapInstanceRef.current) {
      const map = createNocturnalMap(mapContainerRef.current, {
        center: [cityCenter.lat, cityCenter.lng],
        zoom: cityCenter.zoom,
      });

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
  }, [selectedCity.city, selectedCity.region, cityCenter.lat, cityCenter.lng, cityCenter.zoom]);

  // Cleanup Leaflet map instance on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = undefined;
        markersLayerRef.current = undefined;
      }
    };
  }, []);

  // Render markers ONLY for mappable physical activities (NEVER for Home)
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) {
      return;
    }

    const markersGroup = markersLayerRef.current;
    markersGroup.clearLayers();

    mappableActivities.forEach((act, idx) => {
      const [mLat, mLng] = getCoordinatesForActivity(act, idx);
      const catMeta = CATEGORIES[act.category];
      const isDoing = !act.isExpired && act.hasPlusOned;

      const borderClass = isDoing ? 'border-success-line' : 'border-accent-line';
      const pinColor = isDoing ? 'bg-success-fill' : 'bg-accent-fill';

      const markerHtml = `
        <div class="cursor-pointer group relative flex flex-col items-center">
          <div class="px-2 py-0.5 rounded-full ${
            isDoing
              ? 'bg-success-fill text-app-surface font-extrabold border ' + borderClass
              : 'bg-surface-secondary text-content-primary border ' + borderClass
          } shadow-xl text-micro font-semibold flex items-center gap-1 transition-transform group-hover:scale-110">
            <span>${catMeta?.emoji || '✨'}</span>
            <span>+${act.plusOnesCount}</span>
          </div>
          <div class="w-3.5 h-3.5 -mt-1 rotate-45 ${pinColor} border-r border-b border-app-surface"></div>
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
        setSelectedActivityId(act.id);
        mapInstanceRef.current?.panTo([mLat, mLng]);
      });
    });
  }, [mappableActivities, getCoordinatesForActivity]);

  // Fit bounds only when the city, scope, or set of mappable pin IDs changes (never on hint overlays or preview close)
  const latestMappableRef = useRef(mappableActivities);
  useEffect(() => {
    latestMappableRef.current = mappableActivities;
  }, [mappableActivities]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const currentPins = latestMappableRef.current;
    if (!map || currentPins.length === 0) {
      return;
    }
    const coordsList = currentPins.map((act, idx) => getCoordinatesForActivity(act, idx));
    const bounds = L.latLngBounds(coordsList.map(([lat, lng]) => [lat, lng]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [boundsKey, getCoordinatesForActivity]);

  return (
    <Card
      variant={CardVariant.SUBTLE}
      className={cn(
        'overflow-hidden border-line-default shadow-2xl',
        isFullscreen && 'fixed inset-0 z-modal flex flex-col rounded-none border-0 bg-surface-primary',
      )}
    >
      {/* Map Header */}
      <div className="p-3 sm:p-card bg-surface-secondary border-b border-line-subtle flex flex-wrap items-center justify-between gap-2 z-10 relative shrink-0">
        <Row wrap sm>
          <Icon icon={Compass} size={IconSize.MD} tone={IconTone.ACCENT} />
          <h3 className="text-body-small sm:text-body font-bold text-content-primary">
            Tonight Map • <span className="text-accent-content">{selectedCity.displayName}</span>
          </h3>
          <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
            {mappableActivities.length} venue pins
          </Badge>

          {/* At Home count indicator (never on map) */}
          {atHomeActivities.length > 0 && (
            <Badge
              variant={BadgeVariant.DEFAULT}
              size={BadgeSize.XS}
              leftIcon={<Icon icon={HomeIcon} size={IconSize.XS} tone={IconTone.WARNING} />}
              title="At Home activities don't have physical coordinates on the map"
            >
              {atHomeActivities.length} at home (no map pin)
            </Badge>
          )}
        </Row>

        <IconButton
          variant={ButtonVariant.SECONDARY}
          size={ButtonSize.XS}
          onClick={actionToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen map' : 'Open fullscreen map'}
          title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen map'}
          icon={<Icon icon={isFullscreen ? Minimize2 : Maximize2} size={IconSize.SM} />}
        />
      </div>

      {/* Main Leaflet Map Stage */}
      <div
        ref={(el) => {
          stageContainerRef.current = el ?? undefined;
        }}
        className={cn('relative w-full', isFullscreen ? 'flex-1 min-h-0' : 'h-[420px] sm:h-[480px]')}
      >
        <div
          ref={(el) => {
            mapContainerRef.current = el ?? undefined;
          }}
          className="w-full h-full z-0"
        />

        {/* Selected Activity Floating Overlay Sheet / Card */}
        {selectedActivity && (
          <Card
            padded
            className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-sm z-20 bg-surface-secondary/90 backdrop-blur-md border-line-strong shadow-2xl"
          >
            <Stack md>
              <Row align={LayoutAlign.START} between md>
                <Stack xs>
                  <Row sm>
                    {(() => {
                      const selectedCatMeta = getCategoryMeta(selectedActivity.category, selectedActivity.scope);
                      return (
                        <Badge
                          size={BadgeSize.XS}
                          compact
                          leftIcon={
                            <Icon
                              icon={getCategoryIcon(selectedCatMeta.iconName)}
                              size={IconSize.XS}
                              className={selectedCatMeta.iconColor}
                            />
                          }
                          className={selectedCatMeta.accentColor}
                        >
                          {selectedCatMeta.name}
                        </Badge>
                      );
                    })()}
                    <span className="text-caption">{selectedActivity.timeSlot}</span>
                  </Row>
                  <h4 className="text-body font-bold text-content-primary line-clamp-2">{selectedActivity.title}</h4>
                  {selectedActivity.venueOrPlace && (
                    <Row xs>
                      {selectedActivity.scope === PlanScope.HOME ? (
                        <Icon icon={HomeIcon} size={IconSize.XS} tone={IconTone.WARNING} />
                      ) : (
                        <Icon icon={MapPin} size={IconSize.XS} tone={IconTone.DANGER} />
                      )}
                      <span className="text-body-small text-content-secondary font-medium">
                        {selectedActivity.scope === PlanScope.HOME
                          ? getHomeSpaceDisplay(selectedActivity.venueOrPlace)
                          : selectedActivity.venueOrPlace}
                      </span>
                    </Row>
                  )}
                </Stack>

                <IconButton
                  icon={<Icon icon={X} size={IconSize.MD} />}
                  aria-label="Close activity preview"
                  size={ButtonSize.XS}
                  variant={ButtonVariant.GHOST}
                  onClick={actionClosePreview}
                />
              </Row>

              <Divider tone={DividerTone.DEFAULT} decorative />

              {/* Actions: +1 I'm in (Active) or count badge (Expired), and Google Maps (for non-home) */}
              <Row sm>
                {selectedActivity.isExpired ? (
                  <div
                    className="flex-1 py-2 px-3 rounded-control bg-surface-primary border border-line-subtle text-body-muted select-none"
                    title={`${selectedActivity.plusOnesCount} ${selectedActivity.plusOnesCount === 1 ? 'person joined' : 'people joined'}`}
                  >
                    <Row center sm>
                      <Icon icon={Users} size={IconSize.SM} tone={IconTone.MUTED} />
                      <span>Joined:</span>
                      <span className="font-mono font-semibold text-content-primary">
                        {selectedActivity.plusOnesCount}
                      </span>
                    </Row>
                  </div>
                ) : (
                  <Button
                    variant={selectedActivity.hasPlusOned ? ButtonVariant.SECONDARY : ButtonVariant.PRIMARY}
                    size={ButtonSize.SM}
                    onClick={actionTogglePlusOne(selectedActivity.id)}
                    disabled={!selectedActivity.hasPlusOned && mySlotsUsed >= maxSlots}
                    className="flex-1"
                  >
                    {selectedActivity.hasPlusOned ? (
                      <>
                        <Icon icon={Check} size={IconSize.SM} tone={IconTone.SUCCESS} className="stroke-[2.5]" />
                        <span>I'm in</span>
                        <span className="font-mono text-micro font-bold bg-success-surface border border-success-line text-success-content px-1.5 py-0.5 rounded-full">
                          {selectedActivity.plusOnesCount}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-app-surface text-accent-content text-micro font-extrabold">
                          +1
                        </span>
                        <span>I'm in</span>
                        <span className="font-mono text-micro font-bold bg-app-surface px-1.5 py-0.5 rounded-full text-accent-content">
                          {selectedActivity.plusOnesCount}
                        </span>
                      </>
                    )}
                  </Button>
                )}

                {selectedActivity.scope !== PlanScope.HOME && (
                  <IconButton
                    variant={ButtonVariant.WARNING_SOFT}
                    size={ButtonSize.MD}
                    onClick={actionOpenVenueModal(selectedActivity)}
                    aria-label="View venue details & map"
                    title="View venue details & map"
                    icon={<Icon icon={ExternalLink} size={IconSize.MD} />}
                  />
                )}
              </Row>
            </Stack>
          </Card>
        )}

        {!isFullscreen && (
          <MapInteractionOverlays
            showScrollZoomHint={showScrollZoomHint}
            tipPositionClassName="bottom-8 right-3 hidden sm:flex"
          />
        )}
      </div>
    </Card>
  );
}
