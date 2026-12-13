import { useModal } from '#shared/store/ui';
import { CitySwitchConfirmPayload, ModalType } from '#shared/types';

/**
 * Prompts the user to confirm switching their profile city before continuing
 * a cross-city venue planning workflow. Resolves `true` iff the city switch succeeded.
 */
export async function confirmCitySwitch(payload: CitySwitchConfirmPayload): Promise<boolean> {
  const confirmed = await useModal
    .getState()
    .promptModal<ModalType.CITY_SWITCH_CONFIRM, boolean>(ModalType.CITY_SWITCH_CONFIRM, payload);
  return Boolean(confirmed);
}
