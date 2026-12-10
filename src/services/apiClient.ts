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

import type { z } from 'zod';
import type { AnyApiEndpointContract } from '#shared/schemas/contractDsl';
import { getStorageItem } from './storageService';
import { withDevNetworkIntercept } from '../dev/devNetworkInterceptor';
import { StorageKey, HttpResult, ApiErrorShape, ApiErrorPayload, QueryParams } from '#shared/types';
import { err, ok, toErrorMessage, tryAsync } from '#shared/utils/result';

export const DEFAULT_REQUEST_TIMEOUT_MS = 20000;

export class ApiError<TData = ApiErrorPayload> extends Error implements ApiErrorShape<TData> {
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
    validationIssues?: readonly { path: readonly PropertyKey[]; message: string }[],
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

export type ApiResult<T, EData = ApiErrorPayload> = HttpResult<T, ApiError<EData>>;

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

type SchemaValidator<T> = {
  safeParse: (data: unknown) =>
    | { success: true; data: T; error?: never }
    | {
        success: false;
        error: { issues: readonly { path: readonly PropertyKey[]; message: string }[] };
        data?: never;
      };
};

interface RequestOptions<T = unknown, _EData = unknown> extends Omit<RequestInit, 'body' | 'signal'> {
  schema: SchemaValidator<T>;
  params?: QueryParams;
  token?: string;
  body?: unknown;
  signal?: AbortSignal;
  cancelGroup?: string;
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
const apiRequest = async <T, EData = unknown>(
  endpoint: string,
  options: RequestOptions<T, EData>,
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

  const executeFetch = async () => {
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

    return { response, data };
  };

  const fetchRes = await tryAsync(() => {
    if (import.meta.env.ENABLE_DEV_TOOLS) {
      return withDevNetworkIntercept(endpoint, fetchConfig.method ?? 'GET', effectiveSignal, executeFetch);
    }
    return executeFetch();
  });

  if (timeoutTimer !== undefined) {
    clearTimeout(timeoutTimer);
  }
  if (cancelGroup && internalController) {
    if (activeControllersByGroup.get(cancelGroup) === internalController) {
      activeControllersByGroup.delete(cancelGroup);
    }
  }

  if (!fetchRes.ok) {
    if (didTimeout) {
      return err(new ApiError<EData>(`Request timed out after ${timeoutMs}ms`, 408, undefined, true, true));
    }
    if (
      (fetchRes.error instanceof DOMException && fetchRes.error.name === 'AbortError') ||
      (effectiveSignal && effectiveSignal.aborted)
    ) {
      return err(new ApiError<EData>('Request was aborted by caller', 499, undefined, true, false));
    }
    return err(new ApiError<EData>(toErrorMessage(fetchRes.error, 'Network request failed'), 0));
  }

  const { response, data } = fetchRes.data;

  if (!response.ok) {
    const errorPayload = data as { error?: string; message?: string } | undefined;
    const errorMessage =
      errorPayload?.error ||
      errorPayload?.message ||
      `Request failed with status ${response.status} (${response.statusText})`;
    return err(new ApiError<EData>(errorMessage, response.status, data as EData));
  }

  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const validationMsg = parsed.error.issues.map((i) => `${i.path.map(String).join('.')}: ${i.message}`).join('; ');
    return err(
      new ApiError<EData>(
        `Response validation failed: ${validationMsg}`,
        response.status,
        undefined,
        false,
        false,
        parsed.error.issues,
      ),
    );
  }

  return ok(parsed.data);
};

type InferOrFallback<TSchema, TFallback> = [Exclude<TSchema, undefined>] extends [never]
  ? TFallback
  : TSchema extends z.ZodType
    ? TSchema
    : never;

type ContractResponse<TContract extends AnyApiEndpointContract> =
  InferOrFallback<TContract['response'], never> extends infer S
    ? [S] extends [never]
      ? unknown
      : S extends z.ZodType
        ? z.infer<S>
        : unknown
    : unknown;

type ContractPathParams<TContract extends AnyApiEndpointContract> =
  InferOrFallback<TContract['params'], never> extends infer S
    ? [S] extends [never]
      ? undefined
      : S extends z.ZodType
        ? { [K in keyof z.input<S>]: string | number }
        : undefined
    : undefined;

type ContractQuery<TContract extends AnyApiEndpointContract> =
  InferOrFallback<TContract['query'], never> extends infer S
    ? [S] extends [never]
      ? QueryParams
      : S extends z.ZodType
        ? z.input<S>
        : QueryParams
    : QueryParams;

type ContractBody<TContract extends AnyApiEndpointContract> =
  InferOrFallback<TContract['body'], never> extends infer S
    ? [S] extends [never]
      ? undefined
      : S extends z.ZodType
        ? z.input<S>
        : undefined
    : undefined;

type HasContractSchema<TSchema> = [Exclude<TSchema, undefined>] extends [never]
  ? false
  : TSchema extends z.ZodType
    ? unknown extends z.infer<TSchema>
      ? false
      : true
    : false;

export type ContractCallOptions<TContract extends AnyApiEndpointContract> = {
  query?: ContractQuery<TContract>;
  cancelGroup?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  token?: string;
  headers?: HeadersInit;
} & (HasContractSchema<TContract['params']> extends true
  ? { params: ContractPathParams<TContract> }
  : { params?: ContractPathParams<TContract> }) &
  (HasContractSchema<TContract['body']> extends true
    ? { body: ContractBody<TContract> }
    : { body?: ContractBody<TContract> });

type RequiresCallOptions<TContract extends AnyApiEndpointContract> =
  HasContractSchema<TContract['params']> extends true
    ? true
    : HasContractSchema<TContract['body']> extends true
      ? true
      : false;

function resolveContractUrl(
  templatePath: string,
  pathParams?: Record<string, string | number>,
): { url: string; missingParam?: string } {
  let missingParam: string | undefined;
  const url = templatePath.replace(/:([A-Za-z0-9_]+)/g, (_full, key: string) => {
    const val = pathParams?.[key];
    if (val === undefined || String(val).trim() === '') {
      missingParam ??= key;
      return `:${key}`;
    }
    return encodeURIComponent(String(val));
  });
  return missingParam !== undefined ? { url, missingParam } : { url };
}

const FALLBACK_PASSTHROUGH_SCHEMA: SchemaValidator<unknown> = {
  safeParse: (data: unknown) => ({ success: true as const, data }),
};

/**
 * Contract-driven HTTP API client with automatic request cancellation and Zod response validation.
 */
export const api = {
  call: <TContract extends AnyApiEndpointContract, EData = ApiErrorPayload>(
    contract: TContract,
    ...args: RequiresCallOptions<TContract> extends true
      ? [options: ContractCallOptions<TContract>]
      : [options?: ContractCallOptions<TContract>]
  ): Promise<ApiResult<ContractResponse<TContract>, EData>> => {
    const options = args[0] as
      | {
          params?: Record<string, string | number>;
          query?: QueryParams;
          body?: unknown;
          cancelGroup?: string;
          signal?: AbortSignal;
          timeoutMs?: number;
          token?: string;
          headers?: HeadersInit;
        }
      | undefined;

    const resolvedUrl = resolveContractUrl(contract.path, options?.params);
    if (resolvedUrl.missingParam !== undefined) {
      return Promise.resolve({
        data: undefined,
        error: new ApiError<EData>(`Missing required route parameter: ${resolvedUrl.missingParam}`, 400),
        ok: false,
      });
    }

    const schema = (contract.response ?? FALLBACK_PASSTHROUGH_SCHEMA) as SchemaValidator<ContractResponse<TContract>>;
    return apiRequest<ContractResponse<TContract>, EData>(resolvedUrl.url, {
      method: contract.method,
      params: options?.query,
      body: options?.body,
      cancelGroup: options?.cancelGroup,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
      token: options?.token,
      headers: options?.headers,
      schema,
    });
  },

  cancel: cancelInFlight,
};
