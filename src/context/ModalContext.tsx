import React, { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { ModalType, ModalPayloadMap, ActiveModal, ToastData, ToastVariant } from '../types';

interface ModalContextType {
  isDialogOpen: boolean;
  activeModal: ActiveModal;
  openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => void;
  closeModal: () => void;
  notificationToast?: ToastData;
  triggerToast: (message: string, subtext?: string, variant?: ToastVariant) => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export const ModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeModal, setActiveModal] = useState<ActiveModal>();
  const [notificationToast, setNotificationToast] = useState<ToastData>();
  const toastTimeoutRef = useRef<NodeJS.Timeout>();

  const openModal = useCallback(<T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => {
    setActiveModal({ type, payload } as ActiveModal);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(undefined);
  }, []);

  const triggerToast = useCallback((message: string, subtext?: string, variant: ToastVariant = 'info') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setNotificationToast({ message, subtext, variant });
    toastTimeoutRef.current = setTimeout(() => {
      setNotificationToast(undefined);
      toastTimeoutRef.current = undefined;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const isDialogOpen = activeModal !== undefined;

  // Prevent background page scrolling and disable scrollbar when any modal is open
  useEffect(() => {
    if (isDialogOpen) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalBodyOverflowY = document.body.style.overflowY;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      const originalHtmlOverflowY = document.documentElement.style.overflowY;
      const originalBodyPaddingRight = document.body.style.paddingRight;
      const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;

      document.documentElement.style.overflow = 'hidden';
      document.documentElement.style.overflowY = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.overflowY = 'hidden';
      document.documentElement.classList.add('modal-open');
      document.body.classList.add('modal-open');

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
        document.body.style.paddingRight = originalBodyPaddingRight;
      };
    }
  }, [isDialogOpen]);

  const value = useMemo(
    () => ({
      isDialogOpen,
      activeModal,
      openModal,
      closeModal,
      notificationToast,
      triggerToast,
    }),
    [isDialogOpen, activeModal, openModal, closeModal, notificationToast, triggerToast]
  );

  return (
    <ModalContext.Provider value={value}>
      {children}
    </ModalContext.Provider>
  );
};

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};
