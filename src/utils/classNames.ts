import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const customTwMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ['tight', 'inline', 'field', 'form', 'section', 'card', 'modal'],
      radius: ['tooltip', 'control', 'surface'],
      text: ['nano', 'micro', 'caption', 'body-small', 'body', 'subtitle', 'title'],
      'font-weight': ['body', 'label', 'emphasis', 'heading'],
    },
    classGroups: {
      z: [{ z: ['modal', 'dropdown', 'tooltip'] }],
    },
  },
});

/**
 * Conditionally joins class names and resolves conflicting Tailwind utility classes
 * (including custom typography, spacing, radius, and z-index tokens) without `!important`.
 */
export function cn(...inputs: ClassValue[]): string {
  return customTwMerge(clsx(inputs));
}
