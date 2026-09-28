import React, { Suspense, useState, useEffect } from 'react';
import { useModal } from '../../hooks';
import { ActiveModal, ModalType, ModalPayloadMap } from '../../types';
import { MODAL_REGISTRY } from './modalRegistry';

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

  const handleExitComplete = () => {
    setRenderedModal((current) => (activeModal ? current : undefined));
    notifyExitComplete();
  };

  return (
    <Suspense fallback={undefined}>
      {renderModalInstance(renderedModal.type, renderedModal.payload, {
        isOpen,
        onClose: closeModal,
        onExitComplete: handleExitComplete,
      })}
    </Suspense>
  );
};
