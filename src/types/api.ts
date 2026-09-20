/**
 * Generic API Result Contracts
 * Headless, discriminated unions for network and asynchronous operational outcomes.
 */

export type QueryParamValue = string | number | boolean | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface ApiErrorShape<TData = unknown> {
  message: string;
  status: number;
  data?: TData;
}

export type HttpResult<T, E = ApiErrorShape> =
  | { data: T; error?: undefined; ok: true }
  | { data?: undefined; error: E; ok: false };
