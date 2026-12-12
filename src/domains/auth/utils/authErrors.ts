/**
 * Authentication Domain Error Resolution
 *
 * Categorizes auth/profile errors to appropriate form fields and structured error codes
 * using typed contracts and HTTP status codes.
 */

import {
  AuthFormField,
  AuthErrorCode,
  AuthDomainError,
  AuthErrorPayload,
  ApiErrorPayload,
  ApiErrorShape,
} from '#shared/types';

export const resolveAuthError = (
  error: ApiErrorShape<AuthErrorPayload> | ApiErrorShape | Error | string,
  fallbackMessage = 'Authentication failed',
): AuthDomainError => {
  if (typeof error === 'string') {
    return { field: AuthFormField.GENERAL, message: error || fallbackMessage };
  }

  const status = 'status' in error ? error.status : 0;
  const rawPayload = 'data' in error && error.data && typeof error.data === 'object' ? error.data : undefined;
  const payload: AuthErrorPayload | ApiErrorPayload | undefined = rawPayload;
  const message = payload?.error || error.message || fallbackMessage;

  // 1. Direct field assignment from structured backend response
  if (payload && 'field' in payload && payload.field) {
    const fieldMap: Record<string, AuthFormField> = {
      email: AuthFormField.EMAIL,
      password: AuthFormField.PASSWORD,
      code: AuthFormField.CODE,
      alias: AuthFormField.ALIAS,
      displayname: AuthFormField.DISPLAY_NAME,
    };
    const matched = fieldMap[payload.field.toLowerCase()];
    if (matched) {
      return { field: matched, message };
    }
  }

  // 2. Structured error codes from verification and auth controllers
  if (payload?.code) {
    if (payload.code === AuthErrorCode.CODE_EXPIRED || payload.code === AuthErrorCode.VERIFICATION_EXPIRED) {
      return {
        field: AuthFormField.CODE,
        message,
        code: AuthErrorCode.CODE_EXPIRED,
        requiresVerification: true,
      };
    }
    if (
      payload.code === AuthErrorCode.INVALID_CODE ||
      payload.code === AuthErrorCode.VERIFICATION_INVALID ||
      payload.code === AuthErrorCode.VERIFICATION_LOCKED ||
      payload.code === AuthErrorCode.VERIFICATION_NOT_FOUND
    ) {
      return {
        field: AuthFormField.CODE,
        message,
        code: AuthErrorCode.INVALID_CODE,
        requiresVerification: true,
      };
    }
    if (
      payload.code === AuthErrorCode.EMAIL_VERIFICATION_REQUIRED ||
      payload.code === AuthErrorCode.VERIFICATION_REQUIRED
    ) {
      return {
        field: AuthFormField.CODE,
        message,
        code: AuthErrorCode.EMAIL_VERIFICATION_REQUIRED,
        requiresVerification: true,
      };
    }
    if (payload.code === AuthErrorCode.USER_EXISTS) {
      return { field: AuthFormField.EMAIL, message, code: AuthErrorCode.USER_EXISTS };
    }
    if (payload.code === AuthErrorCode.INVALID_CREDENTIALS) {
      return { field: AuthFormField.PASSWORD, message, code: AuthErrorCode.INVALID_CREDENTIALS };
    }
  }

  // 3. HTTP status-based routing
  if (status === 404) {
    return {
      field: AuthFormField.EMAIL,
      message,
      code: AuthErrorCode.REGISTRATION_REQUIRED,
      requiresRegistration: true,
    };
  }

  if (status === 401) {
    return {
      field: AuthFormField.PASSWORD,
      message,
      code: AuthErrorCode.INVALID_CREDENTIALS,
    };
  }

  if (status === 409) {
    return {
      field: AuthFormField.EMAIL,
      message,
      code: AuthErrorCode.USER_EXISTS,
    };
  }

  return { field: AuthFormField.GENERAL, message };
};
