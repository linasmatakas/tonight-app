import L from 'leaflet';
import { Activity, MapPinItem, PlanScope, RoutingSource, WalkingRouteResponse } from '#shared/types';
import { formatRouteLegDistance, haversineDistanceMeters } from '#shared/utils/geo';
import {
  escapeHtmlAttr,
  formatRoutedLegLabel,
  getPinSpotKey,
  MapPaneName,
  WALK_HALO_RADIUS_METERS,
} from './mapRendering';

export type CrawlStopActivity = Activity & { lat: number; lng: number };

/**
 * Renders the 15-minute walking reach around the selected physical pin —
 * preferring a real pedestrian isochrone polygon when available and falling
 * back to a ~1.2 km radius circle while loading or when routing is unavailable.
 */
export function renderWalkHaloLayer(
  haloLayer: L.LayerGroup,
  selectedPin: MapPinItem | undefined,
  showWalkHalo: boolean,
  isochronePolygon?: readonly [number, number][],
): void {
  haloLayer.clearLayers();
  if (!selectedPin || !showWalkHalo || selectedPin.scope === PlanScope.HOME) {
    return;
  }

  if (isochronePolygon && isochronePolygon.length >= 3) {
    L.polygon(isochronePolygon as [number, number][], {
      className: 'tonight-walk-halo',
      interactive: false,
    }).addTo(haloLayer);
    return;
  }

  L.circle([selectedPin.lat, selectedPin.lng], {
    radius: WALK_HALO_RADIUS_METERS,
    className: 'tonight-walk-halo',
    interactive: false,
  }).addTo(haloLayer);
}

export interface RenderCrawlRouteLayerParams {
  map: L.Map;
  crawlLayer: L.LayerGroup;
  crawlStops: readonly CrawlStopActivity[];
  showCrawlRoute: boolean;
  routedPath?: WalkingRouteResponse;
  getActivePins: () => readonly MapPinItem[];
  selectedPinId?: number;
  onHoverStop: (spotKey: string) => void;
  onLeaveStop: (spotKey: string) => void;
  onSelectStop: (pinSnapshot: MapPinItem, spotKey: string) => void;
}

const LEG_PILL_MIN_ZOOM = 11;
const LEG_PILL_MIN_PIXEL_LENGTH = 80;

/**
 * Renders the user's 3-slot Night Crawl path, zoom-gated leg distance pills,
 * hover pane elevation, and selectable numbered stop badges.
 */
export function renderCrawlRouteLayer({
  map,
  crawlLayer,
  crawlStops,
  showCrawlRoute,
  routedPath,
  getActivePins,
  selectedPinId,
  onHoverStop,
  onLeaveStop,
  onSelectStop,
}: RenderCrawlRouteLayerParams): void {
  crawlLayer.clearLayers();

  const routePane = map.getPane(MapPaneName.CRAWL_ROUTE) ?? map.createPane(MapPaneName.CRAWL_ROUTE);
  const stopsPane = map.getPane(MapPaneName.CRAWL_STOPS) ?? map.createPane(MapPaneName.CRAWL_STOPS);
  routePane.style.zIndex = '450';
  stopsPane.style.zIndex = '640';

  if (!showCrawlRoute || crawlStops.length === 0) {
    return;
  }

  let hoverDepth = 0;
  let routeLine: L.Polyline | undefined;
  const legElements: HTMLElement[] = [];

  const setCrawlElevated = (elevated: boolean) => {
    routePane.style.zIndex = elevated ? '660' : '450';
    stopsPane.style.zIndex = elevated ? '670' : '640';
    const lineEl = routeLine?.getElement();
    if (lineEl) {
      lineEl.classList.toggle('tonight-crawl-route--elevated', elevated);
    }
    for (const el of legElements) {
      el.classList.toggle('tonight-crawl-leg-badge--elevated', elevated);
    }
  };

  const handleCrawlEnter = () => {
    hoverDepth += 1;
    setCrawlElevated(true);
  };

  const handleCrawlLeave = () => {
    hoverDepth = Math.max(0, hoverDepth - 1);
    if (hoverDepth === 0) {
      setCrawlElevated(false);
    }
  };

  const hasRoutedGeometry = routedPath?.source === RoutingSource.OPENROUTESERVICE && routedPath.path.length >= 2;
  const fallbackCoords: [number, number][] = crawlStops.map((stop) => [stop.lat, stop.lng]);
  const lineCoords: [number, number][] = hasRoutedGeometry ? routedPath.path : fallbackCoords;

  if (crawlStops.length >= 2) {
    routeLine = L.polyline(lineCoords, {
      pane: MapPaneName.CRAWL_ROUTE,
      className: 'tonight-crawl-route',
      interactive: true,
    }).addTo(crawlLayer);
    routeLine.on('mouseover', handleCrawlEnter);
    routeLine.on('mouseout', handleCrawlLeave);

    const currentZoom = map.getZoom();
    if (currentZoom >= LEG_PILL_MIN_ZOOM) {
      for (let i = 0; i < crawlStops.length - 1; i++) {
        const from = crawlStops[i];
        const to = crawlStops[i + 1];
        const fromPx = map.latLngToContainerPoint([from.lat, from.lng]);
        const toPx = map.latLngToContainerPoint([to.lat, to.lng]);
        const legPixelLength = Math.hypot(toPx.x - fromPx.x, toPx.y - fromPx.y);
        if (legPixelLength < LEG_PILL_MIN_PIXEL_LENGTH) {
          continue;
        }

        const routedLeg = hasRoutedGeometry ? routedPath.legs[i] : undefined;
        const meters =
          routedLeg && routedLeg.distanceMeters > 0 ? routedLeg.distanceMeters : haversineDistanceMeters(from, to);
        const compactDist = meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
        const fromSlot = from.slot ?? i + 1;
        const toSlot = to.slot ?? i + 2;
        const legDetail =
          routedLeg && routedLeg.distanceMeters > 0
            ? formatRoutedLegLabel(routedLeg.distanceMeters, routedLeg.durationSeconds)
            : formatRouteLegDistance(meters);
        const legTitle = escapeHtmlAttr(`Slot ${fromSlot} → ${toSlot}: ${legDetail}`);
        const [midLat, midLng] = routedLeg ? routedLeg.midpoint : [(from.lat + to.lat) / 2, (from.lng + to.lng) / 2];

        const legIcon = L.divIcon({
          className: 'tonight-crawl-leg-host',
          html: `<div class="tonight-crawl-leg-badge" title="${legTitle}">${compactDist}</div>`,
          iconSize: [52, 20],
          iconAnchor: [26, 10],
        });

        const legMarker = L.marker([midLat, midLng], {
          pane: MapPaneName.CRAWL_STOPS,
          icon: legIcon,
          zIndexOffset: 2400 + i,
        }).addTo(crawlLayer);

        const legRoot = legMarker.getElement()?.querySelector('.tonight-crawl-leg-badge');
        if (legRoot instanceof HTMLElement) {
          legElements.push(legRoot);
        }

        legMarker.on('mouseover', handleCrawlEnter);
        legMarker.on('mouseout', handleCrawlLeave);
      }
    }
  }

  crawlStops.forEach((stop, index) => {
    const slotNumber = stop.slot ?? index + 1;
    const isSelected = selectedPinId === stop.id;
    const spotKey = getPinSpotKey(stop.lat, stop.lng);
    const stopTitle = escapeHtmlAttr(`Slot ${slotNumber}: ${stop.title}${stop.timeSlot ? ` (${stop.timeSlot})` : ''}`);
    const stopIcon = L.divIcon({
      className: 'tonight-crawl-stop-host',
      html: `<div class="tonight-crawl-stop-badge${isSelected ? ' tonight-crawl-stop-badge--selected' : ''}" title="${stopTitle}">${slotNumber}</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const stopMarker = L.marker([stop.lat, stop.lng], {
      pane: MapPaneName.CRAWL_STOPS,
      icon: stopIcon,
      zIndexOffset: 2500 + slotNumber,
    }).addTo(crawlLayer);

    stopMarker.on('mouseover', () => {
      handleCrawlEnter();
      onHoverStop(spotKey);
    });

    stopMarker.on('mouseout', () => {
      handleCrawlLeave();
      onLeaveStop(spotKey);
    });

    stopMarker.on('click', () => {
      const matchingPin = getActivePins().find((p) => p.id === stop.id);
      const pinSnapshot: MapPinItem = matchingPin ?? {
        id: stop.id,
        title: stop.title,
        category: stop.category,
        lat: stop.lat,
        lng: stop.lng,
        venueOrPlace: stop.venueOrPlace,
        venueAddress: stop.venueAddress,
        city: stop.city,
        scope: stop.scope,
        timeSlot: stop.timeSlot,
        vibe: stop.vibe,
        plusOnesCount: stop.plusOnesCount,
        hasPlusOned: true,
        isAuthor: stop.isAuthor,
        anonymousAuthor: stop.anonymousAuthor,
        createdAt: stop.createdAt,
        date: stop.date,
        isExpired: stop.isExpired,
      };
      onSelectStop(pinSnapshot, spotKey);
      map.panTo([stop.lat, stop.lng], { animate: true });
    });
  });
}
