import { useModal } from '#shared/store/ui';
import { AuthPromptReason, ModalType } from '#shared/types';
import { useAuth } from '../store/useAuth';

/**
 * Ensures an authenticated user session before continuing a protected UI workflow.
 * Returns `true` immediately if already signed in; otherwise prompts the Auth modal
 * on top of the active modal stack and resolves `true` iff authentication succeeds.
 */
export async function requireAuth(reason?: AuthPromptReason): Promise<boolean> {
  if (useAuth.getState().user) {
    return true;
  }

  const authenticated = await useModal.getState().promptModal<ModalType.AUTH, boolean>(ModalType.AUTH, {
    reason,
  });
  return Boolean(authenticated && useAuth.getState().user);
}
