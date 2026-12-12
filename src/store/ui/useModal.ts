import { create } from 'zustand';
import { ActiveModal, AuthPromptReason, CitySwitchConfirmPayload, ModalPayloadMap, ModalType } from '#shared/types';

export interface OpenAuthGateOptions {
  afterAuth?: () => Promise<void>;
}

export interface ModalStoreState {
  isDialogOpen: boolean;
  activeModal?: ActiveModal;
  openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => void;
  openAuthGate: (reason?: AuthPromptReason, options?: OpenAuthGateOptions) => Promise<boolean>;
  detachAuthGate: (gateId: number | undefined) => () => void;
  cancelAuthGate: (gateId: number | undefined) => boolean;
  openCitySwitchConfirm: (payload: Omit<CitySwitchConfirmPayload, 'gateId'>) => Promise<boolean>;
  detachCitySwitchConfirm: (gateId: number | undefined) => () => void;
  cancelCitySwitchConfirm: (gateId: number | undefined) => boolean;
  closeModal: () => void;
  notifyExitComplete: () => void;
}

interface PendingModalGate {
  id: number;
  resolve: (accepted: boolean) => void;
}

let exitSafetyTimer: ReturnType<typeof setTimeout> | undefined;
let nextModalGateId = 1;
let pendingModalGate: PendingModalGate | undefined;
let suspendedModal: ActiveModal;

function isGateModalType(type: ModalType): boolean {
  return type === ModalType.AUTH || type === ModalType.CITY_SWITCH_CONFIRM;
}

function clearExitSafetyTimer() {
  if (exitSafetyTimer !== undefined) {
    clearTimeout(exitSafetyTimer);
    exitSafetyTimer = undefined;
  }
}

function dismissPendingModalGate() {
  if (!pendingModalGate) {
    return;
  }
  const previous = pendingModalGate;
  pendingModalGate = undefined;
  previous.resolve(false);
}

function settlePendingModalGate(gateId: number | undefined, accepted: boolean): boolean {
  if (gateId === undefined || !pendingModalGate || pendingModalGate.id !== gateId) {
    return false;
  }
  const current = pendingModalGate;
  pendingModalGate = undefined;
  current.resolve(accepted);
  return true;
}

/**
 * Global Zustand store orchestrating active modal overlays and exit transitions.
 * Use selectors (`useModal((s) => s.openModal)`) in trigger-only callers so
 * opening or closing modals never re-renders the surrounding UI tree.
 */
export const useModal = create<ModalStoreState>((set, get) => {
  const detachGate = (gateId: number | undefined, preserveSuspendedModal: boolean) => {
    if (!preserveSuspendedModal) {
      suspendedModal = undefined;
    }
    if (gateId === undefined || !pendingModalGate || pendingModalGate.id !== gateId) {
      return () => {
        if (preserveSuspendedModal && get().activeModal?.type === ModalType.AUTH) {
          suspendedModal = undefined;
        }
      };
    }
    const current = pendingModalGate;
    pendingModalGate = undefined;
    let settled = false;
    return () => {
      if (settled) {
        return;
      }
      settled = true;
      if (preserveSuspendedModal && get().activeModal?.type === ModalType.AUTH) {
        suspendedModal = undefined;
      }
      current.resolve(true);
    };
  };

  const cancelGate = (gateId: number | undefined): boolean => {
    const settled = settlePendingModalGate(gateId, false);
    if (settled && suspendedModal) {
      const modalToRestore = suspendedModal;
      suspendedModal = undefined;
      clearExitSafetyTimer();
      set({ isDialogOpen: true, activeModal: modalToRestore });
      return true;
    }
    suspendedModal = undefined;
    return false;
  };

  return {
    isDialogOpen: false,
    activeModal: undefined,

    openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => {
      suspendedModal = undefined;
      dismissPendingModalGate();
      clearExitSafetyTimer();
      set({
        isDialogOpen: true,
        activeModal: {
          type,
          renderWith: (renderModal) => renderModal(type, payload),
        },
      });
    },

    openAuthGate: (reason?: AuthPromptReason, options?: OpenAuthGateOptions) => {
      const callerModal = get().activeModal;
      if (callerModal && !isGateModalType(callerModal.type)) {
        suspendedModal = callerModal;
      }
      dismissPendingModalGate();
      clearExitSafetyTimer();
      const gateId = nextModalGateId++;
      return new Promise<boolean>((resolve) => {
        pendingModalGate = { id: gateId, resolve };
        const payload: ModalPayloadMap[ModalType.AUTH] = {
          reason,
          gateId,
          afterAuth: options?.afterAuth,
        };
        set({
          isDialogOpen: true,
          activeModal: {
            type: ModalType.AUTH,
            renderWith: (renderModal) => renderModal(ModalType.AUTH, payload),
          },
        });
      });
    },

    detachAuthGate: (gateId: number | undefined) => detachGate(gateId, true),

    cancelAuthGate: (gateId: number | undefined) => cancelGate(gateId),

    openCitySwitchConfirm: (options: Omit<CitySwitchConfirmPayload, 'gateId'>) => {
      const callerModal = get().activeModal;
      if (callerModal && !isGateModalType(callerModal.type)) {
        suspendedModal = callerModal;
      }
      dismissPendingModalGate();
      clearExitSafetyTimer();
      const gateId = nextModalGateId++;
      return new Promise<boolean>((resolve) => {
        pendingModalGate = { id: gateId, resolve };
        const payload: ModalPayloadMap[ModalType.CITY_SWITCH_CONFIRM] = {
          ...options,
          gateId,
        };
        set({
          isDialogOpen: true,
          activeModal: {
            type: ModalType.CITY_SWITCH_CONFIRM,
            renderWith: (renderModal) => renderModal(ModalType.CITY_SWITCH_CONFIRM, payload),
          },
        });
      });
    },

    detachCitySwitchConfirm: (gateId: number | undefined) => detachGate(gateId, false),

    cancelCitySwitchConfirm: (gateId: number | undefined) => cancelGate(gateId),

    closeModal: () => {
      const current = get().activeModal;
      if (!current) {
        return;
      }
      const wasActiveGate = isGateModalType(current.type) && pendingModalGate !== undefined;
      dismissPendingModalGate();
      if (wasActiveGate && suspendedModal) {
        const modalToRestore = suspendedModal;
        suspendedModal = undefined;
        clearExitSafetyTimer();
        set({ isDialogOpen: true, activeModal: modalToRestore });
        return;
      }
      suspendedModal = undefined;
      clearExitSafetyTimer();
      set({ activeModal: undefined, isDialogOpen: true });
      // Safety fallback: ensure exiting state clears if animation complete callback fails
      exitSafetyTimer = setTimeout(() => {
        exitSafetyTimer = undefined;
        if (!get().activeModal) {
          set({ isDialogOpen: false });
        }
      }, 600);
    },

    notifyExitComplete: () => {
      clearExitSafetyTimer();
      if (!get().activeModal) {
        set({ isDialogOpen: false });
      }
    },
  };
});
