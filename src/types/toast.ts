export enum ToastVariant {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}

/**
 * Standard durations for toasts across the application (in milliseconds).
 * Default variant durations already include dynamic reading bonuses based on character length.
 * Use these constants when an explicit custom duration or persistent state is desired.
 */
export const TOAST_TIMING = {
  SHORT: 3500,
  DEFAULT: 5000,
  PERSISTENT_NOTICE: 9000,
  STICKY: 0,
} as const;

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  duration?: number;
  dismissible?: boolean;
  action?: ToastAction;
}

export interface ToastItem {
  id: string;
  message: string;
  subtext?: string;
  variant: ToastVariant;
  duration: number;
  dismissible: boolean;
  action?: ToastAction;
  createdAt: number;
}
