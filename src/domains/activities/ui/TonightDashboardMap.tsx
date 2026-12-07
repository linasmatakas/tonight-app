import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useMapWheelZoom } from '#shared/hooks/ui';
import { useModal, useViewport } from '#shared/store/ui';
import { getMapPreferences, patchMapPreferences } from '#shared/services/storageService';
import {
  ActivityMapMode,
  ButtonSize,
  ButtonVariant,
  CardVariant,
  FeedViewMode,
  IconSize,
  IconTone,
  MapHexCell,
  MapPinItem,
  ModalType,
  PlanScope,
} from '#shared/types';
import { hasValidCoordinates } from '#shared/utils/geo';
import { MapInteractionOverlays, useSelectedCity } from '#domains/places';
import { Button, Card, Icon, Row } from '#shared/ui';
import { cn } from '#shared/utils/classNames';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { buildCrawlRouteLegsSummary, getPinSpotKey, groupCoLocatedPins, PinSpotGroup } from '../utils/mapRendering';
import { renderHexGridLayer, renderPinMarkersLayer } from '../utils/mapLayers';
import { CrawlStopActivity, renderCrawlRouteLayer, renderWalkHaloLayer } from '../utils/mapCrawlLayer';
import { useFeedFilters } from './useFeedFilters';
import { useActivitiesMapView, useActivityActions } from './useActivityActions';
import { useDashboardMapInstance } from './useDashboardMapInstance';
import { useMapDrawerSync } from './useMapDrawerSync';
import { MapHeaderBar } from './MapHeaderBar';
import { MapPinListDrawer } from './MapPinListDrawer';
import { MapPinPreviewCard } from './MapPinPreviewCard';

interface TonightDashboardMapProps {
  onTotalCountChange?: (count: number) => void;
}

export function TonightDashboardMap({ onTotalCountChange }: TonightDashboardMapProps) {
  const { scope, mapBounds: initialUrlBounds, setMapBounds, updateFilters } = useFeedFilters();
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { myTonightActivities, mySlotsUsed, maxSlots } = useTonightItinerary();
  const { runTogglePlusOne } = useActivityActions();
  const openModal = useModal((s) => s.openModal);
  const isMobile = useViewport((s) => s.isMobile);

  const stageContainerRef = useRef<HTMLDivElement>(undefined);
  const markersBySpotRef = useRef<Map<string, L.Marker[]>>(new Map());

  const [selectedPinId, setSelectedPinId] = useState<number>();
  const [selectedPinSnapshot, setSelectedPinSnapshot] = useState<MapPinItem>();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCrawlRoute, setShowCrawlRoute] = useState<boolean>(() => getMapPreferences().showCrawlRoute ?? true);
  const [showWalkHalo, setShowWalkHalo] = useState<boolean>(() => getMapPreferences().showWalkHalo ?? true);

  const actionExitFullscreen = useCallback(() => {
    setIsFullscreen(false);
  }, []);

  const {
    mapContainerRef,
    mapInstanceRef,
    markersLayerRef,
    walkHaloLayerRef,
    crawlLayerRef,
    viewport,
    isViewportPending,
    persistCurrentView,
    zoomMapToHexCell,
  } = useDashboardMapInstance({
    scope,
    selectedCity,
    initialUrlBounds,
    setMapBounds,
    isFullscreen,
    onExitFullscreen: actionExitFullscreen,
  });

  const {
    data: mapData,
    loading,
    isFetching,
    loadError,
    refetch,
  } = useActivitiesMapView(viewport?.bounds, viewport?.zoom);

  useEffect(() => {
    if (mapData) {
      onTotalCountChange?.(mapData.totalCount);
    }
  }, [mapData, onTotalCountChange]);

  const activePins = useMemo(() => (mapData?.mode === ActivityMapMode.PINS ? mapData.pins : []), [mapData]);
  const activePinsRef = useRef(activePins);
  useEffect(() => {
    activePinsRef.current = activePins;
  }, [activePins]);
  const pinSpotGroups = useMemo(() => groupCoLocatedPins(activePins), [activePins]);

  const crawlStops = useMemo<CrawlStopActivity[]>(
    () =>
      myTonightActivities
        .filter((act): act is CrawlStopActivity => act.scope !== PlanScope.HOME && hasValidCoordinates(act))
        .sort((a, b) => (a.slot ?? 99) - (b.slot ?? 99)),
    [myTonightActivities],
  );

  const liveSelectedPin = useMemo(
    () => (selectedPinId !== undefined ? activePins.find((pin) => pin.id === selectedPinId) : undefined),
    [activePins, selectedPinId],
  );
  // Keep preview card alive while nudging/panning, preferring live data when in view
  const selectedPin = liveSelectedPin ?? (selectedPinId !== undefined ? selectedPinSnapshot : undefined);

  const {
    listDrawerRef,
    listScrollRef,
    listItemBySpotRef,
    isListOpen,
    setIsListOpen,
    isListOpenRef,
    listSpotKey,
    setListSpotKey,
    scrollOnHover,
    scrollOnHoverRef,
    highlightedSpotKey,
    setHighlightedSpotKey,
    drawerPins,
    isDrawerVisible,
    scrollListToSpot,
    hoverMapSpot,
    leaveMapSpot,
    actionScrollListDrawer,
    actionToggleScrollOnHover,
    clearDrawerFocus,
    resetDrawer,
  } = useMapDrawerSync({
    mapData,
    pinSpotGroups,
    markersBySpotRef,
    isMobile,
  });

  const { showScrollZoomHint } = useMapWheelZoom({
    containerRef: stageContainerRef,
    mapRef: mapInstanceRef,
    requireModifier: !isFullscreen,
  });

  const crawlRouteLegsSummary = useMemo(() => buildCrawlRouteLegsSummary(crawlStops), [crawlStops]);

  const actionToggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
  };

  const actionToggleCrawlRoute = () => {
    setShowCrawlRoute((prev) => {
      const next = !prev;
      patchMapPreferences({ showCrawlRoute: next });
      return next;
    });
  };

  const actionToggleWalkHalo = () => {
    setShowWalkHalo((prev) => {
      const next = !prev;
      patchMapPreferences({ showWalkHalo: next });
      return next;
    });
  };

  const actionViewUnpinnedInCards = () => {
    persistCurrentView();
    updateFilters({ view: FeedViewMode.GRID, unpinned: true });
  };

  const actionToggleListDrawer = () => {
    if (isListOpen) {
      resetDrawer();
    } else {
      setSelectedPinId(undefined);
      setListSpotKey(undefined);
      setIsListOpen(true);
    }
  };

  const actionShowAllInDrawer = () => {
    setListSpotKey(undefined);
  };

  const actionSelectPinFromDrawer = (pin: MapPinItem) => () => {
    setSelectedPinId(pin.id);
    setSelectedPinSnapshot(pin);
    setHighlightedSpotKey(getPinSpotKey(pin.lat, pin.lng));
  };

  const actionHoverDrawerSpot = (spotKey: string) => () => {
    setHighlightedSpotKey(spotKey);
  };

  const actionLeaveDrawerSpot = () => {
    setHighlightedSpotKey(undefined);
  };

  const actionClosePreview = () => {
    setSelectedPinId(undefined);
    setSelectedPinSnapshot(undefined);
  };

  const actionRetryMap = () => {
    void refetch();
  };

  const actionTogglePlusOne = (actId: number) => async () => {
    await runTogglePlusOne(actId);
  };

  const actionOpenVenueModal = (pin: MapPinItem) => () => {
    openModal(ModalType.VENUE_MAP, {
      venue: pin.venueOrPlace || pin.title,
      city: pin.city ?? '',
      activityTitle: pin.title,
      lat: pin.lat,
      lng: pin.lng,
      address: pin.venueAddress,
      category: pin.category,
      canPlanHere: mySlotsUsed < maxSlots,
    });
  };

  const handleSelectHex = useCallback(
    (cell: MapHexCell) => {
      setSelectedPinId(undefined);
      setSelectedPinSnapshot(undefined);
      clearDrawerFocus();
      zoomMapToHexCell(cell);
    },
    [clearDrawerFocus, zoomMapToHexCell],
  );

  // Render Hex Neon clusters (GRID mode — isolated from pin/drawer state changes)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup || mapData?.mode !== ActivityMapMode.GRID) {
      return;
    }

    layerGroup.clearLayers();
    markersBySpotRef.current.clear();

    renderHexGridLayer({
      map,
      layerGroup,
      cells: mapData.cells,
      onSelectHex: handleSelectHex,
    });
  }, [mapData, handleSelectHex, mapInstanceRef, markersLayerRef]);

  // Render category pins & co-located stacks (PINS mode)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup || mapData?.mode !== ActivityMapMode.PINS) {
      return;
    }

    layerGroup.clearLayers();
    markersBySpotRef.current.clear();

    renderPinMarkersLayer({
      map,
      layerGroup,
      pinSpotGroups,
      markersBySpot: markersBySpotRef.current,
      selectedPinId,
      isListOpen,
      listSpotKey,
      onHoverSpot: hoverMapSpot,
      onLeaveSpot: leaveMapSpot,
      onSelectStack: (group: PinSpotGroup, lngOffset: number) => {
        setSelectedPinId(undefined);
        setHighlightedSpotKey(group.spotKey);
        if (isListOpenRef.current && scrollOnHoverRef.current && listSpotKey === undefined) {
          scrollListToSpot(group.spotKey);
        } else {
          setListSpotKey(group.spotKey);
          setIsListOpen(true);
        }
        mapInstanceRef.current?.panTo([group.lat, group.lng + lngOffset], { animate: true });
      },
      onSelectPin: (pin, spotKey) => {
        setSelectedPinId(pin.id);
        setSelectedPinSnapshot(pin);
        setHighlightedSpotKey(spotKey);
        scrollListToSpot(spotKey);
      },
    });
  }, [
    mapData?.mode,
    pinSpotGroups,
    selectedPinId,
    isListOpen,
    listSpotKey,
    hoverMapSpot,
    leaveMapSpot,
    scrollListToSpot,
    mapInstanceRef,
    markersLayerRef,
    isListOpenRef,
    scrollOnHoverRef,
    setHighlightedSpotKey,
    setIsListOpen,
    setListSpotKey,
  ]);

  // Render 15-minute walk halo (~1.2 km) around the selected physical pin
  useEffect(() => {
    const haloLayer = walkHaloLayerRef.current;
    if (!haloLayer) {
      return;
    }
    renderWalkHaloLayer(haloLayer, selectedPin, showWalkHalo);
  }, [selectedPin, showWalkHalo, walkHaloLayerRef]);

  // Render 3-slot Night Crawl path, zoom-gated leg distances, and selectable stop badges
  useEffect(() => {
    const map = mapInstanceRef.current;
    const crawlLayer = crawlLayerRef.current;
    if (!map || !crawlLayer) {
      return;
    }
    renderCrawlRouteLayer({
      map,
      crawlLayer,
      crawlStops,
      showCrawlRoute,
      getActivePins: () => activePinsRef.current,
      selectedPinId,
      onHoverStop: hoverMapSpot,
      onLeaveStop: leaveMapSpot,
      onSelectStop: (pinSnapshot, spotKey) => {
        setSelectedPinId(pinSnapshot.id);
        setSelectedPinSnapshot(pinSnapshot);
        setHighlightedSpotKey(spotKey);
        scrollListToSpot(spotKey);
      },
    });
  }, [
    crawlStops,
    showCrawlRoute,
    selectedPinId,
    viewport?.zoom,
    hoverMapSpot,
    leaveMapSpot,
    scrollListToSpot,
    mapInstanceRef,
    crawlLayerRef,
    setHighlightedSpotKey,
  ]);

  const canShowListButton = mapData?.mode === ActivityMapMode.PINS && activePins.length > 0;

  return (
    <Card
      variant={CardVariant.SUBTLE}
      className={cn(
        'overflow-hidden border-line-default shadow-2xl',
        isFullscreen && 'fixed inset-0 z-modal flex flex-col rounded-none border-0 bg-surface-primary',
      )}
    >
      <MapHeaderBar
        mapData={mapData}
        hasCrawlStops={crawlStops.length > 0}
        showCrawlRoute={showCrawlRoute}
        crawlRouteLegsSummary={crawlRouteLegsSummary}
        canShowListButton={canShowListButton}
        isDrawerVisible={isDrawerVisible}
        scrollOnHover={scrollOnHover}
        isFullscreen={isFullscreen}
        onViewUnpinned={actionViewUnpinnedInCards}
        onToggleCrawlRoute={actionToggleCrawlRoute}
        onToggleListDrawer={actionToggleListDrawer}
        onToggleScrollOnHover={actionToggleScrollOnHover}
        onToggleFullscreen={actionToggleFullscreen}
      />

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

        {/* Bottom-center live viewport sync / scan indicator (always above list drawer) */}
        {(isViewportPending || loading || isFetching) && !loadError && (
          <div className="pointer-events-none absolute bottom-control-x left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 rounded-full border border-accent-line bg-surface-secondary/90 px-3 py-1 text-body-small font-medium text-content-primary backdrop-blur-md shadow-xl">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                isViewportPending ? 'bg-content-secondary' : 'bg-accent-fill animate-pulse',
              )}
            />
            <span>{isViewportPending ? 'Syncing view...' : 'Scanning area...'}</span>
          </div>
        )}

        {/* Inline spatial load error banner */}
        {loadError && (
          <div className="absolute top-control-x left-control-x right-control-x sm:left-auto sm:max-w-sm z-20 rounded-surface border border-danger-line bg-surface-secondary/95 px-3 py-2 backdrop-blur-md shadow-xl">
            <Row between sm>
              <Row sm className="min-w-0">
                <Icon icon={AlertTriangle} size={IconSize.SM} tone={IconTone.DANGER} />
                <span className="text-body-small text-content-primary truncate">{loadError}</span>
              </Row>
              <Button
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                onClick={actionRetryMap}
                leftIcon={<Icon icon={RotateCcw} size={IconSize.XS} />}
              >
                Retry
              </Button>
            </Row>
          </div>
        )}

        {isDrawerVisible && (
          <MapPinListDrawer
            drawerRef={listDrawerRef}
            scrollRef={listScrollRef}
            itemBySpotRef={listItemBySpotRef}
            drawerPins={drawerPins}
            totalActivePins={activePins.length}
            isFilteredBySpot={listSpotKey !== undefined}
            isFullscreen={isFullscreen}
            highlightedSpotKey={highlightedSpotKey}
            onShowAll={actionShowAllInDrawer}
            onScroll={actionScrollListDrawer}
            onSelectPin={actionSelectPinFromDrawer}
            onHoverSpot={actionHoverDrawerSpot}
            onLeaveSpot={actionLeaveDrawerSpot}
          />
        )}

        {selectedPin && (
          <MapPinPreviewCard
            pin={selectedPin}
            mySlotsUsed={mySlotsUsed}
            maxSlots={maxSlots}
            showWalkHalo={showWalkHalo}
            onClose={actionClosePreview}
            onTogglePlusOne={actionTogglePlusOne}
            onToggleWalkHalo={actionToggleWalkHalo}
            onOpenVenueModal={actionOpenVenueModal}
          />
        )}

        {!isFullscreen && (
          <MapInteractionOverlays
            showScrollZoomHint={showScrollZoomHint}
            tipPositionClassName="bottom-control-x left-control-x hidden sm:flex"
          />
        )}
      </div>
    </Card>
  );
}
