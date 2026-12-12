import React from 'react';
import { ModalType, ModalPayloadMap, BaseModalProps } from '#shared/types';

export type ModalRegistryMap = {
  [K in ModalType]: (props: BaseModalProps<ModalPayloadMap[K]>) => React.ReactNode;
};

const lazyModal = <P>(
  loader: () => Promise<{ default: React.ComponentType<BaseModalProps<P>> }>,
): ((props: BaseModalProps<P>) => React.ReactNode) => {
  const LazyComponent = React.lazy(loader);
  return (props) => React.createElement(LazyComponent, props);
};

export const MODAL_REGISTRY: ModalRegistryMap = {
  [ModalType.ACTIVITY_DETAIL]: lazyModal(() =>
    import('#domains/activities/ui/ActivityDetailModal').then((m) => ({
      default: m.ActivityDetailModalDialog,
    })),
  ),
  [ModalType.AUTH]: lazyModal(() => import('#domains/auth/ui/AuthModal').then((m) => ({ default: m.AuthModal }))),
  [ModalType.ADD_ACTIVITY]: lazyModal(() =>
    import('#domains/activities/ui/AddActivityModal').then((m) => ({
      default: m.AddActivityModal,
    })),
  ),
  [ModalType.SUGGESTIONS]: lazyModal(() =>
    import('#domains/suggestions/ui/SuggestionsModal').then((m) => ({
      default: m.SuggestionsModal,
    })),
  ),
  [ModalType.CITY_SELECTOR]: lazyModal(() =>
    import('#domains/places/ui/CitySelectorModal').then((m) => ({
      default: m.CitySelectorModal,
    })),
  ),
  [ModalType.CITY_SWITCH_CONFIRM]: lazyModal(() =>
    import('#domains/places/ui/CitySwitchConfirmModal').then((m) => ({
      default: m.CitySwitchConfirmModal,
    })),
  ),
  [ModalType.VENUE_MAP]: lazyModal(() =>
    import('#domains/places/ui/VenueMapModal').then((m) => ({
      default: m.VenueMapModal,
    })),
  ),
  [ModalType.NOTIFICATION]: lazyModal(() =>
    import('#domains/notifications/ui/NotificationModal').then((m) => ({
      default: m.NotificationModal,
    })),
  ),
};
