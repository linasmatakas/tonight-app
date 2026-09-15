import { createContext } from 'react';
import { ModalType, ModalPayloadMap, ActiveModal, ToastData, ToastVariant } from '../types';

export interface ModalContextType {
  isDialogOpen: boolean;
  activeModal: ActiveModal;
  openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => void;
  closeModal: () => void;
  notificationToast?: ToastData;
  triggerToast: (message: string, subtext?: string, variant?: ToastVariant) => void;
}

export const ModalContext = createContext<ModalContextType | undefined>(undefined);
