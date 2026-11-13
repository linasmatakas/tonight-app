import React from 'react';
import { ModalType, ModalPayloadMap, BaseModalProps } from '#shared/types';

export type ModalRegistryMap = {
  [K in ModalType]: (props: BaseModalProps<ModalPayloadMap[K]>) => React.ReactNode;
};

const lazyModal = <P>(
  loader: () => Promise<{ default: React.ComponentType<BaseModalProps<P>> }>
): ((props: BaseModalProps<P>) => React.ReactNode) => {
  const LazyComponent = React.lazy(loader);
  return (props) => React.createElement(LazyComponent, props);
};

export const MODAL_REGISTRY: ModalRegistryMap = {
  [ModalType.AUTH]: lazyModal(() =>
    import('#features/auth/AuthModal').then((m) => ({ default: m.AuthModal }))
  ),
  [ModalType.ADD_ACTIVITY]: lazyModal(() =>
    import('#features/activities/AddActivityModal').then((m) => ({
      default: m.AddActivityModal,
    }))
  ),
  [ModalType.SUGGESTIONS]: lazyModal(() =>
    import('#features/suggestions/SuggestionsModal').then((m) => ({
      default: m.SuggestionsModal,
    }))
  ),
  [ModalType.CITY_SELECTOR]: lazyModal(() =>
    import('#features/places/CitySelectorModal').then((m) => ({
      default: m.CitySelectorModal,
    }))
  ),
  [ModalType.VENUE_MAP]: lazyModal(() =>
    import('#features/places/VenueMapModal').then((m) => ({
      default: m.VenueMapModal,
    }))
  ),
  [ModalType.NOTIFICATION]: lazyModal(() =>
    import('#features/notifications/NotificationModal').then((m) => ({
      default: m.NotificationModal,
    }))
  ),
};
