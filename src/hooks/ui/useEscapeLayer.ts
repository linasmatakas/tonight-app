import { useEffect, useRef } from 'react';

interface EscapeLayerEntry {
  id: number;
  handler: (event: KeyboardEvent) => void;
}

const escapeLayerStack: EscapeLayerEntry[] = [];
let nextEscapeLayerId = 1;
let isWindowListenerAttached = false;

function handleWindowEscapeKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented || escapeLayerStack.length === 0) {
    return;
  }

  const topLayer = escapeLayerStack[escapeLayerStack.length - 1];
  event.preventDefault();
  topLayer.handler(event);
}

function attachWindowEscapeListener(): void {
  if (isWindowListenerAttached || typeof window === 'undefined') {
    return;
  }
  window.addEventListener('keydown', handleWindowEscapeKeyDown);
  isWindowListenerAttached = true;
}

function detachWindowEscapeListenerIfEmpty(): void {
  if (!isWindowListenerAttached || escapeLayerStack.length > 0 || typeof window === 'undefined') {
    return;
  }
  window.removeEventListener('keydown', handleWindowEscapeKeyDown);
  isWindowListenerAttached = false;
}

/**
 * Registers an active `Escape` key handler on a global LIFO overlay stack backed
 * by a single `window` `keydown` listener. Only the top-most enabled layer handles
 * each `Escape` keypress (e.g., dropdown -> modal -> route modal -> fullscreen map).
 */
export function useEscapeLayer(enabled: boolean, onEscape: (event: KeyboardEvent) => void): void {
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const layerId = nextEscapeLayerId++;
    escapeLayerStack.push({
      id: layerId,
      handler: (event) => onEscapeRef.current(event),
    });
    attachWindowEscapeListener();

    return () => {
      const index = escapeLayerStack.findIndex((entry) => entry.id === layerId);
      if (index !== -1) {
        escapeLayerStack.splice(index, 1);
      }
      detachWindowEscapeListenerIfEmpty();
    };
  }, [enabled]);
}
