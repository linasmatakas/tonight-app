/**
 * Shared Result contract and boundary exception wrappers.
 * Centralizes `try/catch` at raw external/platform boundaries so application
 * and service code handle outcomes uniformly via typed Results.
 */

export type Result<T, E = unknown> =
  | { ok: true; data: T; error?: undefined }
  | { ok: false; data?: undefined; error: E };

export const ok = <T>(data: T): Result<T, never> => ({
  ok: true,
  data,
});

export const err = <E>(error: E): Result<never, E> => ({
  ok: false,
  error,
});

export const toErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;

export const trySync = <T, E = unknown>(
  fn: () => T,
  mapError: (error: unknown) => E = (error) => error as E
): Result<T, E> => {
  try {
    return ok(fn());
  } catch (error: unknown) {
    return err(mapError(error));
  }
};

export const tryAsync = async <T, E = unknown>(
  fn: () => Promise<T>,
  mapError: (error: unknown) => E = (error) => error as E
): Promise<Result<T, E>> => {
  try {
    return ok(await fn());
  } catch (error: unknown) {
    return err(mapError(error));
  }
};
