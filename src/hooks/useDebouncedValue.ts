import { useEffect, useState } from 'react';

/**
 * Debounces rapid updates to `value` by `delayMs`, returning `value` immediately
 * when `delayMs <= 0` or when a string value is cleared to `''`.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  const isImmediate = delayMs <= 0 || value === '';

  useEffect(() => {
    if (isImmediate) {
      setDebounced(value);
      return;
    }

    const timer = setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs, isImmediate]);

  return isImmediate ? value : debounced;
}
