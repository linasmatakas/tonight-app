import React, { Suspense, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useModal } from '../../hooks';
import { ActiveModal, ModalType, ModalPayloadMap } from '../../types';
import { ModalBackdropContext } from '../../context/modalContextDef';
import { MODAL_REGISTRY } from './modalRegistry';
import { ModalSkeleton } from '../ui';

const renderModalInstance = <T extends ModalType>(
  type: T,
  payload: ModalPayloadMap[T],
  props: { isOpen: boolean; onClose: () => void; onExitComplete?: () => void }
) => {
  const Component = MODAL_REGISTRY[type];
  return <Component {...props} payload={payload} />;
};

export const ModalContainer: React.FC = () => {
  const { activeModal, closeModal, notifyExitComplete } = useModal();

  // Keep track of the currently rendering modal so that when activeModal becomes undefined,
  // the modal component stays mounted while playing its exit animation.
  const [renderedModal, setRenderedModal] = useState<ActiveModal>(activeModal);

  useEffect(() => {
    if (activeModal) {
      setRenderedModal(activeModal);
    }
  }, [activeModal]);

  if (!renderedModal) {
    return undefined;
  }

  const isOpen = Boolean(activeModal && activeModal.type === renderedModal.type);

  const actionExitComplete = () => {
    setRenderedModal((current) => (activeModal ? current : undefined));
    notifyExitComplete();
  };

  const actionClose = closeModal;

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
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 pointer-events-auto"
            onClick={actionClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* 2. Dialog Card: Swaps from tall skeleton to resolved modal on top of the shared backdrop */}
      <Suspense fallback={<ModalSkeleton onClose={actionClose} />}>
        {renderModalInstance(renderedModal.type, renderedModal.payload, {
          isOpen,
          onClose: actionClose,
          onExitComplete: actionExitComplete,
        })}
      </Suspense>
    </ModalBackdropContext.Provider>
  );
};
