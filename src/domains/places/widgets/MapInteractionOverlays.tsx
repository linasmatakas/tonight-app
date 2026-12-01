import React from 'react';
import { cn } from '#shared/utils/classNames';

export interface MapInteractionOverlaysProps {
  showScrollZoomHint: boolean;
  tipPositionClassName?: string;
  leadingTip?: string;
}

/**
 * Shared scroll-zoom hint overlay and corner shortcut pill rendered above Leaflet maps.
 */
export function MapInteractionOverlays({
  showScrollZoomHint,
  tipPositionClassName = 'bottom-3 left-3',
  leadingTip,
}: MapInteractionOverlaysProps): React.ReactElement {
  return (
    <>
      {/* Zoom hint overlay when scrolling without Shift */}
      <div
        className={cn(
          'absolute inset-0 z-20 pointer-events-none flex items-center justify-center bg-modal-overlay backdrop-blur-[1px] transition-opacity duration-panel ease-decelerate',
          showScrollZoomHint ? 'opacity-100' : 'opacity-0',
        )}
      >
        <div className="bg-surface-secondary border border-line-strong text-content-primary px-3.5 py-1.5 rounded-control text-body-small font-medium shadow-2xl flex items-center gap-2">
          <span>
            Use{' '}
            <kbd className="px-1.5 py-0.5 rounded-compact bg-surface-tertiary border border-line-strong text-micro font-mono text-warning-content">
              ⇧ Shift
            </kbd>{' '}
            + scroll to zoom map
          </span>
        </div>
      </div>

      {/* Corner keyboard shortcut hint */}
      <div
        className={cn(
          'absolute z-10 bg-surface-primary border border-line-subtle px-2.5 py-1 rounded-compact text-micro text-content-secondary pointer-events-none flex items-center gap-2',
          tipPositionClassName,
        )}
      >
        {leadingTip && (
          <>
            <span>{leadingTip}</span>
            <span className="text-line-strong">•</span>
          </>
        )}
        <span className="text-content-muted">
          Hold{' '}
          <kbd className="px-1 py-0.5 rounded-compact bg-surface-secondary border border-line-default text-micro font-mono text-warning-content">
            ⇧ Shift
          </kbd>{' '}
          + scroll to zoom
        </span>
      </div>
    </>
  );
}
