import React from 'react';
import { ModalType, ModalPayloadMap, BaseModalProps } from '#shared/types';

export type ModalComponentMap = {
  [K in ModalType]: React.LazyExoticComponent<
    React.ComponentType<BaseModalProps<ModalPayloadMap[K]>>
  >;
};

export const MODAL_REGISTRY: ModalComponentMap = {
  [ModalType.AUTH]: React.lazy(() =>
    import('#features/auth/AuthModal').then((m) => ({ default: m.AuthModal }))
  ),
  [ModalType.ADD_ACTIVITY]: React.lazy(() =>
    import('#features/activities/AddActivityModal').then((m) => ({
      default: m.AddActivityModal,
    }))
  ),
  [ModalType.SUGGESTIONS]: React.lazy(() =>
    import('#features/suggestions/SuggestionsModal').then((m) => ({
      default: m.SuggestionsModal,
    }))
  ),
  [ModalType.CITY_SELECTOR]: React.lazy(() =>
    import('#features/places/CitySelectorModal').then((m) => ({
      default: m.CitySelectorModal,
    }))
  ),
  [ModalType.VENUE_MAP]: React.lazy(() =>
    import('#features/places/VenueMapModal').then((m) => ({
      default: m.VenueMapModal,
    }))
  ),
  [ModalType.NOTIFICATION]: React.lazy(() =>
    import('#features/notifications/NotificationModal').then((m) => ({
      default: m.NotificationModal,
    }))
  ),
};
