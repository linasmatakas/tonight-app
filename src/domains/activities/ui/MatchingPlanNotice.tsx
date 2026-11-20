import React, { useState, useMemo } from 'react';
import { Sparkles, MapPin, Clock, Plus } from 'lucide-react';
import { useFilters, useModal, useToast, useFormFieldValue } from '#shared/hooks';
import {
  useActivities,
  ActivityMutationErrorCode,
} from '../store/useActivities';
import { usePlanMatching } from '../state/usePlanMatching';
import {
  AuthPromptReason,
  ModalType,
  PlanScope,
  ToastVariant,
  ButtonVariant,
  ButtonSize,
  CardVariant,
  NoticeVariant,
  IconSize,
  IconTone,
  type FormFieldStore,
} from '#shared/types';
import { Button, Card, Notice, Stack, Row, Icon } from '#shared/ui';

export interface MatchingPlanNoticeProps {
  titleStore: FormFieldStore<string>;
  venueStore: FormFieldStore<string | undefined>;
  scope: PlanScope;
  disabled?: boolean;
  onAdoptingChange?: (adopting: boolean) => void;
  onAdoptSuccess: () => void;
  onError: (message?: string) => void;
}

export function MatchingPlanNotice({
  titleStore,
  venueStore,
  scope,
  disabled = false,
  onAdoptingChange,
  onAdoptSuccess,
  onError,
}: MatchingPlanNoticeProps): React.ReactElement | undefined {
  const title = useFormFieldValue(titleStore);
  const venueOrPlace = useFormFieldValue(venueStore);
  const { selectedCity } = useFilters();
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { adoptIdea, activities, myTonightActivities } = useActivities();

  const [isAdopting, setIsAdopting] = useState(false);
  const [dismissedMatchId, setDismissedMatchId] = useState<number | undefined>(undefined);

  const excludedTonightIds = useMemo(
    () => myTonightActivities.map((m) => m.id),
    [myTonightActivities]
  );

  const { matchingPlan } = usePlanMatching({
    title,
    venueOrPlace,
    scope,
    city: selectedCity.city,
    activities,
    excludeActivityIds: excludedTonightIds,
  });

  if (!matchingPlan) {
    return undefined;
  }

  const isDismissed = dismissedMatchId === matchingPlan.id;
  const isActionDisabled = disabled || isAdopting;

  const actionDismiss = () => {
    setDismissedMatchId(matchingPlan.id);
  };

  const actionRestore = () => {
    setDismissedMatchId(undefined);
  };

  const actionAdoptPlan = async () => {
    if (isActionDisabled) {
      return;
    }
    onError(undefined);
    setIsAdopting(true);
    onAdoptingChange?.(true);
    const res = await adoptIdea(matchingPlan);
    setIsAdopting(false);
    onAdoptingChange?.(false);

    if (res.ok) {
      triggerToast(
        'Plan locked in for tonight! 🌙',
        `${res.slotsRemaining} slots remaining today.`,
        ToastVariant.SUCCESS
      );
      onAdoptSuccess();
      return;
    }

    if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      triggerToast('Registration Required 🛡️', res.error, ToastVariant.WARNING);
    } else if (res.code === ActivityMutationErrorCode.SLOTS_FULL) {
      triggerToast('Itinerary full', res.error, ToastVariant.WARNING);
    } else if (res.code === ActivityMutationErrorCode.ALREADY_IN_PLANS) {
      triggerToast('Already in your plans', res.error, ToastVariant.WARNING);
    }
    onError(res.error || 'Failed to join plan');
  };

  if (isDismissed) {
    return (
      <Card variant={CardVariant.SUBTLE} compact className="px-2.5 py-1.5">
        <Row between sm>
          <span className="text-caption truncate">
            Similar plan found: <strong className="text-content-secondary">"{matchingPlan.title}"</strong>
          </span>
          <Button
            type="button"
            variant={ButtonVariant.LINK}
            size={ButtonSize.XS}
            disabled={isActionDisabled}
            onClick={actionRestore}
            className="text-warning-content shrink-0"
          >
            Show suggestion
          </Button>
        </Row>
      </Card>
    );
  }

  return (
    <Notice
      variant={NoticeVariant.WARNING}
      icon={<Icon icon={Sparkles} size={IconSize.MD} tone={IconTone.WARNING} className="animate-pulse mt-0.5" />}
      className="shadow-xl"
    >
      <Stack sm>
        <Row between sm>
          <span className="text-warning-content font-semibold text-body-small sm:text-body">
            Similar plan already happening tonight!
          </span>
          <Button
            type="button"
            variant={ButtonVariant.LINK}
            size={ButtonSize.XS}
            disabled={isActionDisabled}
            onClick={actionDismiss}
            className="text-content-muted shrink-0"
            title="Dismiss suggestion for now"
          >
            Dismiss
          </Button>
        </Row>

        <Card variant={CardVariant.SUBTLE} compact className="border-warning-line">
          <Stack xs>
            <div className="font-semibold text-content-primary text-body-small sm:text-body">{matchingPlan.title}</div>
            <Row wrap sm>
              {matchingPlan.venueOrPlace && (
                <Row xs>
                  <Icon icon={MapPin} size={IconSize.XS} tone={IconTone.DANGER} />
                  <span className="text-micro text-warning-content font-medium">{matchingPlan.venueOrPlace}</span>
                </Row>
              )}
              {matchingPlan.timeSlot ? (
                <Row xs>
                  <Icon icon={Clock} size={IconSize.XS} tone={IconTone.MUTED} />
                  <span className="text-micro text-content-secondary">{matchingPlan.timeSlot}</span>
                </Row>
              ) : (
                <span className="text-caption">Anytime</span>
              )}
              <span className="text-micro text-accent-content font-medium">
                🔥 {matchingPlan.plusOnesCount} {matchingPlan.plusOnesCount === 1 ? 'person' : 'people'} doing this
              </span>
            </Row>
          </Stack>
        </Card>

        <p className="text-micro text-content-secondary leading-relaxed">
          {matchingPlan.scope === PlanScope.HOME || !matchingPlan.city ? (
            <>Someone staying in tonight already proposed this idea! </>
          ) : (
            <>
              Someone in <strong className="text-content-primary">{matchingPlan.city}</strong> already proposed this idea!{' '}
            </>
          )}
          You can <strong className="text-warning-content">+1 join their plan</strong> or continue creating your own separate one:
        </p>

        <Row wrap sm>
          <Button
            type="button"
            variant={ButtonVariant.WARNING_SOFT}
            size={ButtonSize.XS}
            disabled={isActionDisabled}
            isLoading={isAdopting}
            onClick={actionAdoptPlan}
            leftIcon={<Icon icon={Plus} size={IconSize.SM} className="stroke-[2.5]" />}
          >
            +1 Join This Plan ({matchingPlan.plusOnesCount + 1})
          </Button>

          <Button
            type="button"
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.XS}
            disabled={isActionDisabled}
            onClick={actionDismiss}
          >
            Make as New Separate Plan
          </Button>
        </Row>
      </Stack>
    </Notice>
  );
}
