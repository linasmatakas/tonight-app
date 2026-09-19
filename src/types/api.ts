/**
 * Generic API Result Contracts
 * Headless, discriminated unions for network and asynchronous operational outcomes.
 */

export interface ApiErrorShape {
  message: string;
  status: number;
  data?: unknown;
}

export type ApiResult<T, E = ApiErrorShape> =
  | { data: T; error?: undefined; ok: true }
  | { data?: undefined; error: E; ok: false };
