import { useCallback, useEffect, useRef } from 'react';

/**
 * Returns a stable getter indicating whether the calling component is currently mounted,
 * safe under React StrictMode double-invocation.
 */
export function useIsMounted(): () => boolean {
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return useCallback(() => mountedRef.current, []);
}
