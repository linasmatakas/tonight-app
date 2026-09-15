/**
 * Authentication Domain Error Resolution
 *
 * Categorizes auth/profile errors to appropriate form fields and user-friendly messages.
 */

import { AuthFormField, AuthFormFieldEnum } from '../types';

export type { AuthFormField };

export interface AuthDomainError {
  field: AuthFormField;
  message: string;
}

export function resolveAuthError(error: unknown, fallbackMessage = 'Authentication failed'): AuthDomainError {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : fallbackMessage;
  const lower = message.toLowerCase();

  if (lower.includes('email')) {
    return { field: AuthFormFieldEnum.EMAIL, message };
  }
  if (lower.includes('password')) {
    return { field: AuthFormFieldEnum.PASSWORD, message };
  }
  if (lower.includes('code') || lower.includes('verification')) {
    return { field: AuthFormFieldEnum.CODE, message };
  }
  if (lower.includes('alias')) {
    return { field: AuthFormFieldEnum.ALIAS, message };
  }
  if (lower.includes('display') || lower.includes('name')) {
    return { field: AuthFormFieldEnum.DISPLAY_NAME, message };
  }
  return { field: AuthFormFieldEnum.GENERAL, message };
}
