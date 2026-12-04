import { toErrorMessage } from './result';

interface QueryErrorState {
  isError: boolean;
  data: unknown;
  error: unknown;
}

interface QueryBackgroundErrorInput {
  data: unknown;
  isFetchingMorePage?: boolean;
}

/**
 * Returns a user-facing error message only when a query failed with no cached
 * data to display (initial load failure). Background refetch failures while
 * stale data exists are handled globally via `isBackgroundQueryError`.
 */
export function resolveLoadError(query: QueryErrorState, fallback: string, enabled = true): string | undefined {
  if (!enabled || !query.isError || query.data !== undefined) {
    return undefined;
  }
  return toErrorMessage(query.error, fallback);
}

/**
 * Companion predicate for the global QueryCache error observer: returns true
 * only when a background refetch failed while stale data remains visible.
 * Infinite next/previous page fetches are excluded so pagination UI (e.g. FeedWaveDock)
 * owns wave error reporting and silent prefetches stay quiet.
 */
export function isBackgroundQueryError({ data, isFetchingMorePage }: QueryBackgroundErrorInput): boolean {
  return data !== undefined && !isFetchingMorePage;
}
