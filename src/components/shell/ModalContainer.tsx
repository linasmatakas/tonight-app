import React, { Suspense, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useModal } from '#shared/store/ui';
import { ActiveModal } from '#shared/types';
import { ModalBackdropProvider } from '#shared/ui/overlays/Modal';
import { MODAL_REGISTRY } from './modalRegistry';
import { ModalSkeleton } from './ModalSkeleton';
import { ANIMATION_DURATION } from '#shared/utils/animations';

export function ModalContainer() {
  const isDialogOpen = useModal((s) => s.isDialogOpen);
  const activeModal = useModal((s) => s.activeModal);
  const actionClose = useModal((s) => s.closeModal);
  const notifyExitComplete = useModal((s) => s.notifyExitComplete);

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

  // Prevent background page scrolling and layout shifts while any modal is open or exiting
  useEffect(() => {
    if (!isDialogOpen) {
      return;
    }

    const originalBodyOverflow = document.body.style.overflow;
    const originalBodyOverflowY = document.body.style.overflowY;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const originalHtmlOverflowY = document.documentElement.style.overflowY;
    const originalBodyPaddingRight = document.body.style.paddingRight;
    const scrollBarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.overflowY = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overflowY = 'hidden';
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    document.documentElement.style.setProperty(
      '--scrollbar-compensation',
      `${scrollBarWidth}px`
    );

    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    }

    return () => {
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.documentElement.style.overflowY = originalHtmlOverflowY;
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.overflowY = originalBodyOverflowY;
      document.documentElement.classList.remove('modal-open');
      document.body.classList.remove('modal-open');
      document.documentElement.style.removeProperty('--scrollbar-compensation');
      document.body.style.paddingRight = originalBodyPaddingRight;
    };
  }, [isDialogOpen]);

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
    <ModalBackdropProvider>
      {/* 1. Shared Backdrop: Persists across Suspense fallback -> resolved modal transitions */}
      <AnimatePresence>
        {isOpen && (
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

      {/* 2. Dialog Card: Swaps from tall skeleton to resolved modal on top of the shared backdrop */}
      <Suspense
        fallback={
          isOpen ? <ModalSkeleton onClose={actionClose} /> : undefined
        }
      >
        {currentModal.renderWith((type, payload) =>
          MODAL_REGISTRY[type]({
            isOpen,
            onClose: actionClose,
            onExitComplete: actionExitComplete,
            payload,
          })
        )}
      </Suspense>
    </ModalBackdropProvider>
  );
}
