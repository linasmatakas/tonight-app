import React, { Suspense, useState, useEffect } from 'react';
import { useModal } from '../../hooks';
import { ActiveModal } from '../../types';
import { ModalDispatcher } from './modalRegistry';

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

  const handleExitComplete = () => {
    setRenderedModal((current) => (activeModal ? current : undefined));
    notifyExitComplete();
  };

  return (
    <Suspense fallback={undefined}>
      <ModalDispatcher
        modal={renderedModal}
        isOpen={isOpen}
        onClose={closeModal}
        onExitComplete={handleExitComplete}
      />
    </Suspense>
  );
};
