/**
 * Centralized API Client & Service Layer
 *
 * Provides typed, secure, and resilient HTTP request handling:
 * - Automatic Authorization token injection from localStorage
 * - Centralized JSON parsing & HTTP error throwing (ApiError)
 * - Structured error handling with status codes and backend error messages
 * - Type-safe endpoint wrappers for Auth, Activities, and Suggestions
 */

import { storageService, StorageKey } from './storageService';

/**
 * Matches ISO 8601 full date-time strings (e.g. 2026-09-13T08:24:45.000Z)
 * Excludes date-only strings (like 'YYYY-MM-DD') to preserve date tokens
 */
const ISO_DATE_TIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/;

/**
 * Deeply revives serialized ISO 8601 date-time strings into native Date instances
 */
export function reviveDates<T = unknown>(data: unknown): T {
  if (data === null || data === undefined) {
    return data as T;
  }

  if (typeof data === 'string') {
    if (ISO_DATE_TIME_REGEX.test(data)) {
      const parsed = new Date(data);
      if (!isNaN(parsed.getTime())) {
        return parsed as unknown as T;
      }
    }
    return data as unknown as T;
  }

  if (Array.isArray(data)) {
    return data.map((item) => reviveDates(item)) as unknown as T;
  }

  if (typeof data === 'object' && !(data instanceof Date) && !(data instanceof Blob)) {
    const copy: Record<string, unknown> = {};
    for (const key of Object.keys(data)) {
      copy[key] = reviveDates((data as Record<string, unknown>)[key]);
    }
    return copy as T;
  }

  return data as T;
}

export class ApiError extends Error {
  public status: number;
  public data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export type ApiResult<T> =
  | { data: T; error: null; ok: true }
  | { data: null; error: ApiError; ok: false };

/**
 * Safely executes any arbitrary promise without throwing, returning a typed ApiResult.
 */
export async function safeCall<T>(promise: Promise<T>): Promise<ApiResult<T>> {
  try {
    const data = await promise;
    return { data, error: null, ok: true };
  } catch (err: unknown) {
    const apiError =
      err instanceof ApiError
        ? err
        : new ApiError(err instanceof Error ? err.message : 'Operation failed', 0);
    return { data: null, error: apiError, ok: false };
  }
}

/**
 * Extracts a concise human-readable error message from any error object.
 */
export function extractErrorMessage(error: unknown, fallbackMessage = 'An unexpected error occurred'): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message || fallbackMessage;
  }
  if (typeof error === 'string') {
    return error || fallbackMessage;
  }
  return fallbackMessage;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined | null>;
  token?: string;
  body?: unknown;
}

/**
 * Gets the stored authentication token from storage or explicit override
 */
export function getStoredToken(): string | undefined {
  return storageService.getItem(StorageKey.AUTH_TOKEN);
}

/**
 * Core HTTP Request Handler - inherently safe, never throws, returns ApiResult<T>
 */
export async function apiRequest<T = unknown>(endpoint: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const { params, token, headers: customHeaders, body, ...fetchConfig } = options;

  // Build URL with query parameters
  let url = endpoint;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  // Determine Auth token
  const authToken = token !== undefined ? token : getStoredToken();

  // Assemble Headers
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (body && !(body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  try {
    let requestBody: BodyInit | undefined;
    if (body !== undefined && body !== null) {
      if (typeof body === 'string' || body instanceof Blob || body instanceof ArrayBuffer || body instanceof FormData || body instanceof URLSearchParams || body instanceof ReadableStream) {
        requestBody = body as BodyInit;
      } else {
        requestBody = JSON.stringify(body);
      }
    }

    const response = await fetch(url, {
      ...fetchConfig,
      headers,
      body: requestBody,
    });

    // Parse JSON response safely
    let data: unknown;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = text ? { message: text } : {};
    }

    if (!response.ok) {
      const errorPayload = data as { error?: string; message?: string } | undefined;
      const errorMessage =
        errorPayload?.error ||
        errorPayload?.message ||
        `Request failed with status ${response.status} (${response.statusText})`;
      return {
        data: null,
        error: new ApiError(errorMessage, response.status, data),
        ok: false,
      };
    }

    // Automatically revive ISO date-time strings into Date instances
    const revived = reviveDates<T>(data);
    return {
      data: revived,
      error: null,
      ok: true,
    };
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      return { data: null, error, ok: false };
    }
    const message = error instanceof Error ? error.message : 'Network connection error. Please check your connection.';
    return {
      data: null,
      error: new ApiError(message, 0),
      ok: false,
    };
  }
}

// Convenient Method Shortcuts - All return Promise<ApiResult<T>>
export const api = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions): Promise<ApiResult<T>> =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<ApiResult<T>> =>
    apiRequest<T>(endpoint, { ...options, method: 'POST', body }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<ApiResult<T>> =>
    apiRequest<T>(endpoint, { ...options, method: 'PUT', body }),

  delete: <T = unknown>(endpoint: string, options?: RequestOptions): Promise<ApiResult<T>> =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),
};
