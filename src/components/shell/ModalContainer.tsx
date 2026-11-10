import React, { Suspense, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useModal } from '#shared/hooks';
import {
  ActiveModal,
  BaseModalProps,
  ModalType,
  ModalPayloadMap,
} from '#shared/types';
import { ModalBackdropContext } from '#context/modalContextDef';
import { MODAL_REGISTRY } from './modalRegistry';
import { ModalSkeleton } from './ModalSkeleton';
import { ANIMATION_DURATION } from '#shared/utils/animations';

const renderModalInstance = <T extends ModalType>(
  type: T,
  payload: ModalPayloadMap[T],
  props: Omit<BaseModalProps<ModalPayloadMap[T]>, 'payload'>
) => {
  // Narrow correlated union lookup (TS #30581) so JSX does not intersect contravariant payload props across all modals
  const Component = MODAL_REGISTRY[type] as React.ComponentType<
    BaseModalProps<ModalPayloadMap[T]>
  >;
  return <Component {...props} payload={payload} />;
};

export function ModalContainer() {
  const { isDialogOpen, activeModal, closeModal: actionClose, notifyExitComplete } = useModal();

  // Keep track of the currently rendering modal so that when activeModal becomes undefined,
  // the modal component stays mounted while playing its exit animation.
  const [renderedModal, setRenderedModal] = useState<ActiveModal>(activeModal);

  useEffect(() => {
    if (activeModal) {
      setRenderedModal(activeModal);
    } else if (!isDialogOpen) {
      setRenderedModal(undefined);
    }
  }, [activeModal, isDialogOpen]);

  const currentModal = activeModal ?? (isDialogOpen ? renderedModal : undefined);

  if (!currentModal) {
    return undefined;
  }

  const isOpen = Boolean(activeModal && activeModal.type === currentModal.type);

  const actionExitComplete = () => {
    setRenderedModal((current) => (activeModal ? current : undefined));
    notifyExitComplete();
  };

  return (
    <ModalBackdropContext.Provider value={true}>
      {/* 1. Shared Backdrop: Persists across Suspense fallback -> resolved modal transitions */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="shared-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: ANIMATION_DURATION.OVERLAY }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 pointer-events-auto"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* 2. Dialog Card: Swaps from tall skeleton to resolved modal on top of the shared backdrop */}
      <Suspense fallback={isOpen ? <ModalSkeleton onClose={actionClose} /> : undefined}>
        {renderModalInstance(currentModal.type, currentModal.payload, {
          isOpen,
          onClose: actionClose,
          onExitComplete: actionExitComplete,
        })}
      </Suspense>
    </ModalBackdropContext.Provider>
  );
};
