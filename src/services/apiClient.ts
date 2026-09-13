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
export function reviveDates<T = any>(data: any): T {
  if (data === null || data === undefined) {
    return data;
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
    const copy: Record<string, any> = {};
    for (const key of Object.keys(data)) {
      copy[key] = reviveDates(data[key]);
    }
    return copy as T;
  }

  return data;
}

export class ApiError extends Error {
  public status: number;
  public data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  token?: string;
}

/**
 * Gets the stored authentication token from storage or explicit override
 */
export function getStoredToken(): string | undefined {
  return storageService.getItem(StorageKey.AUTH_TOKEN);
}



/**
 * Core HTTP Request Handler
 */
export async function apiRequest<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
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
    const response = await fetch(url, {
      ...fetchConfig,
      headers,
      body: body && typeof body === 'object' && !(body instanceof FormData) && !(body instanceof URLSearchParams)
        ? JSON.stringify(body)
        : (body as BodyInit | undefined),
    });

    // Parse JSON response safely
    let data: any;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = text ? { message: text } : {};
    }

    if (!response.ok) {
      const errorMessage =
        data?.error ||
        data?.message ||
        `Request failed with status ${response.status} (${response.statusText})`;
      throw new ApiError(errorMessage, response.status, data);
    }

    // Automatically revive ISO date-time strings into Date instances
    return reviveDates<T>(data);
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Handle network / offline failures
    throw new ApiError(
      error.message || 'Network connection error. Please check your connection.',
      0
    );
  }
}

// Convenient Method Shortcuts
export const api = {
  get: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'POST', body }),

  put: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'PUT', body }),

  delete: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),
};
