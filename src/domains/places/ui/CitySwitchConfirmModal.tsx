import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { useModal, useToast } from '#shared/store/ui';
import { tryAsync } from '#shared/utils/result';
import {
  BaseModalProps,
  ButtonSize,
  ButtonVariant,
  CitySwitchConfirmPayload,
  IconSize,
  IconTone,
  LayoutJustify,
  ModalMaxWidth,
  ModalType,
  ToastVariant,
} from '#shared/types';
import { Button, Icon, Modal, Row, Stack } from '#shared/ui';
import { useSelectedCity } from '../store/useSelectedCity';

export type CitySwitchConfirmModalProps = BaseModalProps<CitySwitchConfirmPayload>;

/**
 * Single-responsibility confirmation modal shown when creating a plan at a venue
 * outside the user's current profile city.
 */
export function CitySwitchConfirmModal({ isOpen, onClose, payload, onExitComplete }: CitySwitchConfirmModalProps) {
  const detachCitySwitchConfirm = useModal((s) => s.detachCitySwitchConfirm);
  const cancelCitySwitchConfirm = useModal((s) => s.cancelCitySwitchConfirm);
  const triggerToast = useToast((s) => s.triggerToast);
  const selectCity = useSelectedCity((s) => s.selectCity);
  const [isSwitching, setIsSwitching] = useState(false);

  if (!payload) {
    return undefined;
  }

  const { targetCity, currentCity, venueName, gateId, afterConfirm } = payload;

  const actionKeepCurrentCity = () => {
    if (isSwitching) {
      return;
    }
    const restored = cancelCitySwitchConfirm(gateId);
    if (!restored) {
      onClose();
    }
  };

  const actionConfirmSwitch = async () => {
    if (isSwitching) {
      return;
    }
    setIsSwitching(true);
    const res = await selectCity(targetCity);

    if (!res.ok) {
      setIsSwitching(false);
      triggerToast('Couldn’t switch city', res.error || 'Please try again.', ToastVariant.ERROR);
      return;
    }

    const finishGate = detachCitySwitchConfirm(gateId);
    const confirmRes = await tryAsync(async () => {
      await afterConfirm?.();
    });
    if (!confirmRes.ok) {
      triggerToast(
        'Something went wrong',
        'Your city was updated, please try opening the plan again.',
        ToastVariant.ERROR,
      );
    }
    finishGate();
    setIsSwitching(false);
    if (useModal.getState().activeModal?.type === ModalType.CITY_SWITCH_CONFIRM) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionKeepCurrentCity}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.MD}
      icon={<Icon icon={MapPin} size={IconSize.LG} tone={IconTone.ACCENT} />}
      title={`Switch city to ${targetCity.city}?`}
      subtitle={
        venueName
          ? `${venueName} is in ${targetCity.city}, while your profile is set to ${currentCity.city}.`
          : `This venue is in ${targetCity.city}, while your profile is set to ${currentCity.city}.`
      }
      footer={
        <Row justify={LayoutJustify.END} wrap sm fullWidth>
          <Button
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.SM}
            disabled={isSwitching}
            onClick={actionKeepCurrentCity}
          >
            Keep {currentCity.city}
          </Button>
          <Button
            variant={ButtonVariant.PRIMARY}
            size={ButtonSize.SM}
            isLoading={isSwitching}
            disabled={isSwitching}
            onClick={actionConfirmSwitch}
          >
            {isSwitching ? `Switching to ${targetCity.city}...` : `Switch to ${targetCity.city} & continue`}
          </Button>
        </Row>
      }
    >
      <Stack md>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-control border border-accent-line bg-accent-surface p-3.5">
            <Stack xs>
              <span className="text-micro font-semibold uppercase tracking-wider text-accent-content">Venue city</span>
              <span className="text-subheading font-bold text-content-primary">{targetCity.displayName}</span>
            </Stack>
          </div>
          <div className="rounded-control border border-line-default bg-surface-secondary p-3.5">
            <Stack xs>
              <span className="text-micro font-semibold uppercase tracking-wider text-content-muted">
                Your profile city
              </span>
              <span className="text-subheading font-bold text-content-primary">{currentCity.displayName}</span>
            </Stack>
          </div>
        </div>
        <p className="text-body-muted">
          Switching updates your profile to <strong className="text-content-primary">{targetCity.city}</strong> so you
          can create a plan here. Keeping <strong className="text-content-primary">{currentCity.city}</strong> cancels
          this draft.
        </p>
      </Stack>
    </Modal>
  );
}
