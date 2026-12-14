import React, { useState } from 'react';
import { Activity, AlertTriangle, Pause, Play, X, ZapOff } from 'lucide-react';
import { Button, Divider, Dot, Icon, IconButton, Row, SegmentedControl, Stack } from '#shared/ui';
import {
  ButtonSize,
  ButtonVariant,
  DotSize,
  DotTone,
  IconSize,
  SegmentedControlRole,
  SegmentedControlSize,
} from '#shared/types';
import { cn } from '#shared/utils/classNames';
import {
  DEV_NETWORK_DELAY_OPTIONS,
  DevNetworkDelay,
  useDevNetwork,
  type HeldNetworkRequest,
} from './devNetworkInterceptor';

const DELAY_SEGMENT_OPTIONS = DEV_NETWORK_DELAY_OPTIONS.map((opt) => ({
  value: String(opt.value),
  label: opt.label,
}));

function formatDevSummary(
  minDelayMs: DevNetworkDelay,
  failNext: boolean,
  holdRequests: boolean,
  heldCount: number,
): string {
  const parts: string[] = [];
  if (minDelayMs !== DevNetworkDelay.OFF) {
    const label = DEV_NETWORK_DELAY_OPTIONS.find((opt) => opt.value === minDelayMs)?.label;
    if (label) {
      parts.push(label);
    }
  }
  if (failNext) {
    parts.push('Fail next');
  }
  if (holdRequests) {
    parts.push(heldCount > 0 ? `Hold (${heldCount})` : 'Hold');
  }
  return parts.length > 0 ? `DEV · ${parts.join(' · ')}` : 'DEV';
}

/**
 * Dev-only floating network simulator panel (lazy-loaded strictly under `import.meta.env.DEV`).
 * Controls real `apiClient` requests with minimum latency, one-shot failure, and hold/release gates.
 */
export function DevNetworkPanel() {
  const [isOpen, setIsOpen] = useState(() => useDevNetwork.getState().holdRequests);
  const {
    minDelayMs,
    failNext,
    holdRequests,
    heldRequests,
    setDelay,
    setFailNext,
    setHold,
    releaseAllHeld: actionReleaseAll,
  } = useDevNetwork();

  const hasDelay = minDelayMs !== DevNetworkDelay.OFF;
  const hasActiveRule = hasDelay || failNext || holdRequests || heldRequests.length > 0;
  let activeDotTone = DotTone.MUTED;
  if (failNext || heldRequests.length > 0) {
    activeDotTone = DotTone.DANGER;
  } else if (hasDelay || holdRequests) {
    activeDotTone = DotTone.WARNING;
  }

  const actionToggleOpen = () => {
    setIsOpen((prev) => !prev);
  };

  const actionClose = () => {
    setIsOpen(false);
  };

  const actionSetDelay = (value: string) => {
    const match = DEV_NETWORK_DELAY_OPTIONS.find((opt) => String(opt.value) === value);
    if (match) {
      setDelay(match.value);
    }
  };

  const actionToggleFailNext = () => {
    setFailNext(!failNext);
  };

  const actionToggleHold = () => {
    setHold(!holdRequests);
  };

  const actionReleaseRequest = (req: HeldNetworkRequest) => () => {
    req.release();
  };

  const actionFailRequest = (req: HeldNetworkRequest) => () => {
    req.fail();
  };

  return (
    <div className="fixed bottom-5 left-5 z-overlay flex flex-col items-start gap-2">
      {isOpen && (
        <div
          role="region"
          aria-label="Dev network controls"
          className="w-72 rounded-surface border border-line-default bg-surface-secondary/95 p-3 opacity-80 shadow-elevated backdrop-blur-md"
        >
          <Stack sm>
            <Row between>
              <Row xs>
                <Icon icon={Activity} size={IconSize.SM} />
                <span className="text-body-small font-semibold text-content-primary">Dev Network</span>
              </Row>
              <IconButton
                variant={ButtonVariant.GHOST}
                size={ButtonSize.XS}
                aria-label="Close dev network panel"
                onClick={actionClose}
                icon={<Icon icon={X} size={IconSize.XS} />}
              />
            </Row>

            <Divider />

            <Stack xs>
              <span className="text-micro font-medium uppercase tracking-wider text-content-muted">Min Latency</span>
              <SegmentedControl
                size={SegmentedControlSize.XS}
                role={SegmentedControlRole.RADIOGROUP}
                fullWidth
                aria-label="Minimum request latency"
                options={DELAY_SEGMENT_OPTIONS}
                value={String(minDelayMs)}
                onChange={actionSetDelay}
              />
            </Stack>

            <Row sm>
              <Button
                variant={failNext ? ButtonVariant.DANGER : ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                leftIcon={<Icon icon={ZapOff} size={IconSize.XS} />}
                onClick={actionToggleFailNext}
                className="flex-1"
              >
                {failNext ? 'Fail Next: ON' : 'Fail Next'}
              </Button>
              <Button
                variant={holdRequests ? ButtonVariant.ACCENT_SOFT : ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                leftIcon={<Icon icon={holdRequests ? Play : Pause} size={IconSize.XS} />}
                onClick={actionToggleHold}
                className="flex-1"
              >
                {holdRequests ? 'Hold: ON' : 'Hold Calls'}
              </Button>
            </Row>

            {heldRequests.length > 0 && (
              <>
                <Divider />
                <Stack xs>
                  <Row between>
                    <span className="text-micro font-medium uppercase tracking-wider text-warning-content">
                      Held ({heldRequests.length})
                    </span>
                    <Button variant={ButtonVariant.GHOST} size={ButtonSize.XS} onClick={actionReleaseAll}>
                      Release All
                    </Button>
                  </Row>
                  <div className="max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
                    {heldRequests.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-control border border-line-subtle bg-surface-primary px-2 py-1"
                      >
                        <Row between xs>
                          <span
                            className="min-w-0 truncate font-mono text-micro text-content-secondary"
                            title={req.endpoint}
                          >
                            {req.method} {req.endpoint}
                          </span>
                          <Row xs className="shrink-0">
                            <IconButton
                              variant={ButtonVariant.GHOST}
                              size={ButtonSize.XS}
                              aria-label={`Release ${req.endpoint}`}
                              title="Release"
                              onClick={actionReleaseRequest(req)}
                              icon={<Icon icon={Play} size={IconSize.XS} />}
                            />
                            <IconButton
                              variant={ButtonVariant.GHOST}
                              size={ButtonSize.XS}
                              aria-label={`Fail ${req.endpoint}`}
                              title="Fail"
                              onClick={actionFailRequest(req)}
                              icon={<Icon icon={AlertTriangle} size={IconSize.XS} />}
                            />
                          </Row>
                        </Row>
                      </div>
                    ))}
                  </div>
                </Stack>
              </>
            )}
          </Stack>
        </div>
      )}

      <Button
        variant={ButtonVariant.SECONDARY}
        size={ButtonSize.XS}
        onClick={actionToggleOpen}
        aria-expanded={isOpen}
        aria-label="Toggle dev network controls"
        className={cn(
          'rounded-full border bg-surface-secondary/90 px-2.5 shadow-elevated backdrop-blur-md transition-opacity hover:opacity-100 focus-visible:opacity-100',
          heldRequests.length > 0 ? 'opacity-100' : 'opacity-20',
          hasActiveRule ? 'border-warning-line text-content-primary' : 'border-line-default text-content-muted',
        )}
      >
        <Dot size={DotSize.XS} tone={activeDotTone} pulse={heldRequests.length > 0 || failNext} />
        <span className="font-mono text-micro">
          {formatDevSummary(minDelayMs, failNext, holdRequests, heldRequests.length)}
        </span>
      </Button>
    </div>
  );
}
