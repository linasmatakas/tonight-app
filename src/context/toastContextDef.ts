import { createContext } from 'react';
import { ToastItem, ToastOptions, ToastVariant } from '../types/toast';

export interface ToastContextType {
  toasts: ToastItem[];
  triggerToast: (
    message: string,
    subtext?: string,
    variant?: ToastVariant,
    options?: ToastOptions
  ) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined);
