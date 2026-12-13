import { create } from 'zustand';
import { ActiveModal, ActiveModalState, ModalPayloadMap, ModalType } from '#shared/types';

export interface ModalStoreState {
  isDialogOpen: boolean;
  activeModal?: ActiveModal;
  /** Ordered bottom-to-top active overlay layers (`routeModal` base + stacked imperative/prompt modals). */
  modalLayers: readonly ActiveModalState[];
  /** Opens a modal as the active imperative overlay (dismissing any prior imperative modal/prompt). */
  openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => void;
  /**
   * Closes the top-most modal, or a specific modal instance when `entryId` is provided
   * (safely no-oping if that instance was already dismissed or replaced).
   */
  closeModal: (entryId?: number) => void;
  /**
   * Stacks a blocking prompt modal on top of the current overlay and resolves when
   * settled via `resolvePrompt(value)`, or resolves `undefined` if dismissed/replaced.
   */
  promptModal: <T extends ModalType, TResult = boolean>(
    type: T,
    payload?: ModalPayloadMap[T],
  ) => Promise<TResult | undefined>;
  /**
   * Settles a stacked prompt modal with `value`. When `entryId` is provided, resolves
   * only that specific prompt instance (ignoring stale or non-prompt IDs).
   */
  resolvePrompt: <TResult = boolean>(value: TResult, entryId?: number) => void;
  /** Registers a URL route-driven dialog as the base overlay under `ModalContainer`. */
  registerRouteModal: <T extends ModalType>(
    type: T,
    payload: ModalPayloadMap[T] | undefined,
    onDismiss: () => void,
  ) => number;
  /** Unregisters a route-driven dialog on route unmount, clearing any overlays opened on top of it. */
  unregisterRouteModal: (id: number) => void;
  /** Called by `ModalContainer` once the active modal finishes its exit transition. */
  notifyExitComplete: () => void;
}

const EXIT_SAFETY_TIMEOUT_MS = 600;

let nextModalEntryId = 1;
let exitSafetyTimer: ReturnType<typeof setTimeout> | undefined;
let modalStack: readonly ActiveModalState[] = [];
let activeRouteModal: ActiveModalState | undefined;
const promptResolvers = new Map<number, (value: unknown) => void>();

function clearExitSafetyTimer(): void {
  if (exitSafetyTimer !== undefined) {
    clearTimeout(exitSafetyTimer);
    exitSafetyTimer = undefined;
  }
}

function createModalEntry<T extends ModalType>(
  type: T,
  payload?: ModalPayloadMap[T],
  options?: { isPrompt?: boolean; onDismiss?: () => void },
): ActiveModalState {
  const id = nextModalEntryId++;
  return {
    id,
    type,
    isPrompt: options?.isPrompt,
    onDismiss: options?.onDismiss,
    renderWith: (renderModal) => renderModal(type, payload),
  };
}

function resolveModalLayers(): readonly ActiveModalState[] {
  return activeRouteModal ? [activeRouteModal, ...modalStack] : [...modalStack];
}

function settlePromptResolver(entryId: number, value: unknown): void {
  const resolver = promptResolvers.get(entryId);
  if (!resolver) {
    return;
  }
  promptResolvers.delete(entryId);
  resolver(value);
}

function dismissPromptResolvers(entries: readonly ActiveModalState[]): void {
  for (let i = entries.length - 1; i >= 0; i--) {
    settlePromptResolver(entries[i].id, undefined);
  }
}

/**
 * Global modal overlay store with three clear surfaces:
 * - Normal modals: `openModal` / `closeModal`
 * - Stacked workflow prompts: `promptModal` / `resolvePrompt`
 * - Route-driven base dialogs: `registerRouteModal` / `unregisterRouteModal`
 *
 * Use selectors (`useModal((s) => s.openModal)`) in trigger-only callers so
 * opening or closing modals never re-renders the surrounding UI tree.
 */
export const useModal = create<ModalStoreState>((set, get) => {
  const scheduleExitSafetyFallback = () => {
    clearExitSafetyTimer();
    exitSafetyTimer = setTimeout(() => {
      exitSafetyTimer = undefined;
      if (!get().activeModal) {
        set({ isDialogOpen: false });
      }
    }, EXIT_SAFETY_TIMEOUT_MS);
  };

  const syncActiveOverlay = () => {
    const layers = resolveModalLayers();
    if (layers.length > 0) {
      clearExitSafetyTimer();
      set({
        activeModal: layers[layers.length - 1],
        modalLayers: layers,
        isDialogOpen: true,
      });
      return;
    }

    const wasOpen = get().isDialogOpen || Boolean(get().activeModal);
    set({
      activeModal: undefined,
      modalLayers: [],
      isDialogOpen: wasOpen,
    });
    if (wasOpen) {
      scheduleExitSafetyFallback();
    }
  };

  const popTop = (resolvedValue?: unknown, hasResolvedValue = false) => {
    if (modalStack.length === 0) {
      activeRouteModal?.onDismiss?.();
      return;
    }

    const top = modalStack[modalStack.length - 1];
    modalStack = modalStack.slice(0, -1);
    syncActiveOverlay();
    settlePromptResolver(top.id, hasResolvedValue ? resolvedValue : undefined);
  };

  return {
    isDialogOpen: false,
    activeModal: undefined,
    modalLayers: [],

    openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => {
      const previousStack = modalStack;
      modalStack = [createModalEntry(type, payload)];
      syncActiveOverlay();
      dismissPromptResolvers(previousStack);
    },

    closeModal: (entryId?: number) => {
      if (entryId === undefined) {
        popTop();
        return;
      }

      const target = modalStack.find((entry) => entry.id === entryId);
      if (target) {
        modalStack = modalStack.filter((entry) => entry.id !== entryId);
        syncActiveOverlay();
        settlePromptResolver(target.id, undefined);
        return;
      }

      if (activeRouteModal?.id === entryId) {
        activeRouteModal.onDismiss?.();
      }
    },

    promptModal: <T extends ModalType, TResult = boolean>(
      type: T,
      payload?: ModalPayloadMap[T],
    ): Promise<TResult | undefined> => {
      const top = modalStack[modalStack.length - 1];
      if (top?.isPrompt && top.type === type) {
        return Promise.resolve(undefined);
      }

      const entry = createModalEntry(type, payload, { isPrompt: true });
      return new Promise<TResult | undefined>((resolve) => {
        promptResolvers.set(entry.id, (value) => resolve(value as TResult | undefined));
        modalStack = [...modalStack, entry];
        syncActiveOverlay();
      });
    },

    resolvePrompt: <TResult = boolean>(value: TResult, entryId?: number) => {
      if (entryId === undefined) {
        const top = modalStack[modalStack.length - 1];
        if (!top?.isPrompt) {
          return;
        }
        popTop(value, true);
        return;
      }

      const target = modalStack.find((entry) => entry.id === entryId);
      if (!target?.isPrompt) {
        return;
      }

      modalStack = modalStack.filter((entry) => entry.id !== entryId);
      syncActiveOverlay();
      settlePromptResolver(target.id, value);
    },

    registerRouteModal: <T extends ModalType>(
      type: T,
      payload: ModalPayloadMap[T] | undefined,
      onDismiss: () => void,
    ): number => {
      const entry = createModalEntry(type, payload, { onDismiss });
      activeRouteModal = entry;
      syncActiveOverlay();
      return entry.id;
    },

    unregisterRouteModal: (id: number) => {
      if (!activeRouteModal || activeRouteModal.id !== id) {
        return;
      }
      const orphanedStack = modalStack;
      activeRouteModal = undefined;
      modalStack = [];
      syncActiveOverlay();
      dismissPromptResolvers(orphanedStack);
    },

    notifyExitComplete: () => {
      clearExitSafetyTimer();
      if (!get().activeModal) {
        set({ isDialogOpen: false });
      }
    },
  };
});
