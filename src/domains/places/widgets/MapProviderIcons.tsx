import React from 'react';
import { ExternalMapProvider } from '#shared/utils/geo';

interface MapProviderIconProps {
  provider: ExternalMapProvider;
  className?: string;
}

/**
 * Unified monochrome brand icons for external map providers (Google Maps, Apple Maps, Waze).
 */
export function MapProviderIcon({
  provider,
  className = 'w-3.5 h-3.5 shrink-0',
}: MapProviderIconProps): React.ReactElement {
  switch (provider) {
    case ExternalMapProvider.GOOGLE:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.574s3.345-7.574 7.439-7.574c2.33 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.869 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z" />
        </svg>
      );
    case ExternalMapProvider.APPLE:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
        </svg>
      );
    case ExternalMapProvider.WAZE:
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12.6 3.5c4.7 0 8.4 3.2 8.4 7.5 0 3.5-2.3 6.3-5.6 7.2h-7.8c-1.8-.3-3.2-1.5-3.8-3-.2-.5.2-1 .7-1 .9 0 1.4-.6 1.5-1.5.3-4.6 2-9.2 6.6-9.2z" />
          <circle cx="10.4" cy="10.2" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="15.2" cy="10.2" r="0.9" fill="currentColor" stroke="none" />
          <path d="M10.2 13.4c.7.9 1.6 1.4 2.6 1.4s1.9-.5 2.6-1.4" />
          <circle cx="8.6" cy="19.6" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="15.4" cy="19.6" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}
