import React from 'react';
import { Check, ExternalLink, Footprints, History, MapPin, Users, X } from 'lucide-react';
import { getCategoryMeta } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import {
  BadgeSize,
  BadgeVariant,
  ButtonSize,
  ButtonVariant,
  DividerTone,
  IconSize,
  IconTone,
  LayoutAlign,
  MapPinItem,
  PlanScope,
} from '#shared/types';
import { Badge, Button, Card, Divider, Icon, IconButton, Row, Stack } from '#shared/ui';

export interface MapPinPreviewCardProps {
  pin: MapPinItem;
  mySlotsUsed: number;
  maxSlots: number;
  showWalkHalo: boolean;
  onClose: () => void;
  onTogglePlusOne: (id: number) => () => void;
  onToggleWalkHalo: () => void;
  onOpenVenueModal: (pin: MapPinItem) => () => void;
}

/**
 * Floating preview card for the currently selected pin on the Tonight Map.
 */
export function MapPinPreviewCard({
  pin,
  mySlotsUsed,
  maxSlots,
  showWalkHalo,
  onClose,
  onTogglePlusOne,
  onToggleWalkHalo,
  onOpenVenueModal,
}: MapPinPreviewCardProps): React.ReactElement {
  const catMeta = getCategoryMeta(pin.category, pin.scope);
  const actionTogglePlusOne = () => onTogglePlusOne(pin.id)();
  const actionOpenVenueModal = () => onOpenVenueModal(pin)();

  return (
    <Card
      padded
      className="absolute bottom-control-x left-control-x right-control-x sm:right-auto sm:max-w-sm z-20 bg-surface-secondary/90 backdrop-blur-md border-line-strong shadow-2xl"
    >
      <Stack md>
        <Row align={LayoutAlign.START} between md>
          <Stack xs>
            <Row wrap sm>
              <Badge
                size={BadgeSize.XS}
                compact
                leftIcon={
                  <Icon icon={getCategoryIcon(catMeta.iconName)} size={IconSize.XS} className={catMeta.iconColor} />
                }
                className={catMeta.accentColor}
              >
                {catMeta.name}
              </Badge>
              {pin.isExpired && (
                <Badge
                  variant={BadgeVariant.WARNING}
                  size={BadgeSize.XS}
                  compact
                  leftIcon={<Icon icon={History} size={IconSize.XS} />}
                  title="Archived plan from a past night"
                >
                  Past
                </Badge>
              )}
              <span className="text-caption">{pin.timeSlot}</span>
            </Row>
            <h4 className="text-body font-bold text-content-primary line-clamp-2">{pin.title}</h4>
            {pin.venueOrPlace && (
              <Row xs>
                <Icon icon={MapPin} size={IconSize.XS} tone={IconTone.DANGER} />
                <span className="text-body-small text-content-secondary font-medium">{pin.venueOrPlace}</span>
              </Row>
            )}
          </Stack>

          <IconButton
            icon={<Icon icon={X} size={IconSize.MD} />}
            aria-label="Close activity preview"
            size={ButtonSize.XS}
            variant={ButtonVariant.GHOST}
            onClick={onClose}
          />
        </Row>

        <Divider tone={DividerTone.DEFAULT} decorative />

        <Row sm>
          {pin.isExpired ? (
            <div
              className="flex-1 py-2 px-3 rounded-control bg-surface-primary border border-line-subtle text-body-muted select-none"
              title={`${pin.plusOnesCount} ${pin.plusOnesCount === 1 ? 'person joined' : 'people joined'}`}
            >
              <Row center sm>
                <Icon icon={Users} size={IconSize.SM} tone={IconTone.MUTED} />
                <span>Joined:</span>
                <span className="font-mono font-semibold text-content-primary">{pin.plusOnesCount}</span>
              </Row>
            </div>
          ) : (
            <Button
              variant={pin.hasPlusOned ? ButtonVariant.SECONDARY : ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              onClick={actionTogglePlusOne}
              disabled={!pin.hasPlusOned && mySlotsUsed >= maxSlots}
              className="flex-1"
            >
              {pin.hasPlusOned ? (
                <>
                  <Icon icon={Check} size={IconSize.SM} tone={IconTone.SUCCESS} className="stroke-[2.5]" />
                  <span>I'm in</span>
                  <span className="font-mono text-micro font-bold bg-success-surface border border-success-line text-success-content px-1.5 py-0.5 rounded-full">
                    {pin.plusOnesCount}
                  </span>
                </>
              ) : (
                <>
                  <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-app-surface text-accent-content text-micro font-extrabold">
                    +1
                  </span>
                  <span>I'm in</span>
                  <span className="font-mono text-micro font-bold bg-app-surface px-1.5 py-0.5 rounded-full text-accent-content">
                    {pin.plusOnesCount}
                  </span>
                </>
              )}
            </Button>
          )}

          {pin.scope !== PlanScope.HOME && (
            <>
              <IconButton
                variant={showWalkHalo ? ButtonVariant.PRIMARY : ButtonVariant.SECONDARY}
                size={ButtonSize.MD}
                onClick={onToggleWalkHalo}
                aria-label={showWalkHalo ? 'Hide 15-minute walk halo' : 'Show 15-minute walk halo'}
                aria-pressed={showWalkHalo}
                title={showWalkHalo ? '15-min walk halo (1.2 km): ON' : '15-min walk halo (1.2 km): OFF'}
                icon={<Icon icon={Footprints} size={IconSize.MD} />}
              />
              <IconButton
                variant={ButtonVariant.WARNING_SOFT}
                size={ButtonSize.MD}
                onClick={actionOpenVenueModal}
                aria-label="View venue details & map"
                title="View venue details & map"
                icon={<Icon icon={ExternalLink} size={IconSize.MD} />}
              />
            </>
          )}
        </Row>
      </Stack>
    </Card>
  );
}
