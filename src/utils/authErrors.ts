/**
 * Authentication Domain Error Resolution
 *
 * Categorizes auth/profile errors to appropriate form fields and user-friendly messages.
 */

export type AuthFormField = 'email' | 'password' | 'code' | 'alias' | 'displayName' | 'general';

export interface AuthDomainError {
  field: AuthFormField;
  message: string;
}

export function resolveAuthError(error: unknown, fallbackMessage = 'Authentication failed'): AuthDomainError {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : fallbackMessage;
  const lower = message.toLowerCase();

  if (lower.includes('email')) {
    return { field: 'email', message };
  }
  if (lower.includes('password')) {
    return { field: 'password', message };
  }
  if (lower.includes('code') || lower.includes('verification')) {
    return { field: 'code', message };
  }
  if (lower.includes('alias')) {
    return { field: 'alias', message };
  }
  if (lower.includes('display') || lower.includes('name')) {
    return { field: 'displayName', message };
  }
  return { field: 'general', message };
}
