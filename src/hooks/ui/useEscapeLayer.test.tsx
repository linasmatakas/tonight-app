import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { useEscapeLayer } from './useEscapeLayer';

interface LayerHarnessProps {
  enabled: boolean;
  onEscape: () => void;
}

function LayerHarness({ enabled, onEscape }: LayerHarnessProps): React.ReactElement | null {
  useEscapeLayer(enabled, onEscape);
  return null;
}

function dispatchEscape(options?: { cancelable?: boolean; prePrevent?: boolean }): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: options?.cancelable ?? true,
  });
  if (options?.prePrevent) {
    event.preventDefault();
  }
  window.dispatchEvent(event);
  return event;
}

describe('useEscapeLayer', () => {
  afterEach(() => {
    cleanup();
  });

  it('dispatches Escape strictly to the top-most active layer in LIFO order', () => {
    const calls: string[] = [];
    const actionEscapeMap = () => {
      calls.push('map');
    };
    const actionEscapeModal = () => {
      calls.push('modal');
    };
    const actionEscapeDropdown = () => {
      calls.push('dropdown');
    };

    const first = render(<LayerHarness enabled onEscape={actionEscapeMap} />);
    const second = render(<LayerHarness enabled onEscape={actionEscapeModal} />);
    const third = render(<LayerHarness enabled onEscape={actionEscapeDropdown} />);

    const ev1 = dispatchEscape();
    expect(ev1.defaultPrevented).toBe(true);
    expect(calls).toEqual(['dropdown']);

    third.unmount();
    dispatchEscape();
    expect(calls).toEqual(['dropdown', 'modal']);

    second.unmount();
    dispatchEscape();
    expect(calls).toEqual(['dropdown', 'modal', 'map']);

    first.unmount();
    const evAfterUnmount = dispatchEscape();
    expect(evAfterUnmount.defaultPrevented).toBe(false);
    expect(calls).toEqual(['dropdown', 'modal', 'map']);
  });

  it('promotes a re-enabled layer to the top and preserves order when only handler changes', () => {
    const calls: string[] = [];
    const actionBaseV1 = vi.fn(() => {
      calls.push('base-v1');
    });
    const actionBaseV2 = vi.fn(() => {
      calls.push('base-v2');
    });
    const actionTop = vi.fn(() => {
      calls.push('top');
    });

    const base = render(<LayerHarness enabled onEscape={actionBaseV1} />);
    const top = render(<LayerHarness enabled onEscape={actionTop} />);

    // Updating base handler must NOT steal priority from top layer
    base.rerender(<LayerHarness enabled onEscape={actionBaseV2} />);
    dispatchEscape();
    expect(calls).toEqual(['top']);

    // Disabling top drops back to base with latest handler
    top.rerender(<LayerHarness enabled={false} onEscape={actionTop} />);
    dispatchEscape();
    expect(calls).toEqual(['top', 'base-v2']);

    // Re-enabling top pushes it back onto the top of the stack
    top.rerender(<LayerHarness enabled onEscape={actionTop} />);
    dispatchEscape();
    expect(calls).toEqual(['top', 'base-v2', 'top']);
  });

  it('ignores non-Escape keys and already defaultPrevented events', () => {
    const actionEscape = vi.fn();
    render(<LayerHarness enabled onEscape={actionEscape} />);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    dispatchEscape({ prePrevent: true });

    expect(actionEscape).not.toHaveBeenCalled();
  });
});
