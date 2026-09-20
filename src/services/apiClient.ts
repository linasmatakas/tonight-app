/**
 * Centralized API Client & Service Layer
 *
 * Provides typed, secure, and resilient HTTP request handling:
 * - Automatic Authorization token injection from localStorage
 * - Centralized JSON parsing & HTTP error throwing (ApiError)
 * - Structured error handling with status codes and backend error messages
 * - Type-safe endpoint wrappers with Zod response schema validation
 * - Native AbortSignal support for request cancellation
 */

import { getStorageItem } from './storageService';
import { StorageKey, HttpResult, ApiErrorShape, QueryParams } from '../types';

export const DEFAULT_REQUEST_TIMEOUT_MS = 20000;

export class ApiError<TData = unknown> extends Error implements ApiErrorShape<TData> {
  public status: number;
  public data?: TData;
  public isAborted?: boolean;
  public isTimeout?: boolean;
  public validationIssues?: readonly { path: readonly PropertyKey[]; message: string }[];

  constructor(
    message: string,
    status: number,
    data?: TData,
    isAborted = false,
    isTimeout = false,
    validationIssues?: readonly { path: readonly PropertyKey[]; message: string }[]
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.isAborted = isAborted;
    this.isTimeout = isTimeout;
    this.validationIssues = validationIssues;
  }
}

export type ApiResult<T, EData = unknown> = HttpResult<T, ApiError<EData>>;

const activeControllersByGroup = new Map<string, AbortController>();

/**
 * Cancels any active in-flight request matching the specified cancellation group key.
 */
export const cancelInFlight = (groupKey: string): void => {
  const existing = activeControllersByGroup.get(groupKey);
  if (existing) {
    existing.abort();
    activeControllersByGroup.delete(groupKey);
  }
};

/**
 * Safely executes any arbitrary promise without throwing, returning a typed ApiResult.
 */
export const safeCall = async <T, EData = unknown>(promise: Promise<T>): Promise<ApiResult<T, EData>> => {
  try {
    const data = await promise;
    return { data, ok: true };
  } catch (err: unknown) {
    const apiError =
      err instanceof ApiError
        ? (err as ApiError<EData>)
        : new ApiError<EData>(err instanceof Error ? err.message : 'Operation failed', 0);
    return { error: apiError, ok: false };
  }
};

/**
 * Extracts a concise human-readable error message from any error object.
 */
export const extractErrorMessage = (error: unknown, fallbackMessage = 'An unexpected error occurred'): string => {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message || fallbackMessage;
  }
  if (typeof error === 'string') {
    return error || fallbackMessage;
  }
  return fallbackMessage;
};

export type SchemaValidator<T> = {
  safeParse: (data: unknown) =>
    | { success: true; data: T; error?: never }
    | {
        success: false;
        error: { issues: readonly { path: readonly PropertyKey[]; message: string }[] };
        data?: never;
      };
};

export interface RequestOptions<T = unknown, _EData = unknown> extends Omit<RequestInit, 'body' | 'signal'> {
  params?: QueryParams;
  token?: string;
  body?: unknown;
  signal?: AbortSignal;
  cancelGroup?: string;
  schema?: SchemaValidator<T>;
  timeoutMs?: number;
}

/**
 * Gets the stored authentication token directly from getStorageItem
 */
export const getStoredToken = (): string | undefined => {
  return getStorageItem(StorageKey.AUTH_TOKEN);
};

/**
 * Core HTTP Request Handler - inherently safe, never throws, returns ApiResult<T, EData>
 */
export const apiRequest = async <T = unknown, EData = unknown>(
  endpoint: string,
  options: RequestOptions<T, EData> = {}
): Promise<ApiResult<T, EData>> => {
  const {
    params,
    token,
    headers: customHeaders,
    body,
    signal: callerSignal,
    cancelGroup,
    schema,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    ...fetchConfig
  } = options;

  let internalController: AbortController | undefined;
  let didTimeout = false;
  let timeoutTimer: ReturnType<typeof setTimeout> | undefined;

  const needsInternalController = Boolean(cancelGroup || (timeoutMs > 0 && timeoutMs < Infinity));

  if (needsInternalController) {
    if (cancelGroup) {
      const existing = activeControllersByGroup.get(cancelGroup);
      if (existing) {
        existing.abort();
      }
    }
    internalController = new AbortController();
    if (cancelGroup) {
      activeControllersByGroup.set(cancelGroup, internalController);
    }

    if (callerSignal) {
      if (callerSignal.aborted) {
        internalController.abort();
      } else {
        callerSignal.addEventListener('abort', () => internalController?.abort(), { once: true });
      }
    }

    if (timeoutMs > 0 && timeoutMs < Infinity) {
      timeoutTimer = setTimeout(() => {
        didTimeout = true;
        internalController?.abort();
      }, timeoutMs);
    }
  }

  const effectiveSignal = internalController ? internalController.signal : callerSignal;

  // Build URL with query parameters
  let url = endpoint;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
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
    Accept: 'application/json',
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
    if (body !== undefined) {
      if (
        typeof body === 'string' ||
        body instanceof Blob ||
        body instanceof ArrayBuffer ||
        body instanceof FormData ||
        body instanceof URLSearchParams ||
        body instanceof ReadableStream
      ) {
        requestBody = body as BodyInit;
      } else {
        requestBody = JSON.stringify(body);
      }
    }

    const response = await fetch(url, {
      ...fetchConfig,
      headers,
      body: requestBody,
      signal: effectiveSignal,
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
        data: undefined,
        error: new ApiError<EData>(errorMessage, response.status, data as EData),
        ok: false,
      };
    }

    if (schema) {
      const parsed = schema.safeParse(data);
      if (!parsed.success) {
        const validationMsg = parsed.error.issues
          .map((i) => `${i.path.map(String).join('.')}: ${i.message}`)
          .join('; ');
        return {
          data: undefined,
          error: new ApiError<EData>(
            `Response validation failed: ${validationMsg}`,
            response.status,
            undefined,
            false,
            false,
            parsed.error.issues
          ),
          ok: false,
        };
      }
      return {
        data: parsed.data,
        ok: true,
      };
    }

    return {
      data: data as T,
      ok: true,
    };
  } catch (err: unknown) {
    if (didTimeout) {
      return {
        data: undefined,
        error: new ApiError<EData>(`Request timed out after ${timeoutMs}ms`, 408, undefined, true, true),
        ok: false,
      };
    }
    if (
      (err instanceof DOMException && err.name === 'AbortError') ||
      (effectiveSignal && effectiveSignal.aborted)
    ) {
      return {
        data: undefined,
        error: new ApiError<EData>('Request was aborted by caller', 499, undefined, true, false),
        ok: false,
      };
    }
    const message = err instanceof Error ? err.message : 'Network request failed';
    return {
      data: undefined,
      error: new ApiError<EData>(message, 0),
      ok: false,
    };
  } finally {
    if (timeoutTimer !== undefined) {
      clearTimeout(timeoutTimer);
    }
    if (cancelGroup && internalController) {
      if (activeControllersByGroup.get(cancelGroup) === internalController) {
        activeControllersByGroup.delete(cancelGroup);
      }
    }
  }
};

/**
 * Convenient typed HTTP method wrappers
 */
export const api = {
  get: <T, EData = unknown>(endpoint: string, options?: Omit<RequestOptions<T, EData>, 'body'>) =>
    apiRequest<T, EData>(endpoint, { ...options, method: 'GET' }),

  post: <T, EData = unknown>(endpoint: string, body?: unknown, options?: Omit<RequestOptions<T, EData>, 'body'>) =>
    apiRequest<T, EData>(endpoint, { ...options, body, method: 'POST' }),

  put: <T, EData = unknown>(endpoint: string, body?: unknown, options?: Omit<RequestOptions<T, EData>, 'body'>) =>
    apiRequest<T, EData>(endpoint, { ...options, body, method: 'PUT' }),

  delete: <T, EData = unknown>(endpoint: string, options?: Omit<RequestOptions<T, EData>, 'body'>) =>
    apiRequest<T, EData>(endpoint, { ...options, method: 'DELETE' }),

  cancel: cancelInFlight,
};
