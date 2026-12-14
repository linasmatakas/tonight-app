import React, { Suspense, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useBodyScrollLock } from '#shared/hooks/ui';
import { useModal } from '#shared/store/ui';
import { ActiveModalState } from '#shared/types';
import { ModalBackdropProvider } from '#shared/ui/overlays/Modal';
import { MODAL_REGISTRY } from './modalRegistry';
import { ModalSkeleton } from './ModalSkeleton';
import { ANIMATION_DURATION } from '#shared/utils/animations';

export function ModalContainer() {
  const isDialogOpen = useModal((s) => s.isDialogOpen);
  const modalLayers = useModal((s) => s.modalLayers);
  const actionClose = useModal((s) => s.closeModal);
  const actionResolve = useModal((s) => s.resolvePrompt);
  const notifyExitComplete = useModal((s) => s.notifyExitComplete);

  // Retain the last top-most modal while the final overlay plays its exit transition.
  const [exitingModal, setExitingModal] = useState<ActiveModalState | undefined>(modalLayers[modalLayers.length - 1]);

  useEffect(() => {
    if (modalLayers.length > 0) {
      setExitingModal(modalLayers[modalLayers.length - 1]);
    } else if (!isDialogOpen) {
      setExitingModal(undefined);
    }
  }, [modalLayers, isDialogOpen]);

  // Prevent background page scrolling and layout shifts while any modal is open or exiting
  useBodyScrollLock(isDialogOpen);

  const isAnyOpen = modalLayers.length > 0;
  let layersToRender: readonly ActiveModalState[] = [];
  if (isAnyOpen) {
    layersToRender = modalLayers;
  } else if (isDialogOpen && exitingModal) {
    layersToRender = [exitingModal];
  }

  if (layersToRender.length === 0) {
    return undefined;
  }

  const actionExitComplete = () => {
    if (useModal.getState().modalLayers.length === 0) {
      setExitingModal(undefined);
    }
    notifyExitComplete();
  };

  return (
    <>
      {/* 1. Shared Backdrop: Persists across Suspense and stacked prompt transitions */}
      <AnimatePresence>
        {isAnyOpen && (
          <motion.div
            key="shared-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: ANIMATION_DURATION.OVERLAY }}
            className="fixed inset-0 bg-modal-overlay backdrop-blur-md z-modal pointer-events-auto"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* 2. Mounted Overlay Stack: Underlying layers stay mounted (inert & hidden) while prompts stack above */}
      {layersToRender.map((layer, index) => {
        const isTopLayer = index === layersToRender.length - 1;
        const actionCloseLayer = () => {
          actionClose(layer.id);
        };
        const actionResolveLayer = layer.isPrompt
          ? <TResult = boolean,>(value: TResult) => {
              actionResolve(value, layer.id);
            }
          : undefined;
        return (
          <ModalBackdropProvider key={layer.id} isActiveLayer={isTopLayer}>
            <Suspense fallback={isTopLayer && isAnyOpen ? <ModalSkeleton onClose={actionCloseLayer} /> : undefined}>
              {layer.renderWith((type, payload) =>
                MODAL_REGISTRY[type]({
                  isOpen: isAnyOpen,
                  isPrompt: layer.isPrompt,
                  onClose: actionCloseLayer,
                  onResolve: actionResolveLayer,
                  onExitComplete: isTopLayer ? actionExitComplete : undefined,
                  payload,
                }),
              )}
            </Suspense>
          </ModalBackdropProvider>
        );
      })}
    </>
  );
}
