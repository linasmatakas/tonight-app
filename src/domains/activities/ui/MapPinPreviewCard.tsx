import React, { useMemo } from 'react';
import { Footprints, X } from 'lucide-react';
import { useAuth } from '#domains/auth';
import { ExternalMapLinksBar } from '#domains/places';
import { ButtonSize, ButtonVariant, IconSize, LocationKind, MapPinItem, PlanScope, PlusOneAction } from '#shared/types';
import { PINNED_SPOT_LABEL } from '#shared/utils/activity';
import { Button, Icon, IconButton, Row } from '#shared/ui';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { buildTonightItineraryLookup, isActivityInTonightItinerary } from '../utils/itinerarySlots';
import { ActivityCard } from './ActivityCard';
import { useActivityActions } from './useActivityActions';

export interface MapPinPreviewCardProps {
  pin: MapPinItem;
  showWalkHalo: boolean;
  onClose: () => void;
  onToggleWalkHalo: () => void;
}

/**
 * Floating activity card for the currently selected pin on the Tonight Map.
 * Renders the standard grid `ActivityCard` directly from the map pin payload
 * with zero extra detail fetch, paired with a compact floating bar for
 * external map links, walk halo toggle, and close.
 */
export function MapPinPreviewCard({
  pin,
  showWalkHalo,
  onClose,
  onToggleWalkHalo,
}: MapPinPreviewCardProps): React.ReactElement {
  const user = useAuth((s) => s.user);
  const { myTonightActivities, mySlotsRemaining } = useTonightItinerary();
  const { runTogglePlusOne } = useActivityActions();
  const actionTogglePlusOne = async (id: number, action: PlusOneAction) => {
    const res = await runTogglePlusOne(id, action);
    if (res.ok && res.deleted) {
      onClose();
    }
  };

  const itineraryLookup = useMemo(() => buildTonightItineraryLookup(myTonightActivities), [myTonightActivities]);
  const isDoingThis = isActivityInTonightItinerary(pin, itineraryLookup);

  const isOutAndAbout = pin.scope !== PlanScope.HOME;
  const venueLabel = pin.venueOrPlace || (pin.locationKind === LocationKind.CUSTOM_PIN ? PINNED_SPOT_LABEL : pin.title);
  const venueQuery = pin.venueAddress
    ? `${venueLabel}, ${pin.venueAddress}`
    : pin.city
      ? `${venueLabel}, ${pin.city}`
      : venueLabel;

  return (
    <div className="absolute bottom-control-x left-control-x right-control-x sm:right-auto sm:w-[400px] sm:max-w-[calc(100%-2*var(--spacing-control-x))] max-h-[calc(100%-2*var(--spacing-control-x))] z-20 flex flex-col gap-1.5">
      <Row between wrap xs>
        {isOutAndAbout ? (
          <ExternalMapLinksBar
            lat={pin.lat}
            lng={pin.lng}
            label={venueLabel}
            query={venueQuery}
            hasPreciseCoords={true}
          />
        ) : (
          <span />
        )}

        <Row xs className="ml-auto">
          {isOutAndAbout && (
            <Button
              variant={showWalkHalo ? ButtonVariant.PRIMARY : ButtonVariant.SECONDARY}
              size={ButtonSize.XS}
              pill
              onClick={onToggleWalkHalo}
              aria-pressed={showWalkHalo}
              title={showWalkHalo ? '15-min walk halo (1.2 km): ON' : '15-min walk halo (1.2 km): OFF'}
              leftIcon={<Icon icon={Footprints} size={IconSize.XS} />}
              className="shadow-lg backdrop-blur-md"
            >
              15m
            </Button>
          )}
          <IconButton
            icon={<Icon icon={X} size={IconSize.SM} />}
            aria-label="Close activity preview"
            size={ButtonSize.XS}
            variant={ButtonVariant.SECONDARY}
            onClick={onClose}
            className="shadow-lg backdrop-blur-md rounded-full"
          />
        </Row>
      </Row>

      <div className="overflow-y-auto rounded-surface shadow-2xl">
        <ActivityCard
          activity={pin}
          isDoingThis={isDoingThis}
          canPlanMore={mySlotsRemaining > 0}
          isAuthenticated={Boolean(user)}
          onTogglePlusOne={actionTogglePlusOne}
        />
      </div>
    </div>
  );
}
