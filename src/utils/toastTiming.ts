import { ToastVariant } from '../types/toast';

/**
 * Calculates default duration in milliseconds for a toast based on its variant
 * plus a dynamic reading bonus scaled to character length.
 * 
 * Rules:
 * - SUCCESS: 3500ms base
 * - INFO: 5000ms base
 * - WARNING: 7000ms base
 * - ERROR: 8500ms base
 * - Reading bonus: 45ms per character (up to 6000ms bonus)
 */
export const calculateToastDuration = (
  variant: ToastVariant,
  message: string,
  subtext?: string
): number => {
  let baseMs = 4000;
  if (variant === ToastVariant.SUCCESS) {
    baseMs = 3500;
  } else if (variant === ToastVariant.INFO) {
    baseMs = 5000;
  } else if (variant === ToastVariant.WARNING) {
    baseMs = 7000;
  } else if (variant === ToastVariant.ERROR) {
    baseMs = 8500;
  }

  const charCount = message.length + (subtext ? subtext.length : 0);
  const readingBonus = Math.min(charCount * 45, 6000);
  return baseMs + readingBonus;
};
