import { createContext } from 'react';
import { ModalType, ModalPayloadMap, ActiveModal } from '#shared/types';

export interface ModalContextType {
  isDialogOpen: boolean;
  activeModal: ActiveModal;
  openModal: <T extends ModalType>(type: T, payload?: ModalPayloadMap[T]) => void;
  closeModal: () => void;
  notifyExitComplete: () => void;
}

export const ModalContext = createContext<ModalContextType | undefined>(undefined);
export const ModalBackdropContext = createContext<boolean>(false);
