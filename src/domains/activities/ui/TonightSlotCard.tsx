import React from 'react';
import {
  MoonStar,
  Trash2,
  Clock,
  MapPin,
  LocateFixed,
  Flame,
  Home,
  Lock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getCategoryMeta } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import {
  Activity,
  LocationKind,
  PlanScope,
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  BadgeSize,
  CardVariant,
  IconSize,
  IconTone,
} from '#shared/types';
import { getHomeSpaceDisplay, resolveActivityLocationDisplay } from '#shared/utils/activity';
import { Badge, Button, IconButton, Card, Divider, Stack, Row, Icon } from '#shared/ui';

interface EmptySlotCardProps {
  isGuest: boolean;
  isOccupied: boolean;
  onClick: () => void;
}

export function EmptySlotCard({ isGuest, isOccupied, onClick }: EmptySlotCardProps) {
  return (
    <Card
      variant={CardVariant.DASHED}
      compact
      onClick={isOccupied ? undefined : onClick}
      aria-hidden={isOccupied}
      className={
        isOccupied
          ? 'pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center'
          : 'group absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center'
      }
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-secondary text-content-muted group-hover:bg-accent-surface group-hover:text-accent-content transition-colors">
        {isGuest ? <Icon icon={Lock} size={IconSize.MD} /> : <Icon icon={MoonStar} size={IconSize.MD} />}
      </div>
      <span className="text-body-strong transition-colors block text-center">Add a Plan</span>
      <span className="text-caption group-hover:text-content-secondary transition-colors block text-center">
        {isGuest ? 'Sign in to add plans' : 'Tap to add what you’re doing'}
      </span>
    </Card>
  );
}

interface FilledSlotCardProps {
  activity: Activity;
  canMovePrevious: boolean;
  canMoveNext: boolean;
  isMovingSlot: boolean;
  isDeleting: boolean;
  previousButtonRef: (el: HTMLButtonElement | null) => void;
  nextButtonRef: (el: HTMLButtonElement | null) => void;
  onMovePrevious: () => void;
  onMoveNext: () => void;
  onOpenVenueMap: () => void;
  onDelete: () => void;
}

export function FilledSlotCard({
  activity,
  canMovePrevious,
  canMoveNext,
  isMovingSlot,
  isDeleting,
  previousButtonRef,
  nextButtonRef,
  onMovePrevious,
  onMoveNext,
  onOpenVenueMap,
  onDelete,
}: FilledSlotCardProps) {
  const catMeta = getCategoryMeta(activity.category, activity.scope);
  const locationDisplay = resolveActivityLocationDisplay(activity);
  const isCustomPin = locationDisplay.kind === LocationKind.CUSTOM_PIN;

  return (
    <Card compact className="h-full min-h-[125px] shadow-sm">
      <Stack md between className="h-full">
        <Stack sm>
          <Row between>
            <Badge
              variant={BadgeVariant.DEFAULT}
              size={BadgeSize.XS}
              compact
              leftIcon={
                <Icon icon={getCategoryIcon(catMeta.iconName)} size={IconSize.XS} className={catMeta.iconColor} />
              }
            >
              {catMeta.name}
            </Badge>
            <Row xs>
              <IconButton
                ref={previousButtonRef}
                icon={<Icon icon={ChevronLeft} size={IconSize.SM} className="rotate-90 sm:rotate-0" />}
                aria-label="Move plan earlier"
                title="Move plan earlier"
                size={ButtonSize.XS}
                variant={ButtonVariant.SECONDARY}
                disabled={!canMovePrevious || isDeleting}
                aria-disabled={isMovingSlot || undefined}
                onClick={onMovePrevious}
              />
              <IconButton
                ref={nextButtonRef}
                icon={<Icon icon={ChevronRight} size={IconSize.SM} className="rotate-90 sm:rotate-0" />}
                aria-label="Move plan later"
                title="Move plan later"
                size={ButtonSize.XS}
                variant={ButtonVariant.SECONDARY}
                disabled={!canMoveNext || isDeleting}
                aria-disabled={isMovingSlot || undefined}
                onClick={onMoveNext}
              />
            </Row>
          </Row>

          <h3 className="line-clamp-2 text-body-small font-semibold text-content-primary sm:text-body">
            {activity.title}
          </h3>

          <Row wrap sm>
            {activity.scope === PlanScope.HOME ? (
              <Badge
                variant={BadgeVariant.WARNING}
                size={BadgeSize.XS}
                compact
                leftIcon={<Icon icon={Home} size={IconSize.XS} tone={IconTone.WARNING} />}
              >
                <span className="truncate max-w-[120px]">{getHomeSpaceDisplay(activity.venueOrPlace)}</span>
              </Badge>
            ) : locationDisplay.hasCoords && locationDisplay.label ? (
              <Button
                variant={ButtonVariant.WARNING_SOFT}
                size={ButtonSize.XS}
                compact
                leftIcon={
                  <Icon
                    icon={isCustomPin ? LocateFixed : MapPin}
                    size={IconSize.XS}
                    tone={isCustomPin ? IconTone.ACCENT : IconTone.WARNING}
                  />
                }
                onClick={onOpenVenueMap}
                title={isCustomPin ? 'View custom pin on map' : 'View venue location & map'}
              >
                <span className="truncate max-w-[110px]">{locationDisplay.label}</span>
                <span className="text-micro text-warning-content underline">Map</span>
              </Button>
            ) : locationDisplay.label ? (
              <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS} compact>
                <span className="truncate max-w-[120px]">{locationDisplay.label}</span>
              </Badge>
            ) : undefined}
            <Row xs>
              <Icon icon={Clock} size={IconSize.XS} tone={IconTone.MUTED} />
              <span className="text-caption">{activity.timeSlot || 'Anytime'}</span>
            </Row>
          </Row>
        </Stack>

        <Stack sm>
          <Divider decorative />
          <Row between>
            {activity.plusOnesCount && activity.plusOnesCount > 1 ? (
              <Row xs className="min-w-0">
                <Icon icon={Flame} size={IconSize.XS} tone={IconTone.WARNING} />
                <span className="text-micro text-warning-content font-medium truncate">
                  {activity.plusOnesCount} in tonight
                </span>
              </Row>
            ) : (
              <span className="text-micro truncate text-success-content font-medium">✓ Locked for tonight</span>
            )}
            <Button
              variant={ButtonVariant.DANGER_GHOST}
              size={ButtonSize.XS}
              compact
              isLoading={isDeleting}
              leftIcon={<Icon icon={Trash2} size={IconSize.SM} />}
              onClick={onDelete}
              title="Remove to free up this slot"
            >
              {isDeleting ? 'Freeing...' : 'Free'}
            </Button>
          </Row>
        </Stack>
      </Stack>
    </Card>
  );
}
