import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { useFilters, useModal, useToast, useMapWheelZoom } from '#shared/hooks';
import {
  useActivities,
  ActivityMutationErrorCode,
} from '../store/useActivities';
import { Activity, AuthPromptReason, ModalType, ScopeFilter, PlanScope, ToastVariant, ALL_FILTER, CategoryFilter, SelectableItemVariant, BadgeVariant, BadgeSize, ButtonVariant, ButtonSize, CardVariant, DividerTone, DotSize, DotTone, LayoutAlign, IconSize, IconTone } from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { CATEGORIES } from '#shared/data/categories';
import { CITY_COORDINATES, findMatchingVenue } from '#shared/data/venues';
import { createNocturnalMap } from '#shared/utils/maps';
import { MapInteractionOverlays } from '#domains/places';
import { Badge, Button, Card, Divider, Dot, SelectableGroup, IconButton, Stack, Row, Icon } from '#shared/ui';
import { MapPin, ExternalLink, Check, Compass, Home as HomeIcon, X, Users } from 'lucide-react';

interface TonightDashboardMapProps {
  activities: Activity[];
  onSwitchToCards?: () => void;
}

export function TonightDashboardMap({ activities }: TonightDashboardMapProps) {
  const { scope, selectedCity } = useFilters();
  const { togglePlusOne, mySlotsUsed, maxSlots } = useActivities();
  const { openModal } = useModal();
  const { triggerToast } = useToast();

  const mapContainerRef = useRef<HTMLDivElement>(undefined);
  const mapInstanceRef = useRef<L.Map>(undefined);
  const markersLayerRef = useRef<L.LayerGroup>(undefined);

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<CategoryFilter>(ALL_FILTER);
  const [selectedActivity, setSelectedActivity] = useState<Activity>();
  const [showHomeTray, setShowHomeTray] = useState<boolean>(scope === ScopeFilter.HOME);

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: mapContainerRef,
    mapRef: mapInstanceRef,
  });

  const actionChangeCategoryFilter = (cat: CategoryFilter) => {
    setActiveCategoryFilter(cat);
  };

  const actionToggleHomeTray = () => {
    setShowHomeTray((prev) => !prev);
  };

  const actionClosePreview = () => {
    setSelectedActivity(undefined);
  };

  const actionTogglePlusOne = (actId: number) => async () => {
    const res = await togglePlusOne(actId);
    if (res.ok) {
      if (res.joined) {
        triggerToast('Doing this too! 🔥', 'Locked into your tonight itinerary.', ToastVariant.SUCCESS);
      } else {
        triggerToast('Left plan', 'You freed up a slot in your tonight itinerary.', ToastVariant.INFO);
      }
      return;
    }

    if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
      openModal(ModalType.AUTH, AuthPromptReason.PLUS_ONE);
      triggerToast('Registration Required 🛡️', res.error, ToastVariant.WARNING);
    } else if (res.code === ActivityMutationErrorCode.PLAN_EXPIRED) {
      triggerToast('Plan Closed', res.error, ToastVariant.WARNING);
    } else if (res.code === ActivityMutationErrorCode.SLOTS_FULL) {
      triggerToast('All 3 tonight slots full!', res.error, ToastVariant.WARNING);
    } else {
      triggerToast('Could not update plan', res.error, ToastVariant.ERROR);
    }
  };

  const actionOpenVenueModal = (act: Activity) => () => {
    openModal(ModalType.VENUE_MAP, {
      venue: act.venueOrPlace || act.title,
      city: act.city,
      activityTitle: act.title,
      lat: act.lat,
      lng: act.lng,
      address: act.venueAddress,
      category: act.category,
      canPlanHere: mySlotsUsed < maxSlots,
    });
  };

  useEffect(() => {
    if (scope === ScopeFilter.HOME) {
      setShowHomeTray(true);
    }
  }, [scope]);

  // City center - dynamic from selected city coordinates or curated fallback
  const cityCenter = (selectedCity.lat && selectedCity.lng)
    ? { lat: selectedCity.lat, lng: selectedCity.lng, zoom: 12 }
    : (CITY_COORDINATES[selectedCity.city] || { lat: 40.7128, lng: -74.006, zoom: 12 });

  // Physical Map Pins: Exclude ANY at-home plan (Home has no actual location on the map)
  const mappableActivities = activities.filter((act) => {
    if (act.scope === PlanScope.HOME) {return false;}

    const isCity =
      scope === ScopeFilter.WORLDWIDE ||
      act.city.toLowerCase() === selectedCity.city.toLowerCase() ||
      selectedCity.city.toLowerCase() === ALL_FILTER;
    if (!isCity) {return false;}
    if (activeCategoryFilter !== ALL_FILTER) {
      return act.category === activeCategoryFilter;
    }
    return true;
  });

  // At-Home plans (Staying in, no travel or coordinates required)
  const atHomeActivities = activities.filter((act) => {
    if (act.scope !== PlanScope.HOME) {return false;}
    if (activeCategoryFilter !== ALL_FILTER) {
      return act.category === activeCategoryFilter;
    }
    return true;
  });

  // Assign deterministic coordinates to activities if not explicitly provided
  const getCoordinatesForActivity = useCallback((act: Activity, index: number): [number, number] => {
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
  }, [cityCenter.lat, cityCenter.lng]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) {return;}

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


  // Render markers ONLY for mappable physical activities (NEVER for Home)
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) {return;}

    const markersGroup = markersLayerRef.current;
    markersGroup.clearLayers();

    mappableActivities.forEach((act, idx) => {
      const [mLat, mLng] = getCoordinatesForActivity(act, idx);
      const catMeta = CATEGORIES[act.category];
      const isDoing = act.hasPlusOned;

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
  }, [mappableActivities, selectedActivity, getCoordinatesForActivity]);

  return (
    <Card variant={CardVariant.SUBTLE} className="overflow-hidden border-line-default shadow-2xl">
      {/* Category Filter Pills on Map Top */}
      <div className="p-3 sm:p-card bg-surface-secondary border-b border-line-subtle flex flex-wrap items-center justify-between gap-2 z-10 relative">
        <Row wrap sm>
          <Icon icon={Compass} size={IconSize.MD} tone={IconTone.ACCENT} />
          <h3 className="text-body-small sm:text-body font-bold text-content-primary">
            Tonight Map • <span className="text-accent-content">{selectedCity.displayName}</span>
          </h3>
          <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
            {mappableActivities.length} venue pins
          </Badge>

          {/* At Home pill indicator (never on map) */}
          {atHomeActivities.length > 0 && (
            <Badge
              variant={showHomeTray ? BadgeVariant.WARNING : BadgeVariant.DEFAULT}
              size={BadgeSize.XS}
              leftIcon={<Icon icon={HomeIcon} size={IconSize.XS} tone={IconTone.WARNING} />}
              onClick={actionToggleHomeTray}
              className="hover:border-warning-line"
              title="At Home activities don't have physical coordinates on the map"
            >
              {atHomeActivities.length} at home (no map pin)
            </Badge>
          )}
        </Row>

        {/* Quick Category Filter Bar via SelectableGroup */}
        <SelectableGroup<CategoryFilter>
          variant={SelectableItemVariant.CHIP}
          options={[
            {
              value: ALL_FILTER,
              label: 'All Categories',
            },
            ...Object.values(CATEGORIES).map((c) => ({
              value: c.id,
              icon: <span>{c.emoji}</span>,
              label: c.name.split(' ')[0],
              accentColor: `${c.accentColor} font-semibold ring-1 ring-line-strong`,
            })),
          ]}
          value={activeCategoryFilter}
          onChange={actionChangeCategoryFilter}
          gridClassName="flex items-center gap-1.5 overflow-x-auto scrollbar-hidden max-w-full pb-1 sm:pb-0"
        />
      </div>

      {/* Main Leaflet Map Stage */}
      <div className="relative w-full h-[420px] sm:h-[480px]">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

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
                    <Badge variant={BadgeVariant.WARNING} size={BadgeSize.XS} compact>
                      {CATEGORIES[selectedActivity.category]?.emoji} {CATEGORIES[selectedActivity.category]?.name}
                    </Badge>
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

              {selectedActivity.description && (
                <p className="text-body-muted line-clamp-2">{selectedActivity.description}</p>
              )}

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
                      <span className="font-mono font-semibold text-content-primary">{selectedActivity.plusOnesCount}</span>
                    </Row>
                  </div>
                ) : (
                  <Button
                    variant={selectedActivity.hasPlusOned ? ButtonVariant.SECONDARY : ButtonVariant.GRADIENT}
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
                        <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white/25 text-white text-micro font-extrabold">+1</span>
                        <span>I'm in</span>
                        <span className="font-mono text-micro font-bold bg-white/25 px-1.5 py-0.5 rounded-full">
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

        {/* Legend / Quick Add helper pill on top-left */}
        <div className="absolute top-4 left-4 z-10 pointer-events-none hidden sm:block bg-surface-primary/90 backdrop-blur-md px-3 py-1.5 rounded-control border border-line-subtle text-micro text-content-secondary">
          <Row sm>
            <Dot size={DotSize.SM} tone={DotTone.ACCENT} pulse />
            <span>Click any pin to inspect or +1 the plan</span>
          </Row>
        </div>

        <MapInteractionOverlays
          showScrollZoomHint={showScrollZoomHint}
          tipPositionClassName="bottom-3 right-3 hidden sm:flex"
        />
      </div>
    </Card>
  );
}
