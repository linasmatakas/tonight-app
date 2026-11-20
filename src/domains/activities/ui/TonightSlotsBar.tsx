import React from 'react';
import { Plus, Trash2, Clock, MapPin, Sparkles, CheckCircle, Flame, Home, Lock } from 'lucide-react';
import { useFilters, useModal, useToast } from '#shared/hooks';
import { useAuth } from '#domains/auth';
import {
  useActivities,
  ActivityMutationErrorCode,
} from '../store/useActivities';
import { getCategoryMeta } from '#shared/data/categories';
import { AuthPromptReason, ModalType, PlanScope, ScopeFilter, ToastVariant, ButtonVariant, ButtonSize, BadgeVariant, BadgeSize, CardVariant, IconSize, IconTone } from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { Badge, Tooltip, Button, Card, Divider, Stack, Row, Icon } from '#shared/ui';

export function TonightSlotsBar() {
  const {
    myTonightActivities,
    mySlotsUsed,
    maxSlots,
    deleteActivity,
  } = useActivities();
  const { scope } = useFilters();
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { user } = useAuth();
  const isGuest = !user;

  const slots = [0, 1, 2];

  const actionOpenSuggestions = () => {
    openModal(ModalType.SUGGESTIONS);
  };

  const actionOpenVenueMap = (activity: (typeof myTonightActivities)[number]) => () => {
    if (!activity.venueOrPlace) {return;}
    openModal(ModalType.VENUE_MAP, {
      venue: activity.venueOrPlace,
      city: activity.city,
      activityTitle: activity.title,
      lat: activity.lat,
      lng: activity.lng,
      address: activity.venueAddress,
      category: activity.category,
      canPlanHere: mySlotsUsed < maxSlots,
    });
  };

  const actionDeleteSlotActivity = (activityId: number) => async () => {
    const res = await deleteActivity(activityId);
    if (res.ok) {
      if (res.keptForOthers) {
        triggerToast(
          'Slot freed 🌙',
          'You left this plan. It remains active for the other planners.',
          ToastVariant.INFO
        );
      } else {
        triggerToast('Plan deleted', 'Your plan was removed from tonight.', ToastVariant.INFO);
      }
      return;
    }

    if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast('Registration Required 🛡️', res.error, ToastVariant.WARNING);
    } else {
      triggerToast('Could not remove plan', res.error, ToastVariant.ERROR);
    }
  };

  const actionClickEmptySlot = () => {
    if (isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
    } else if (mySlotsUsed < maxSlots) {
      openModal(ModalType.ADD_ACTIVITY, {
        scope: scope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
      });
    }
  };

  return (
    <Card variant={CardVariant.SUBTLE} padded>
      <Stack lg>
        <Row wrap between sm>
          <Row sm>
            <span className="flex h-7 w-7 items-center justify-center rounded-control border border-accent-line bg-accent-surface text-accent-content">
              <Icon icon={Sparkles} size={IconSize.MD} />
            </span>
            <Stack none>
              <h2 className="text-subheading font-bold text-content-primary sm:text-heading">Your Tonight Itinerary</h2>
              <p className="text-caption">
                {mySlotsUsed === 0
                  ? 'Choose or add up to 3 activities for tonight. Only 3 per day allowed!'
                  : mySlotsUsed < maxSlots
                  ? `You have locked in ${mySlotsUsed} of ${maxSlots} activities for tonight.`
                  : 'All 3 slots locked in for tonight! You are ready to go.'}
              </p>
            </Stack>
          </Row>

          <Row sm>
            {mySlotsUsed < maxSlots && (
              <Button
                variant={ButtonVariant.WARNING_SOFT}
                size={ButtonSize.XS}
                leftIcon={<Icon icon={Sparkles} size={IconSize.XS} tone={IconTone.WARNING} />}
                onClick={actionOpenSuggestions}
                title="Get ideas to fill your itinerary"
              >
                Ideas
              </Button>
            )}

            <Tooltip content={mySlotsUsed >= maxSlots ? 'All 3 slots filled for tonight' : `${maxSlots - mySlotsUsed} slots remaining`}>
              <Badge
                variant={mySlotsUsed >= maxSlots ? BadgeVariant.SUCCESS : BadgeVariant.DEFAULT}
                size={BadgeSize.SM}
                dot={mySlotsUsed >= maxSlots}
                leftIcon={mySlotsUsed >= maxSlots ? <Icon icon={CheckCircle} size={IconSize.XS} tone={IconTone.SUCCESS} /> : undefined}
              >
                <span className="font-semibold text-content-primary">{mySlotsUsed}</span>
                <span className="text-content-muted mx-0.5">/</span>
                <span>{maxSlots} slots</span>
              </Badge>
            </Tooltip>
          </Row>
        </Row>

        {/* 3 Slots Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {slots.map((index) => {
            const activity = myTonightActivities[index];

            if (activity) {
              const catMeta = getCategoryMeta(activity.category, activity.scope);
              return (
                <Card
                  key={activity.id}
                  compact
                  className="min-h-[125px] shadow-sm"
                >
                  <Stack md between className="h-full">
                  <Stack sm>
                    <Row between>
                      <Badge
                        variant={BadgeVariant.DEFAULT}
                        size={BadgeSize.XS}
                        compact
                        leftIcon={<span>{catMeta.emoji}</span>}
                      >
                        {catMeta.name}
                      </Badge>
                      <span className="text-micro font-semibold text-accent-content">Slot {index + 1}</span>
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
                      ) : activity.venueOrPlace ? (
                        <Button
                          variant={ButtonVariant.WARNING_SOFT}
                          size={ButtonSize.XS}
                          compact
                          leftIcon={<Icon icon={MapPin} size={IconSize.XS} tone={IconTone.WARNING} />}
                          onClick={actionOpenVenueMap(activity)}
                          title="View venue location & map"
                        >
                          <span className="truncate max-w-[110px]">{activity.venueOrPlace}</span>
                          <span className="text-micro text-warning-content underline">Map</span>
                        </Button>
                      ) : undefined}
                      {activity.timeSlot ? (
                        <Row xs>
                          <Icon icon={Clock} size={IconSize.XS} tone={IconTone.MUTED} />
                          <span className="text-caption">{activity.timeSlot}</span>
                        </Row>
                      ) : (
                        <Row xs>
                          <Icon icon={Clock} size={IconSize.XS} tone={IconTone.MUTED} />
                          <span className="text-caption">Anytime</span>
                        </Row>
                      )}
                    </Row>
                  </Stack>

                  <Stack sm>
                    <Divider decorative />
                    <Row between>
                      {activity.plusOnesCount && activity.plusOnesCount > 1 ? (
                        <Row xs className="min-w-0">
                          <Icon icon={Flame} size={IconSize.XS} tone={IconTone.WARNING} />
                          <span className="text-micro text-warning-content font-medium truncate">{activity.plusOnesCount} in tonight</span>
                        </Row>
                      ) : (
                        <span className="text-micro truncate text-success-content font-medium">✓ Locked for tonight</span>
                      )}
                      <Button
                        variant={ButtonVariant.DANGER_GHOST}
                        size={ButtonSize.XS}
                        compact
                        leftIcon={<Icon icon={Trash2} size={IconSize.SM} />}
                        onClick={actionDeleteSlotActivity(activity.id)}
                        title="Remove to free up this slot"
                      >
                        Free
                      </Button>
                    </Row>
                  </Stack>
                  </Stack>
                </Card>
              );
            }

            return (
              <Card
                key={`empty-${index}`}
                variant={CardVariant.DASHED}
                compact
                onClick={actionClickEmptySlot}
                className="group flex min-h-[125px] flex-col items-center justify-center gap-1.5 text-center"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-secondary text-content-muted group-hover:bg-accent-surface group-hover:text-accent-content transition-colors">
                  {isGuest ? <Icon icon={Lock} size={IconSize.MD} /> : <Icon icon={Plus} size={IconSize.MD} />}
                </div>
                <span className="text-body-strong transition-colors block text-center">
                  Plan Slot #{index + 1}
                </span>
                <span className="text-caption group-hover:text-content-secondary transition-colors block text-center">
                  {isGuest ? 'Sign in to add plans' : 'Tap to add what you’re doing'}
                </span>
              </Card>
            );
          })}
        </div>
      </Stack>
    </Card>
  );
}
