import React, { useState } from 'react';
import { Keyboard, X } from 'lucide-react';
import { getMapPreferences, patchMapPreferences } from '#shared/services/storageService';
import { ButtonSize, ButtonVariant, IconSize } from '#shared/types';
import { Icon, IconButton } from '#shared/ui';
import { cn } from '#shared/utils/classNames';

export interface MapInteractionOverlaysProps {
  showScrollZoomHint: boolean;
  tipPositionClassName?: string;
  leadingTip?: string;
}

function getZoomModifierLabel(): string {
  if (typeof navigator === 'undefined') {
    return 'Ctrl';
  }
  return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? '⌘' : 'Ctrl';
}

/**
 * Shared scroll-zoom hint overlay and dismissible corner shortcut pill rendered above Leaflet maps.
 */
export function MapInteractionOverlays({
  showScrollZoomHint,
  tipPositionClassName = 'bottom-control-x left-control-x',
  leadingTip,
}: MapInteractionOverlaysProps): React.ReactElement {
  const [isHintHidden, setIsHintHidden] = useState<boolean>(() => getMapPreferences().hideControlsHint ?? false);
  const zoomModifier = getZoomModifierLabel();

  const actionStopMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const actionDismissHint = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsHintHidden(true);
    patchMapPreferences({ hideControlsHint: true });
  };

  const actionReopenHint = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsHintHidden(false);
    patchMapPreferences({ hideControlsHint: false });
  };

  return (
    <>
      {/* Zoom hint overlay when scrolling without modifier */}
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
              {zoomModifier}
            </kbd>{' '}
            + scroll to zoom map
          </span>
        </div>
      </div>

      {/* Corner keyboard shortcut hint or compact transparent reopen button */}
      {isHintHidden ? (
        <IconButton
          variant={ButtonVariant.GHOST}
          size={ButtonSize.XS}
          onClick={actionReopenHint}
          onMouseDown={actionStopMouseDown}
          aria-label="Show map controls"
          title="Show map controls"
          icon={<Icon icon={Keyboard} size={IconSize.XS} />}
          className={cn(
            'absolute z-10 border border-line-subtle/70 bg-surface-primary/45 backdrop-blur-sm hover:border-line-default hover:bg-surface-secondary/85',
            tipPositionClassName,
          )}
        />
      ) : (
        <div
          className={cn(
            'absolute z-10 bg-surface-primary border border-line-subtle pl-2.5 pr-1.5 py-1.5 rounded-compact text-micro text-content-secondary pointer-events-none flex items-start gap-2',
            tipPositionClassName,
          )}
        >
          <div className="flex flex-col gap-1">
            {leadingTip && <span>{leadingTip}</span>}
            <span className="text-content-muted">
              <kbd className="px-1 py-0.5 rounded-compact bg-surface-secondary border border-line-default text-micro font-mono text-warning-content">
                {zoomModifier}
              </kbd>{' '}
              + scroll to zoom
            </span>
            <span className="text-content-muted">
              <kbd className="px-1 py-0.5 rounded-compact bg-surface-secondary border border-line-default text-micro font-mono text-warning-content">
                ⇧ Shift
              </kbd>{' '}
              + drag to zoom area
            </span>
          </div>

          <IconButton
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            onClick={actionDismissHint}
            onMouseDown={actionStopMouseDown}
            aria-label="Hide map controls hint"
            title="Hide map controls hint"
            icon={<Icon icon={X} size={IconSize.XS} />}
            className="pointer-events-auto -mt-1 -mr-0.5 h-5 w-5 p-0.5"
          />
        </div>
      )}
    </>
  );
}
