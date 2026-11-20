import { create } from 'zustand';
import { ToastItem, ToastOptions, ToastVariant } from '#shared/types';
import { calculateToastDuration } from '#shared/utils/toastTiming';

export interface ToastStoreState {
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

/**
 * Global Zustand store for in-app toast notifications.
 * Use selectors (`useToast((s) => s.triggerToast)`) in trigger-only callers so
 * enqueueing or dismissing toasts never re-renders the surrounding UI tree.
 */
export const useToast = create<ToastStoreState>((set) => ({
  toasts: [],

  dismissToast: (id: string) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  clearToasts: () => {
    set({ toasts: [] });
  },

  triggerToast: (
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

    set((state) => {
      // Keep up to 4 concurrent active toasts stacked cleanly
      const next = [...state.toasts, newToast];
      return {
        toasts: next.length > 4 ? next.slice(next.length - 4) : next,
      };
    });

    return id;
  },
}));
