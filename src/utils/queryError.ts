import { toErrorMessage } from './result';

interface QueryErrorState {
  isError: boolean;
  data: unknown;
  error: unknown;
}

/**
 * Returns a user-facing error message only when a query failed with no cached
 * data to display (initial load failure). Background refetch failures while
 * stale data exists are handled globally via `isBackgroundQueryError`.
 */
export function resolveLoadError(
  query: QueryErrorState,
  fallback: string,
  enabled = true
): string | undefined {
  if (!enabled || !query.isError || query.data !== undefined) {
    return undefined;
  }
  return toErrorMessage(query.error, fallback);
}

/**
 * Companion predicate for the global QueryCache error observer: returns true
 * only when a background refetch failed while stale data remains visible.
 */
export function isBackgroundQueryError(data: unknown): boolean {
  return data !== undefined;
}
