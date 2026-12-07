import React from 'react';
import { Compass, Hexagon, List, LocateFixed, Maximize2, Minimize2, Route, X } from 'lucide-react';
import {
  ActivityMapMode,
  ButtonSize,
  ButtonVariant,
  GetActivitiesMapResponse,
  IconSize,
  IconTone,
} from '#shared/types';
import { Button, Icon, IconButton, Row } from '#shared/ui';

export interface MapHeaderBarProps {
  mapData?: GetActivitiesMapResponse;
  hasCrawlStops: boolean;
  showCrawlRoute: boolean;
  crawlRouteLegsSummary?: string;
  canShowListButton: boolean;
  isDrawerVisible: boolean;
  scrollOnHover: boolean;
  isFullscreen: boolean;
  onViewUnpinned: () => void;
  onToggleCrawlRoute: () => void;
  onToggleListDrawer: () => void;
  onToggleScrollOnHover: () => void;
  onToggleFullscreen: () => void;
}

/**
 * Lean single-line map header displaying viewport plan/pin counts, clickable
 * unpinned shortcut, and compact map view controls.
 */
export function MapHeaderBar({
  mapData,
  hasCrawlStops,
  showCrawlRoute,
  crawlRouteLegsSummary,
  canShowListButton,
  isDrawerVisible,
  scrollOnHover,
  isFullscreen,
  onViewUnpinned,
  onToggleCrawlRoute,
  onToggleListDrawer,
  onToggleScrollOnHover,
  onToggleFullscreen,
}: MapHeaderBarProps): React.ReactElement {
  const isGridMode = mapData?.mode === ActivityMapMode.GRID;

  return (
    <div className="p-3 sm:p-card bg-surface-secondary border-b border-line-subtle flex items-center justify-between gap-2 z-10 relative shrink-0">
      <Row sm className="min-w-0 flex-1">
        <Icon icon={isGridMode ? Hexagon : Compass} size={IconSize.MD} tone={IconTone.ACCENT} className="shrink-0" />

        {mapData ? (
          <h3
            className="truncate text-body-small sm:text-body font-bold text-content-primary"
            title={`${isGridMode ? `${mapData.totalInBounds} plans in view` : `${mapData.pins.length} pins in view`}${mapData.unpinnedCount > 0 ? ` · ${mapData.unpinnedCount} unpinned` : ''}`}
          >
            {isGridMode ? <>{mapData.totalInBounds} plans in view</> : <>{mapData.pins.length} pins in view</>}
            {mapData.unpinnedCount > 0 && (
              <>
                <span className="font-normal text-content-muted text-body-small"> · </span>
                <button
                  type="button"
                  onClick={onViewUnpinned}
                  title="View plans without map pins in Cards"
                  className="font-normal text-content-muted text-body-small hover:text-accent-content hover:underline cursor-pointer focus-ring rounded-compact"
                >
                  {mapData.unpinnedCount} unpinned
                </button>
              </>
            )}
          </h3>
        ) : (
          <h3 className="truncate text-body-small sm:text-body font-bold text-content-muted">Loading area...</h3>
        )}
      </Row>

      <Row xs className="shrink-0">
        {hasCrawlStops && (
          <IconButton
            variant={showCrawlRoute ? ButtonVariant.ACCENT_SECONDARY : ButtonVariant.SECONDARY}
            size={ButtonSize.XS}
            onClick={onToggleCrawlRoute}
            aria-label={showCrawlRoute ? 'Hide your Night Crawl route' : 'Show your Night Crawl route'}
            aria-pressed={showCrawlRoute}
            title={`Your Night Crawl route: ${showCrawlRoute ? 'ON' : 'OFF'}${crawlRouteLegsSummary ? ` · ${crawlRouteLegsSummary}` : ''}`}
            icon={<Icon icon={Route} size={IconSize.SM} />}
          />
        )}

        {canShowListButton && (
          <Button
            variant={isDrawerVisible ? ButtonVariant.PRIMARY : ButtonVariant.SECONDARY}
            size={ButtonSize.XS}
            onClick={onToggleListDrawer}
            leftIcon={<Icon icon={isDrawerVisible ? X : List} size={IconSize.XS} />}
          >
            List
          </Button>
        )}

        {isDrawerVisible && (
          <IconButton
            variant={scrollOnHover ? ButtonVariant.PRIMARY : ButtonVariant.SECONDARY}
            size={ButtonSize.XS}
            onClick={onToggleScrollOnHover}
            aria-label={scrollOnHover ? 'Disable scroll list on map hover' : 'Enable scroll list on map hover'}
            aria-pressed={scrollOnHover}
            title={scrollOnHover ? 'Scroll list on hover: ON' : 'Scroll list on hover: OFF'}
            icon={<Icon icon={LocateFixed} size={IconSize.SM} />}
          />
        )}

        <IconButton
          variant={ButtonVariant.SECONDARY}
          size={ButtonSize.XS}
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen map' : 'Open fullscreen map'}
          title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen map'}
          icon={<Icon icon={isFullscreen ? Minimize2 : Maximize2} size={IconSize.SM} />}
        />
      </Row>
    </div>
  );
}
