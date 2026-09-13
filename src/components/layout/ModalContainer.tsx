import React, { useState, useEffect } from 'react';
import { useModal } from '../../context/ModalContext';
import { ModalType } from '../../types';
import { CitySelectorModal } from '../features/places/CitySelectorModal';
import { AuthModal } from '../features/auth/AuthModal';
import { AddActivityModal } from '../features/activities/AddActivityModal';
import { VenueMapModal } from '../features/places/VenueMapModal';
import { NotificationModal } from '../features/notifications/NotificationModal';

const MODAL_REGISTRY: Record<ModalType, React.ComponentType> = {
  [ModalType.CITY_SELECTOR]: CitySelectorModal,
  [ModalType.AUTH]: AuthModal,
  [ModalType.ADD_ACTIVITY]: AddActivityModal,
  [ModalType.VENUE_MAP]: VenueMapModal,
  [ModalType.NOTIFICATION]: NotificationModal,
};

export const ModalContainer: React.FC = () => {
  const { activeModal } = useModal();
  // Retain active modal type briefly during close so exit animations finish smoothly
  const [renderedModalType, setRenderedModalType] = useState<ModalType | null>(null);

  useEffect(() => {
    if (activeModal) {
      setRenderedModalType(activeModal.type);
    } else {
      const timer = setTimeout(() => {
        setRenderedModalType(null);
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [activeModal]);

  if (!renderedModalType) return null;

  const ActiveModalComponent = MODAL_REGISTRY[renderedModalType];
  if (!ActiveModalComponent) return null;

  return <ActiveModalComponent />;
};
