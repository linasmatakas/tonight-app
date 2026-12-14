import React from 'react';
import { History } from 'lucide-react';
import { getCategoryMeta } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import { BadgeSize, BadgeVariant, ButtonSize, ButtonVariant, IconSize, MapPinItem } from '#shared/types';
import { Badge, Button, Icon } from '#shared/ui';
import { resolveActivityLocationDisplay } from '#shared/utils/activity';
import { cn } from '#shared/utils/classNames';
import { getPinSpotKey } from '../utils/mapRendering';

function getPinCountBadgeMeta(isDoing: boolean | undefined, isExpired: boolean): { className: string; prefix: string } {
  if (isDoing) {
    return {
      className: 'bg-success-surface border-success-line text-success-content',
      prefix: '✓ ',
    };
  }
  if (isExpired) {
    return {
      className: 'bg-surface-primary/85 border-line-subtle text-content-muted',
      prefix: '',
    };
  }
  return {
    className: 'bg-surface-primary/85 border-line-default text-content-primary',
    prefix: '+',
  };
}

export interface MapPinListDrawerProps {
  drawerRef: React.RefObject<HTMLDivElement | undefined>;
  scrollRef: React.RefObject<HTMLDivElement | undefined>;
  itemBySpotRef: React.RefObject<Map<string, HTMLButtonElement>>;
  drawerPins: readonly MapPinItem[];
  totalActivePins: number;
  isFilteredBySpot: boolean;
  isFullscreen: boolean;
  highlightedSpotKey?: string;
  onShowAll: () => void;
  onScroll: () => void;
  onSelectPin: (pin: MapPinItem) => () => void;
  onHoverSpot: (spotKey: string) => () => void;
  onLeaveSpot: () => void;
}

/**
 * Translucent side/bottom drawer listing map pins with hover-sync and spot-focus support.
 */
export function MapPinListDrawer({
  drawerRef,
  scrollRef,
  itemBySpotRef,
  drawerPins,
  totalActivePins,
  isFilteredBySpot,
  isFullscreen,
  highlightedSpotKey,
  onShowAll,
  onScroll,
  onSelectPin,
  onHoverSpot,
  onLeaveSpot,
}: MapPinListDrawerProps): React.ReactElement {
  const registeredSpotKeys = new Set<string>();
  const actionSelectPin = (pin: MapPinItem) => onSelectPin(pin);
  const actionHoverSpot = (spotKey: string) => onHoverSpot(spotKey);

  return (
    <div
      ref={(el) => {
        drawerRef.current = el ?? undefined;
      }}
      className={cn(
        'absolute inset-x-0 bottom-0 sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:max-h-none sm:w-80 z-20 flex flex-col overflow-hidden bg-surface-primary/55 backdrop-blur-[2px] border-t border-line-strong sm:border-t-0 sm:border-l shadow-2xl overscroll-contain',
        isFullscreen ? 'max-h-[min(50%,14rem)]' : 'max-h-[min(50%,10.5rem)]',
      )}
    >
      {isFilteredBySpot && totalActivePins > drawerPins.length && (
        <div className="px-3 py-1.5 border-b border-line-subtle/80 flex items-center justify-end shrink-0">
          <Button variant={ButtonVariant.LINK} size={ButtonSize.XS} compact onClick={onShowAll} className="p-0">
            All ({totalActivePins})
          </Button>
        </div>
      )}

      <div
        ref={(el) => {
          scrollRef.current = el ?? undefined;
        }}
        onScroll={onScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-line-subtle/60"
      >
        {drawerPins.map((pin) => {
          const catMeta = getCategoryMeta(pin.category, pin.scope);
          const isDoing = !pin.isExpired && pin.hasPlusOned;
          const countBadge = getPinCountBadgeMeta(isDoing, Boolean(pin.isExpired));
          const spotKey = getPinSpotKey(pin.lat, pin.lng);
          const isSpotHighlighted = highlightedSpotKey === spotKey;
          const isFirstInSpot = !registeredSpotKeys.has(spotKey);
          if (isFirstInSpot) {
            registeredSpotKeys.add(spotKey);
          }

          return (
            <button
              key={pin.id}
              data-spot-key={spotKey}
              ref={(el) => {
                if (!isFirstInSpot) {
                  return;
                }
                if (el) {
                  itemBySpotRef.current.set(spotKey, el);
                } else {
                  itemBySpotRef.current.delete(spotKey);
                }
              }}
              type="button"
              onClick={actionSelectPin(pin)}
              onMouseEnter={actionHoverSpot(spotKey)}
              onMouseLeave={onLeaveSpot}
              className={cn(
                'w-full text-left px-3 py-2 transition-colors cursor-pointer border-l-2',
                isSpotHighlighted
                  ? 'bg-accent-surface/75 border-l-accent-fill'
                  : 'border-l-transparent hover:bg-surface-secondary/60 active:bg-surface-secondary/75',
              )}
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                {/* Row 1: Category Icon + Title + Count */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Icon
                      icon={getCategoryIcon(catMeta.iconName)}
                      size={IconSize.SM}
                      className={cn('shrink-0', catMeta.iconColor)}
                    />
                    <span className="text-body font-semibold text-content-primary truncate">{pin.title}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {pin.isExpired && (
                      <Badge
                        variant={BadgeVariant.MUTED}
                        size={BadgeSize.XS}
                        compact
                        leftIcon={<Icon icon={History} size={IconSize.XS} />}
                        title="Archived plan from a past night"
                      >
                        Past
                      </Badge>
                    )}
                    <span
                      className={cn(
                        'font-mono text-micro font-bold px-1.5 py-0.5 rounded-full border',
                        countBadge.className,
                      )}
                    >
                      {countBadge.prefix}
                      {pin.plusOnesCount}
                    </span>
                  </div>
                </div>

                {/* Row 2: Venue + Time */}
                <div className="flex items-center justify-between gap-2 min-w-0 text-body-small">
                  <span className="truncate text-content-primary/90">
                    {resolveActivityLocationDisplay(pin).label || pin.city || 'Nearby'}
                  </span>
                  {pin.timeSlot && <span className="shrink-0 text-content-secondary">{pin.timeSlot}</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
