import { useCallback, useRef, useState } from 'react';

export interface UseAsyncBusyResult {
  isBusy: boolean;
  run: <T>(task: () => Promise<T>) => Promise<T | undefined>;
}

/**
 * Tracks in-flight async UI work with a re-entry guard and guaranteed reset on completion.
 */
export function useAsyncBusy(): UseAsyncBusyResult {
  const [isBusy, setIsBusy] = useState(false);
  const busyRef = useRef(false);

  const run = useCallback(async <T>(task: () => Promise<T>): Promise<T | undefined> => {
    if (busyRef.current) {
      return undefined;
    }
    busyRef.current = true;
    setIsBusy(true);
    try {
      return await task();
    } finally {
      busyRef.current = false;
      setIsBusy(false);
    }
  }, []);

  return { isBusy, run };
}
