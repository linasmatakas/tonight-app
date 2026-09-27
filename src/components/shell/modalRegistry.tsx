import React from 'react';
import { ModalType, ModalPayloadMap, BaseModalProps, ActiveModal } from '../../types';

const MODAL_COMPONENTS: {
  [K in ModalType]: React.LazyExoticComponent<React.ComponentType<BaseModalProps<ModalPayloadMap[K]>>>;
} = {
  [ModalType.AUTH]: React.lazy(() =>
    import('../features/auth/AuthModal').then((m) => ({ default: m.AuthModal }))
  ),
  [ModalType.ADD_ACTIVITY]: React.lazy(() =>
    import('../features/activities/AddActivityModal').then((m) => ({ default: m.AddActivityModal }))
  ),
  [ModalType.SUGGESTIONS]: React.lazy(() =>
    import('../features/suggestions/SuggestionsModal').then((m) => ({ default: m.SuggestionsModal }))
  ),
  [ModalType.CITY_SELECTOR]: React.lazy(() =>
    import('../features/places/CitySelectorModal').then((m) => ({ default: m.CitySelectorModal }))
  ),
  [ModalType.VENUE_MAP]: React.lazy(() =>
    import('../features/places/VenueMapModal').then((m) => ({ default: m.VenueMapModal }))
  ),
  [ModalType.NOTIFICATION]: React.lazy(() =>
    import('../features/notifications/NotificationModal').then((m) => ({ default: m.NotificationModal }))
  ),
};

export interface ModalDispatcherProps {
  modal: NonNullable<ActiveModal>;
  isOpen: boolean;
  onClose: () => void;
  onExitComplete?: () => void;
}

const renderModal = <K extends ModalType>(
  type: K,
  payload: ModalPayloadMap[K],
  commonProps: { isOpen: boolean; onClose: () => void; onExitComplete?: () => void }
) => {
  const Component = MODAL_COMPONENTS[type];
  return <Component {...commonProps} payload={payload} />;
};

export const ModalDispatcher: React.FC<ModalDispatcherProps> = ({
  modal,
  isOpen,
  onClose,
  onExitComplete,
}) => {
  return renderModal(modal.type, modal.payload, { isOpen, onClose, onExitComplete });
};
