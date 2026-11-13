import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ModalType,
  ModalPayloadMap,
  ActiveModal,
} from '#shared/types';
import { ModalContext } from './modalContextDef';

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [activeModal, setActiveModal] = useState<ActiveModal>();
  const [isExiting, setIsExiting] = useState(false);
  const exitSafetyTimerRef = useRef<NodeJS.Timeout>(undefined);

  const openModal = useCallback(<T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => {
    if (exitSafetyTimerRef.current) {
      clearTimeout(exitSafetyTimerRef.current);
      exitSafetyTimerRef.current = undefined;
    }
    setIsExiting(false);
    setActiveModal({
      type,
      renderWith: (renderModal) => renderModal(type, payload),
    });
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal((current) => {
      if (current) {
        setIsExiting(true);
      }
      return undefined;
    });
  }, []);

  const notifyExitComplete = useCallback(() => {
    if (exitSafetyTimerRef.current) {
      clearTimeout(exitSafetyTimerRef.current);
      exitSafetyTimerRef.current = undefined;
    }
    setIsExiting(false);
  }, []);

  // Safety fallback: ensure exiting state clears if animation complete callback fails
  useEffect(() => {
    if (isExiting) {
      exitSafetyTimerRef.current = setTimeout(() => {
        setIsExiting(false);
      }, 600);
      return () => {
        if (exitSafetyTimerRef.current) {
          clearTimeout(exitSafetyTimerRef.current);
          exitSafetyTimerRef.current = undefined;
        }
      };
    }
  }, [isExiting]);

  const isDialogOpen = activeModal !== undefined || isExiting;

  // Prevent background page scrolling and prevent layout shifts when any modal is open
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

      document.documentElement.style.setProperty('--scrollbar-compensation', `${scrollBarWidth}px`);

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
        document.documentElement.style.removeProperty('--scrollbar-compensation');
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
      notifyExitComplete,
    }),
    [isDialogOpen, activeModal, openModal, closeModal, notifyExitComplete]
  );

  return (
    <ModalContext.Provider value={value}>
      {children}
    </ModalContext.Provider>
  );
};
