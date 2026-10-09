import React from 'react';
import { ModalType, ModalPayloadMap, BaseModalProps } from '../../types';
import { AuthModal } from '../features/auth/AuthModal';
import { AddActivityModal } from '../features/activities/AddActivityModal';
import { SuggestionsModal } from '../features/suggestions/SuggestionsModal';
import { CitySelectorModal } from '../features/places/CitySelectorModal';
import { VenueMapModal } from '../features/places/VenueMapModal';
import { NotificationModal } from '../features/notifications/NotificationModal';

export type ModalComponentMap = {
  [K in ModalType]: React.ComponentType<BaseModalProps<ModalPayloadMap[K]>>;
};

export const MODAL_REGISTRY: ModalComponentMap = {
  [ModalType.AUTH]: AuthModal,
  [ModalType.ADD_ACTIVITY]: AddActivityModal,
  [ModalType.SUGGESTIONS]: SuggestionsModal,
  [ModalType.CITY_SELECTOR]: CitySelectorModal,
  [ModalType.VENUE_MAP]: VenueMapModal,
  [ModalType.NOTIFICATION]: NotificationModal,
};
