import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPromptReason, ModalType } from '#shared/types';
import { useModal } from './useModal';

function resetModalStore(): void {
  while (useModal.getState().activeModal) {
    useModal.getState().closeModal();
  }
  useModal.getState().notifyExitComplete();
}

describe('useModal overlay store', () => {
  beforeEach(() => {
    resetModalStore();
  });

  it('opens, replaces, and closes normal modals with exit lifecycle handoff', () => {
    useModal.getState().openModal(ModalType.SUGGESTIONS);
    expect(useModal.getState().activeModal?.type).toBe(ModalType.SUGGESTIONS);
    expect(useModal.getState().isDialogOpen).toBe(true);

    // Opening another normal modal replaces the current imperative modal
    useModal.getState().openModal(ModalType.CITY_SELECTOR);
    expect(useModal.getState().activeModal?.type).toBe(ModalType.CITY_SELECTOR);

    useModal.getState().closeModal();
    expect(useModal.getState().activeModal).toBeUndefined();
    // Stays exiting until ModalContainer signals exit animation completion
    expect(useModal.getState().isDialogOpen).toBe(true);
    useModal.getState().notifyExitComplete();
    expect(useModal.getState().isDialogOpen).toBe(false);
  });

  it('stacks promptModal above the active modal and restores it on resolvePrompt', async () => {
    useModal.getState().openModal(ModalType.NOTIFICATION);
    const promptPromise = useModal.getState().promptModal<ModalType.AUTH, boolean>(ModalType.AUTH, {
      reason: AuthPromptReason.GENERAL,
    });

    expect(useModal.getState().activeModal?.type).toBe(ModalType.AUTH);
    expect(useModal.getState().activeModal?.isPrompt).toBe(true);
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.NOTIFICATION, ModalType.AUTH]);

    useModal.getState().resolvePrompt(true);
    await expect(promptPromise).resolves.toBe(true);
    expect(useModal.getState().activeModal?.type).toBe(ModalType.NOTIFICATION);
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.NOTIFICATION]);
    expect(useModal.getState().isDialogOpen).toBe(true);
  });

  it('resolves pending promptModal with undefined when dismissed or replaced by openModal', async () => {
    useModal.getState().openModal(ModalType.SUGGESTIONS);

    const dismissedPrompt = useModal.getState().promptModal(ModalType.AUTH);
    useModal.getState().closeModal();
    await expect(dismissedPrompt).resolves.toBeUndefined();
    expect(useModal.getState().activeModal?.type).toBe(ModalType.SUGGESTIONS);

    const replacedPrompt = useModal.getState().promptModal(ModalType.AUTH);
    useModal.getState().openModal(ModalType.ADD_ACTIVITY);
    await expect(replacedPrompt).resolves.toBeUndefined();
    expect(useModal.getState().activeModal?.type).toBe(ModalType.ADD_ACTIVITY);
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.ADD_ACTIVITY]);
  });

  it('layers modals above a routeModal, falls back on close, and clears orphaned overlays on route unmount', async () => {
    const onDismissRoute = vi.fn();
    const routeId = useModal
      .getState()
      .registerRouteModal(ModalType.ACTIVITY_DETAIL, { activityId: 42 }, onDismissRoute);

    expect(useModal.getState().activeModal?.type).toBe(ModalType.ACTIVITY_DETAIL);
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.ACTIVITY_DETAIL]);
    expect(useModal.getState().isDialogOpen).toBe(true);

    // Stacking a prompt on top of the route modal preserves both layers in order
    const authPrompt = useModal.getState().promptModal(ModalType.AUTH, { reason: AuthPromptReason.PLUS_ONE });
    expect(useModal.getState().activeModal?.type).toBe(ModalType.AUTH);
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.ACTIVITY_DETAIL, ModalType.AUTH]);

    // Closing the prompt restores the route modal without dismissing the route
    useModal.getState().closeModal();
    await expect(authPrompt).resolves.toBeUndefined();
    expect(onDismissRoute).not.toHaveBeenCalled();
    expect(useModal.getState().activeModal?.type).toBe(ModalType.ACTIVITY_DETAIL);
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.ACTIVITY_DETAIL]);

    // Closing when only the route modal remains delegates to route dismissal
    useModal.getState().closeModal();
    expect(onDismissRoute).toHaveBeenCalledTimes(1);

    // Browser Back unmounting the route while a stacked prompt is open clears orphaned overlays cleanly
    const orphanedPrompt = useModal.getState().promptModal(ModalType.AUTH, { reason: AuthPromptReason.GENERAL });
    useModal.getState().unregisterRouteModal(routeId);
    await expect(orphanedPrompt).resolves.toBeUndefined();
    expect(useModal.getState().activeModal).toBeUndefined();
    expect(useModal.getState().modalLayers).toEqual([]);
    useModal.getState().notifyExitComplete();
    expect(useModal.getState().isDialogOpen).toBe(false);
  });

  it('deduplicates concurrent same-type prompts to prevent double-click stacking', async () => {
    useModal.getState().openModal(ModalType.SUGGESTIONS);

    const firstPrompt = useModal.getState().promptModal<ModalType.AUTH, boolean>(ModalType.AUTH, {
      reason: AuthPromptReason.CREATE,
    });
    const duplicatePrompt = useModal.getState().promptModal<ModalType.AUTH, boolean>(ModalType.AUTH, {
      reason: AuthPromptReason.CREATE,
    });

    await expect(duplicatePrompt).resolves.toBeUndefined();
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.SUGGESTIONS, ModalType.AUTH]);

    useModal.getState().resolvePrompt(true);
    await expect(firstPrompt).resolves.toBe(true);
    expect(useModal.getState().modalLayers.map((m) => m.type)).toEqual([ModalType.SUGGESTIONS]);
  });

  it('closes only the targeted modal instance when entryId is passed and ignores stale IDs', () => {
    useModal.getState().openModal(ModalType.SUGGESTIONS);
    const suggestionsId = useModal.getState().activeModal?.id;
    expect(suggestionsId).toBeDefined();

    // Replacing with a newer modal makes the prior entryId stale
    useModal.getState().openModal(ModalType.NOTIFICATION);
    const notificationId = useModal.getState().activeModal?.id;

    useModal.getState().closeModal(suggestionsId);
    expect(useModal.getState().activeModal?.id).toBe(notificationId);
    expect(useModal.getState().activeModal?.type).toBe(ModalType.NOTIFICATION);

    // Closing with the active instance ID closes it cleanly
    useModal.getState().closeModal(notificationId);
    expect(useModal.getState().activeModal).toBeUndefined();
  });
});
