/**
 * Generic API Result Contracts
 * Headless, discriminated unions for network and asynchronous operational outcomes.
 */

export type QueryParamValue = string | number | boolean | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface ValidationIssue {
  path: readonly PropertyKey[];
  message: string;
}

export interface ApiErrorPayload {
  error?: string;
  code?: string;
  message?: string;
}

export interface ApiErrorShape<TData = ApiErrorPayload> {
  message: string;
  status: number;
  data?: TData;
  isAborted?: boolean;
  isTimeout?: boolean;
  validationIssues?: readonly ValidationIssue[];
}

export type HttpResult<T, E = ApiErrorShape> =
  | { data: T; error?: undefined; ok: true }
  | { data?: undefined; error: E; ok: false };
