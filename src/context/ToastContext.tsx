import React, { useState, useCallback, useMemo } from 'react';
import { ToastItem, ToastOptions, ToastVariant } from '../types/toast';
import { calculateToastDuration } from '../utils/toastTiming';
import { ToastContext } from './toastContextDef';

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const triggerToast = useCallback(
    (
      message: string,
      subtext?: string,
      variant: ToastVariant = ToastVariant.INFO,
      options?: ToastOptions
    ): string => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration =
        options?.duration !== undefined
          ? options.duration
          : calculateToastDuration(variant, message, subtext);
      const dismissible = options?.dismissible ?? true;

      const newToast: ToastItem = {
        id,
        message,
        subtext,
        variant,
        duration,
        dismissible,
        action: options?.action,
        createdAt: Date.now(),
      };

      setToasts((prev) => {
        // Keep up to 4 concurrent active toasts stacked cleanly
        const next = [...prev, newToast];
        if (next.length > 4) {
          return next.slice(next.length - 4);
        }
        return next;
      });

      return id;
    },
    []
  );

  const value = useMemo(
    () => ({
      toasts,
      triggerToast,
      dismissToast,
      clearToasts,
    }),
    [toasts, triggerToast, dismissToast, clearToasts]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
};
