import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { CITY_COORDINATES } from '#shared/data/venues';
import {
  ButtonSize,
  ButtonVariant,
  IconSize,
  RoutingSource,
  type CityOption,
  type WalkingRouteResponse,
} from '#shared/types';
import { Icon, IconButton } from '#shared/ui';
import { useBodyScrollLock } from '#shared/hooks/ui';
import { formatRouteLegDistance, hasValidCoordinates } from '#shared/utils/geo';
import { useWalkingRoute } from '../state/useMapRouting';
import {
  computeStaticMapViewport,
  computeStopsDistanceMeters,
  type StaticMapStopInput,
} from '../utils/staticMapProjection';

const THUMB_LOGICAL_SIZE_PX = 76;
const EXPANDED_LOGICAL_SIZE_PX = 400;
const TILE_SIZE_PX = 256;
const DEFAULT_FALLBACK_COORDS = { lat: 54.6872, lng: 25.2797 };

function buildHexPolygonPoints(size: number, inset: number): string {
  const cx = size / 2;
  const rx = size * 0.433 - inset;
  const topY = inset;
  const upperY = size * 0.25 + inset * 0.5;
  const lowerY = size * 0.75 - inset * 0.5;
  const bottomY = size - inset;
  return [
    `${cx.toFixed(1)},${topY.toFixed(1)}`,
    `${(cx + rx).toFixed(1)},${upperY.toFixed(1)}`,
    `${(cx + rx).toFixed(1)},${lowerY.toFixed(1)}`,
    `${cx.toFixed(1)},${bottomY.toFixed(1)}`,
    `${(cx - rx).toFixed(1)},${lowerY.toFixed(1)}`,
    `${(cx - rx).toFixed(1)},${upperY.toFixed(1)}`,
  ].join(' ');
}

const THUMB_HEX_POINTS = buildHexPolygonPoints(THUMB_LOGICAL_SIZE_PX, 1.5);
const EXPANDED_HEX_POINTS = buildHexPolygonPoints(EXPANDED_LOGICAL_SIZE_PX, 2.5);

export interface HexItineraryMinimapProps {
  pinnedStops: readonly StaticMapStopInput[];
  selectedCity: CityOption;
}

interface HexMapCanvasProps {
  logicalSize: number;
  hexPoints: string;
  pinnedStops: readonly StaticMapStopInput[];
  fallbackCenter: { lat: number; lng: number };
  isActive: boolean;
  showLabels?: boolean;
  walkingRoute?: WalkingRouteResponse;
}

const HexMapCanvas: React.FC<HexMapCanvasProps> = ({
  logicalSize,
  hexPoints,
  pinnedStops,
  fallbackCenter,
  isActive,
  showLabels = false,
  walkingRoute,
}) => {
  const viewport = useMemo(
    () => computeStaticMapViewport(pinnedStops, fallbackCenter, logicalSize, walkingRoute?.path),
    [pinnedStops, fallbackCenter, logicalSize, walkingRoute?.path],
  );

  const tileScalePct = (TILE_SIZE_PX / logicalSize) * 100;
  const hasRealStreetRoute =
    walkingRoute?.source === RoutingSource.OPENROUTESERVICE && viewport.projectedRoutePoints.length >= 2;
  const routePolylinePoints = (
    viewport.projectedRoutePoints.length >= 2 ? viewport.projectedRoutePoints : viewport.projectedStops
  )
    .map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`)
    .join(' ');
  const pinRadius = showLabels ? 13 : 7.5;
  const pinFontSize = showLabels ? 12 : 8.5;

  return (
    <div className="relative h-full w-full overflow-hidden bg-surface-secondary hex-minimap-clip">
      <div
        className={`pointer-events-none absolute inset-0 nocturnal-static-tiles transition-opacity duration-300 ${
          isActive ? 'opacity-100' : 'opacity-40 grayscale'
        }`}
      >
        {viewport.tiles.map((tile) => (
          <img
            key={tile.key}
            src={tile.url}
            alt=""
            aria-hidden="true"
            loading={showLabels ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
            className="pointer-events-none absolute max-w-none select-none"
            style={{
              left: `${(tile.left / logicalSize) * 100}%`,
              top: `${(tile.top / logicalSize) * 100}%`,
              width: `${tileScalePct}%`,
              height: `${tileScalePct}%`,
            }}
          />
        ))}
      </div>

      {/* Subtle nocturnal vignette so numbered pins stay legible over bright street intersections */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isActive
            ? 'radial-gradient(circle at 50% 50%, transparent 40%, color-mix(in srgb, var(--color-app-surface) 55%, transparent) 100%)'
            : 'color-mix(in srgb, var(--color-app-surface) 52%, transparent)',
        }}
      />

      {/* Route polyline, numbered stop markers, optional labels, and crisp hex outline */}
      <svg
        viewBox={`0 0 ${logicalSize} ${logicalSize}`}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {viewport.projectedStops.length >= 2 ? (
          <polyline
            points={routePolylinePoints}
            fill="none"
            stroke="var(--color-accent-fill)"
            strokeWidth={showLabels ? (hasRealStreetRoute ? '3.5' : '3') : '2'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={hasRealStreetRoute ? undefined : showLabels ? '7 5' : '3.5 2.5'}
          />
        ) : undefined}

        {viewport.projectedStops.map((stop) => {
          const shortTitle = stop.title.length > 22 ? `${stop.title.slice(0, 21)}…` : stop.title;
          return (
            <g key={stop.slot} transform={`translate(${stop.x.toFixed(1)}, ${stop.y.toFixed(1)})`}>
              <circle
                r={pinRadius}
                fill="var(--color-surface-primary)"
                stroke="var(--color-accent-secondary-fill)"
                strokeWidth={showLabels ? '2.5' : '1.75'}
              />
              <text
                y="0.5"
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--color-content-primary)"
                fontSize={pinFontSize}
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {stop.slot}
              </text>
              {showLabels ? (
                <text
                  y={pinRadius + 13}
                  textAnchor="middle"
                  fill="var(--color-content-primary)"
                  stroke="var(--color-app-surface)"
                  strokeWidth="3.5"
                  paintOrder="stroke"
                  fontSize="11"
                  fontWeight="600"
                >
                  {shortTitle}
                </text>
              ) : undefined}
            </g>
          );
        })}

        <polygon
          points={hexPoints}
          fill="none"
          stroke={isActive ? 'var(--color-accent-fill)' : 'var(--color-line-default)'}
          strokeWidth={showLabels ? '3' : isActive ? '2.25' : '1.5'}
        />
      </svg>
    </div>
  );
};

/**
 * Compact fixed-size hex minimap displaying real OpenStreetMap nocturnal tiles.
 * - Inactive (0 pinned stops): dimmed selected-city preview, non-interactive, reserves space to prevent CLS.
 * - Active (>=1 pinned stops): auto-fitted to stops with numbered 1->2->3 pins; clicking enlarges the static hex in place.
 */
export const HexItineraryMinimap: React.FC<HexItineraryMinimapProps> = ({ pinnedStops, selectedCity }) => {
  const isActive = pinnedStops.length > 0;
  const [isExpanded, setIsExpanded] = useState(false);

  const fallbackCenter = useMemo(() => {
    if (hasValidCoordinates(selectedCity)) {
      return { lat: selectedCity.lat, lng: selectedCity.lng };
    }
    const match = Object.entries(CITY_COORDINATES).find(
      ([name]) => name.toLowerCase() === selectedCity.city.trim().toLowerCase(),
    );
    return match ? { lat: match[1].lat, lng: match[1].lng } : DEFAULT_FALLBACK_COORDS;
  }, [selectedCity]);

  const summaryDistance = useMemo(() => computeStopsDistanceMeters(pinnedStops), [pinnedStops]);

  useBodyScrollLock(isExpanded);

  // Lazy pedestrian street routing: only calculated when the enlarged hex is opened
  const { data: walkingRoute, isFetching: isFetchingRoute } = useWalkingRoute(
    pinnedStops,
    isExpanded && pinnedStops.length >= 2,
  );

  const expandedSummary = useMemo(() => {
    if (pinnedStops.length < 2) {
      return '';
    }
    if (walkingRoute && walkingRoute.legs.length > 0) {
      const totalMeters = walkingRoute.legs.reduce((sum, leg) => sum + leg.distanceMeters, 0);
      const totalSeconds = walkingRoute.legs.reduce((sum, leg) => sum + leg.durationSeconds, 0);
      const distStr =
        totalMeters < 1000 ? `${Math.round(totalMeters / 10) * 10} m` : `${(totalMeters / 1000).toFixed(1)} km`;
      const mins = Math.max(1, Math.round(totalSeconds / 60));
      return walkingRoute.source === RoutingSource.OPENROUTESERVICE
        ? ` · ${distStr} (${mins} min walk)`
        : ` · ${formatRouteLegDistance(totalMeters)}`;
    }
    if (isFetchingRoute) {
      return ' · Calculating walk…';
    }
    return summaryDistance > 0 ? ` · ${formatRouteLegDistance(summaryDistance)}` : '';
  }, [pinnedStops.length, walkingRoute, isFetchingRoute, summaryDistance]);

  useEffect(() => {
    if (!isActive && isExpanded) {
      setIsExpanded(false);
    }
  }, [isActive, isExpanded]);

  useEffect(() => {
    if (!isExpanded) {
      return undefined;
    }
    const listenKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', listenKeyDown);
    return () => window.removeEventListener('keydown', listenKeyDown);
  }, [isExpanded]);

  const stopLabel = `${pinnedStops.length} ${pinnedStops.length === 1 ? 'stop' : 'stops'}`;
  const distLabel =
    pinnedStops.length >= 2 && summaryDistance > 0 ? ` · ${formatRouteLegDistance(summaryDistance)}` : '';
  const tooltipText = isActive
    ? `${stopLabel}${distLabel} — Click to enlarge hex map`
    : `${selectedCity.city} — Add a pinned plan to activate Night Crawl map`;

  const actionOpenExpanded = () => {
    setIsExpanded(true);
  };

  const actionCloseExpanded = () => {
    setIsExpanded(false);
  };

  if (!isActive) {
    return (
      <div aria-hidden="true" title={tooltipText} className="relative h-16 w-16 shrink-0 sm:h-[76px] sm:w-[76px]">
        <HexMapCanvas
          logicalSize={THUMB_LOGICAL_SIZE_PX}
          hexPoints={THUMB_HEX_POINTS}
          pinnedStops={pinnedStops}
          fallbackCenter={fallbackCenter}
          isActive={false}
        />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={actionOpenExpanded}
        title={tooltipText}
        aria-label={tooltipText}
        className="group relative h-16 w-16 shrink-0 cursor-pointer rounded-full focus-ring transition-transform duration-200 hover:scale-105 neon-art-glow sm:h-[76px] sm:w-[76px]"
      >
        <HexMapCanvas
          logicalSize={THUMB_LOGICAL_SIZE_PX}
          hexPoints={THUMB_HEX_POINTS}
          pinnedStops={pinnedStops}
          fallbackCenter={fallbackCenter}
          isActive
        />
      </button>

      {isExpanded && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Tonight Itinerary Hex Map"
              className="fixed inset-0 z-modal flex flex-col items-center justify-center p-4"
            >
              <button
                type="button"
                aria-label="Close hex map preview"
                onClick={actionCloseExpanded}
                className="fixed inset-0 cursor-default bg-overlay-backdrop/80 backdrop-blur-sm"
              />

              <div className="relative z-10 flex flex-col items-center gap-3">
                <div className="absolute -top-2 -right-2 z-10">
                  <IconButton
                    variant={ButtonVariant.SECONDARY}
                    size={ButtonSize.SM}
                    onClick={actionCloseExpanded}
                    aria-label="Close hex map preview"
                    icon={<Icon icon={X} size={IconSize.SM} />}
                  />
                </div>

                <div className="h-[min(82vw,400px)] w-[min(82vw,400px)] neon-art-glow">
                  <HexMapCanvas
                    logicalSize={EXPANDED_LOGICAL_SIZE_PX}
                    hexPoints={EXPANDED_HEX_POINTS}
                    pinnedStops={pinnedStops}
                    fallbackCenter={fallbackCenter}
                    isActive
                    showLabels
                    walkingRoute={walkingRoute}
                  />
                </div>

                <div className="rounded-pill border border-line-default bg-surface-primary px-4 py-1.5 text-body-small font-medium text-content-primary">
                  <span>{stopLabel}</span>
                  {expandedSummary ? <span className="text-content-muted">{expandedSummary}</span> : undefined}
                </div>
              </div>
            </div>,
            document.body,
          )
        : undefined}
    </>
  );
};
