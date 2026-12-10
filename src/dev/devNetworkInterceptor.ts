import { create } from 'zustand';
import { trySync } from '#shared/utils/result';

const DEV_API_DELAY_STORAGE_KEY = 'tonight_dev_api_delay_ms';
const DEV_API_HOLD_STORAGE_KEY = 'tonight_dev_api_hold_requests';

export enum DevNetworkDelay {
  OFF = 0,
  FAST = 300,
  MEDIUM = 800,
  SLOW = 1500,
}

export const DEV_NETWORK_DELAY_OPTIONS: { value: DevNetworkDelay; label: string }[] = [
  { value: DevNetworkDelay.OFF, label: 'Off' },
  { value: DevNetworkDelay.FAST, label: '300ms' },
  { value: DevNetworkDelay.MEDIUM, label: '800ms' },
  { value: DevNetworkDelay.SLOW, label: '1.5s' },
];

export interface HeldNetworkRequest {
  readonly id: number;
  readonly method: string;
  readonly endpoint: string;
  readonly release: () => void;
  readonly fail: () => void;
}

export interface DevNetworkStore {
  readonly minDelayMs: DevNetworkDelay;
  readonly failNext: boolean;
  readonly holdRequests: boolean;
  readonly heldRequests: readonly HeldNetworkRequest[];
  readonly setDelay: (minDelayMs: DevNetworkDelay) => void;
  readonly setFailNext: (failNext: boolean) => void;
  readonly setHold: (holdRequests: boolean) => void;
  readonly releaseAllHeld: () => void;
}

let nextRequestId = 1;

function readStoredDelay(): DevNetworkDelay {
  if (typeof window === 'undefined') {
    return DevNetworkDelay.OFF;
  }
  const res = trySync(() => {
    const raw = window.sessionStorage.getItem(DEV_API_DELAY_STORAGE_KEY);
    const parsed = raw ? Number(raw) : undefined;
    return DEV_NETWORK_DELAY_OPTIONS.find((opt) => opt.value === parsed)?.value ?? DevNetworkDelay.OFF;
  });
  return res.ok ? res.data : DevNetworkDelay.OFF;
}

function writeStoredDelay(minDelayMs: DevNetworkDelay): void {
  if (typeof window === 'undefined') {
    return;
  }
  trySync(() => {
    if (minDelayMs === DevNetworkDelay.OFF) {
      window.sessionStorage.removeItem(DEV_API_DELAY_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(DEV_API_DELAY_STORAGE_KEY, String(minDelayMs));
    }
  });
}

function readStoredHold(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const res = trySync(() => window.sessionStorage.getItem(DEV_API_HOLD_STORAGE_KEY) === '1');
  return res.ok ? res.data : false;
}

function writeStoredHold(holdRequests: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  trySync(() => {
    if (holdRequests) {
      window.sessionStorage.setItem(DEV_API_HOLD_STORAGE_KEY, '1');
    } else {
      window.sessionStorage.removeItem(DEV_API_HOLD_STORAGE_KEY);
    }
  });
}

function createAbortError(): DOMException {
  return new DOMException('Request aborted', 'AbortError');
}

function waitWithSignal(durationMs: number, signal?: AbortSignal): Promise<void> {
  if (durationMs <= 0) {
    return Promise.resolve();
  }
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, durationMs);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export const useDevNetwork = /* @__PURE__ */ create<DevNetworkStore>((set, get) => ({
  minDelayMs: readStoredDelay(),
  failNext: false,
  holdRequests: readStoredHold(),
  heldRequests: [],

  setDelay: (minDelayMs) => {
    writeStoredDelay(minDelayMs);
    set({ minDelayMs });
  },

  setFailNext: (failNext) => {
    set({ failNext });
  },

  setHold: (holdRequests) => {
    writeStoredHold(holdRequests);
    set({ holdRequests });
    if (!holdRequests) {
      get().releaseAllHeld();
    }
  },

  releaseAllHeld: () => {
    get().heldRequests.forEach((req) => {
      req.release();
    });
  },
}));

function holdUntilSettled(endpoint: string, method: string, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  return new Promise<void>((resolve, reject) => {
    const id = nextRequestId++;
    let settled = false;

    const settle = (done: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      useDevNetwork.setState((prev) => ({
        heldRequests: prev.heldRequests.filter((item) => item.id !== id),
      }));
      done();
    };

    const onAbort = () => settle(() => reject(createAbortError()));

    const heldItem: HeldNetworkRequest = {
      id,
      method,
      endpoint,
      release: () => settle(resolve),
      fail: () => settle(() => reject(new Error(`Simulated network failure for ${method} ${endpoint}`))),
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    useDevNetwork.setState((prev) => ({ heldRequests: [...prev.heldRequests, heldItem] }));
  });
}

async function runWithDevIntercept<T>(
  endpoint: string,
  method: string,
  signal: AbortSignal | undefined,
  run: () => Promise<T>,
): Promise<T> {
  const normalizedMethod = method.toUpperCase();
  const { holdRequests, failNext, minDelayMs } = useDevNetwork.getState();

  if (holdRequests) {
    await holdUntilSettled(endpoint, normalizedMethod, signal);
  } else if (failNext) {
    useDevNetwork.setState({ failNext: false });
    await waitWithSignal(minDelayMs, signal);
    throw new Error(`Simulated network failure for ${normalizedMethod} ${endpoint}`);
  }

  const startedAt = Date.now();
  try {
    return await run();
  } finally {
    const remainingMs = useDevNetwork.getState().minDelayMs - (Date.now() - startedAt);
    if (remainingMs > 0 && !signal?.aborted) {
      await waitWithSignal(remainingMs, signal);
    }
  }
}

/**
 * Dev-only request wrapper invoked from `apiClient` strictly inside `if (import.meta.env.ENABLE_DEV_TOOLS)`.
 * Returns `run()` directly with zero extra Promise/microtask overhead whenever no rule is active.
 */
export function withDevNetworkIntercept<T>(
  endpoint: string,
  method: string,
  signal: AbortSignal | undefined,
  run: () => Promise<T>,
): Promise<T> {
  const { minDelayMs, failNext, holdRequests } = useDevNetwork.getState();
  if (minDelayMs === DevNetworkDelay.OFF && !failNext && !holdRequests) {
    return run();
  }
  return runWithDevIntercept(endpoint, method, signal, run);
}
