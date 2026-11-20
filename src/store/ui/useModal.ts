import { create } from 'zustand';
import {
  ActiveModal,
  ModalPayloadMap,
  ModalType,
} from '#shared/types';

export interface ModalStoreState {
  isDialogOpen: boolean;
  activeModal?: ActiveModal;
  openModal: <T extends ModalType>(
    type: T,
    payload?: ModalPayloadMap[T]
  ) => void;
  closeModal: () => void;
  notifyExitComplete: () => void;
}

let exitSafetyTimer: ReturnType<typeof setTimeout> | undefined;

function clearExitSafetyTimer() {
  if (exitSafetyTimer !== undefined) {
    clearTimeout(exitSafetyTimer);
    exitSafetyTimer = undefined;
  }
}

/**
 * Global Zustand store orchestrating active modal overlays and exit transitions.
 * Use selectors (`useModal((s) => s.openModal)`) in trigger-only callers so
 * opening or closing modals never re-renders the surrounding UI tree.
 */
export const useModal = create<ModalStoreState>((set, get) => ({
  isDialogOpen: false,
  activeModal: undefined,

  openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => {
    clearExitSafetyTimer();
    set({
      isDialogOpen: true,
      activeModal: {
        type,
        renderWith: (renderModal) => renderModal(type, payload),
      },
    });
  },

  closeModal: () => {
    if (!get().activeModal) {
      return;
    }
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
}));
