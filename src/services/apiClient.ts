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
  token?: string | null;
}

/**
 * Gets the stored authentication token from storage or explicit override
 */
export function getStoredToken(): string | null {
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
        : (body as BodyInit | null),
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

    return data as T;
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
