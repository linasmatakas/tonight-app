/**
 * Authentication Domain Error Resolution
 *
 * Categorizes auth/profile errors to appropriate form fields and user-friendly messages.
 */

import { AuthFormField, AuthDomainError } from '../types';

export const resolveAuthError = (
  error: unknown,
  fallbackMessage = 'Authentication failed'
): AuthDomainError => {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : fallbackMessage;
  const lower = message.toLowerCase();

  if (lower.includes('email')) {
    return { field: AuthFormField.EMAIL, message };
  }
  if (lower.includes('password')) {
    return { field: AuthFormField.PASSWORD, message };
  }
  if (lower.includes('code') || lower.includes('verification')) {
    return { field: AuthFormField.CODE, message };
  }
  if (lower.includes('alias')) {
    return { field: AuthFormField.ALIAS, message };
  }
  if (lower.includes('display') || lower.includes('name')) {
    return { field: AuthFormField.DISPLAY_NAME, message };
  }
  return { field: AuthFormField.GENERAL, message };
};
