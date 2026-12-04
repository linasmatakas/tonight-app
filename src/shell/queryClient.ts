import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError, extractErrorMessage } from '#shared/services/apiClient';
import { useToast } from '#shared/store/ui';
import { ToastVariant } from '#shared/types';
import { isBackgroundQueryError } from '#shared/utils/queryError';

function isAbortedRequestError(error: unknown): boolean {
  return error instanceof ApiError && Boolean(error.isAborted);
}

/**
 * Application-wide TanStack Query client owning server-state cache policy
 * and centralized error reporting for background refetches and unexpected
 * mutation failures.
 */
export const appQueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (isAbortedRequestError(error)) {
        return;
      }
      // Only toast when a background refetch fails while stale data remains visible;
      // initial loads render inline errors via `resolveLoadError`, and infinite
      // next/previous page loads are handled locally by pagination UI (e.g. FeedWaveDock).
      if (
        isBackgroundQueryError({
          data: query.state.data,
          isFetchingMorePage: Boolean(query.state.fetchMeta?.fetchMore),
        })
      ) {
        useToast
          .getState()
          .triggerToast(
            'Could not refresh data',
            extractErrorMessage(error, 'Please try again in a moment.'),
            ToastVariant.ERROR,
          );
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      if (isAbortedRequestError(error)) {
        return;
      }
      useToast
        .getState()
        .triggerToast(
          'Something went wrong',
          extractErrorMessage(error, 'An unexpected error occurred. Please try again.'),
          ToastVariant.ERROR,
        );
    },
  }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
      staleTime: 30_000,
    },
  },
});
