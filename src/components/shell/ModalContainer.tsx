import React from 'react';
import { AuthModal } from '../features/auth';
import { AddActivityModal } from '../features/activities';
import { SuggestionsModal } from '../features/suggestions';
import { CitySelectorModal, VenueMapModal } from '../features/places';
import { NotificationModal } from '../features/notifications';

export const ModalContainer: React.FC = () => {
  return (
    <>
      <AuthModal />
      <AddActivityModal />
      <SuggestionsModal />
      <CitySelectorModal />
      <VenueMapModal />
      <NotificationModal />
    </>
  );
};
