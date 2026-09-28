import { useContext } from 'react';
import { ToastContext, ToastContextType } from '../context/toastContextDef';

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
