import React, { useCallback } from 'react';
import { motion } from 'motion/react';
import { ArrowUp, FastForward, Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import { scrollWindowToTop } from '#shared/hooks/ui';
import { Dot, Icon, IconButton, Tooltip } from '#shared/ui';
import {
  ButtonSize,
  ButtonVariant,
  DotSize,
  DotTone,
  FeedWaveStatus,
  IconSize,
  IconTone,
  TooltipPlacement,
} from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { useWaveCountdown } from './useWaveCountdown';

enum CassetteReelTone {
  CYAN = 'cyan',
  PINK = 'pink',
}

interface CassetteReelRingProps {
  tone: CassetteReelTone;
  rolling: boolean;
  fast: boolean;
}

/**
 * 6-notch cassette reel ring framing each circular button.
 * Uses CSS `animate-paused` so pausing or hovering freezes the reel at its exact stopped angle.
 */
function CassetteReelRing({ tone, rolling, fast }: CassetteReelRingProps) {
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)]',
        fast ? 'animate-cassette-reel-fast' : 'animate-cassette-reel',
        !rolling && 'animate-paused',
        tone === CassetteReelTone.CYAN ? 'text-accent-content/70' : 'text-accent-secondary-content/70',
      )}
    >
      <circle
        cx="28"
        cy="28"
        r="26"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeDasharray="10 17.23"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface FeedWaveDockProps {
  loadedCount: number;
  totalCount: number;
  loadedWavesCount: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isWaveExpanding?: boolean;
  fetchNextPageError?: string;
  onLoadNextWave: () => void;
  onPrefetchNextWave?: () => void;
}

export function FeedWaveDock({
  loadedCount,
  totalCount,
  loadedWavesCount,
  hasNextPage,
  isFetchingNextPage,
  isWaveExpanding = false,
  fetchNextPageError,
  onLoadNextWave,
  onPrefetchNextWave,
}: FeedWaveDockProps) {
  const { dockRef, status, isPaused, isHovered, setIsHovered, countdownSeconds, countdownProgress, togglePause } =
    useWaveCountdown({
      loadedCount,
      hasNextPage,
      isFetchingNextPage,
      isWaveExpanding,
      fetchNextPageError,
      onLoadNextWave,
      onPrefetchNextWave,
    });

  const actionLoadNow = useCallback(() => {
    onLoadNextWave();
  }, [onLoadNextWave]);

  const actionTogglePause = useCallback(() => {
    togglePause();
  }, [togglePause]);

  const actionBackToTop = useCallback(() => {
    scrollWindowToTop();
  }, []);

  const listenPointerEnter = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'mouse') {
        setIsHovered(true);
      }
    },
    [setIsHovered],
  );

  const listenPointerLeave = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'mouse') {
        setIsHovered(false);
      }
    },
    [setIsHovered],
  );

  const isTapeRolling = (status === FeedWaveStatus.COUNTDOWN && !isHovered) || status === FeedWaveStatus.LOADING;
  const isTapeFast = status === FeedWaveStatus.LOADING;
  const isLeftDisabled = !hasNextPage || status === FeedWaveStatus.LOADING || status === FeedWaveStatus.ERROR;
  const showLeftReel = status !== FeedWaveStatus.ERROR;
  const showRightReel = hasNextPage || loadedWavesCount > 1;

  const rightLabel =
    status === FeedWaveStatus.COMPLETE
      ? 'Back to top'
      : status === FeedWaveStatus.ERROR
        ? 'Retry wave'
        : status === FeedWaveStatus.COUNTDOWN
          ? 'Skip wait'
          : 'Load next wave';

  const rightIcon =
    status === FeedWaveStatus.COMPLETE ? ArrowUp : status === FeedWaveStatus.ERROR ? RotateCcw : FastForward;

  const actionRightPrimary = status === FeedWaveStatus.COMPLETE ? actionBackToTop : actionLoadNow;

  return (
    <div ref={dockRef} className="relative flex justify-center pt-6 -mb-6 sm:-mb-8 select-none">
      {/* Barely-visible wet neon-asphalt surface plane above the footer separator */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center overflow-hidden"
      >
        <div className="h-px w-full max-w-2xl bg-gradient-to-r from-transparent via-content-muted/15 to-transparent" />
        <div className="h-10 sm:h-11 w-full max-w-3xl neon-asphalt-shelf" />
      </div>

      {/* Single sized container anchoring the cassette shell, contact shadow, and reel light bounce */}
      <div className="relative w-[316px] sm:w-[360px] shrink-0">
        {/* Soft grounded contact shadow & wet reel light bounce directly beneath the cassette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-2 bottom-0 flex items-end justify-between px-7"
        >
          <span
            className={cn(
              'h-3 w-16 rounded-full bg-accent-fill/25 blur-md transition-opacity duration-300',
              isTapeRolling || isPaused ? 'opacity-90' : 'opacity-40',
            )}
          />
          <span
            className={cn(
              'h-3 w-16 rounded-full bg-accent-secondary-fill/25 blur-md transition-opacity duration-300',
              isTapeRolling ? 'opacity-85' : 'opacity-40',
            )}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-0.5 bottom-0 h-2 rounded-full bg-app-surface/90 blur-xs"
        />

        {/* Static-width 2.5D smoked-acrylic neon cassette resting on the wet asphalt surface */}
        <div
          role="region"
          aria-label="Feed loading progress"
          onPointerEnter={listenPointerEnter}
          onPointerLeave={listenPointerLeave}
          className="relative z-10 w-full overflow-hidden rounded-t-surface neon-cassette-shell"
        >
          {/* Top timer bar: strictly reflects the active countdown / loading sweep */}
          <div aria-hidden="true" className="relative h-0.5 w-full overflow-hidden bg-surface-tertiary/60">
            {(status === FeedWaveStatus.COUNTDOWN || status === FeedWaveStatus.PAUSED) && (
              <motion.div
                className="absolute inset-0 origin-left bg-gradient-to-r from-accent-fill via-content-primary to-accent-secondary-fill"
                style={{ scaleX: countdownProgress }}
              />
            )}
            {status === FeedWaveStatus.LOADING && (
              <div className="absolute inset-0 bg-gradient-to-r from-accent-fill via-accent-secondary-fill to-accent-fill animate-pulse" />
            )}
            {status === FeedWaveStatus.ERROR && <div className="absolute inset-0 bg-danger-fill" />}
          </div>

          {/* Cassette body: fixed 3-column grid so reel buttons never shift */}
          <div className="relative grid grid-cols-[56px_1fr_56px] items-center gap-3 px-4 py-4">
            {/* Dark horizontal magnetic tape track lines spanning between the left & right reels */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-1/2 -translate-y-1/2 flex flex-col gap-2.5"
            >
              <div className="h-px w-full bg-surface-tertiary" />
              <div className="h-1.5 w-full bg-app-surface/70 border-y border-line-subtle" />
              <div className="h-px w-full bg-surface-tertiary" />
            </div>

            {/* Left Reel Slot: Neon Cyan Pause / Resume button (stays muted at THE END) */}
            <div className="relative z-10 flex h-12 w-[56px] items-center justify-center">
              {showLeftReel ? (
                <div className="relative flex items-center justify-center">
                  <CassetteReelRing tone={CassetteReelTone.CYAN} rolling={isTapeRolling} fast={isTapeFast} />
                  <Tooltip
                    placement={TooltipPlacement.TOP}
                    content={
                      status === FeedWaveStatus.COMPLETE
                        ? 'All plans loaded'
                        : isPaused
                          ? 'Resume auto-load'
                          : 'Pause auto-load'
                    }
                  >
                    <IconButton
                      variant={ButtonVariant.GHOST}
                      size={ButtonSize.LG}
                      disabled={isLeftDisabled}
                      onClick={actionTogglePause}
                      aria-label={
                        status === FeedWaveStatus.COMPLETE
                          ? 'All plans loaded'
                          : isPaused
                            ? 'Resume auto-load'
                            : 'Pause auto-load'
                      }
                      className={cn(
                        'rounded-full',
                        status === FeedWaveStatus.COMPLETE
                          ? 'bg-surface-secondary text-content-muted opacity-50'
                          : isPaused
                            ? 'bg-accent-fill text-content-on-accent hover:bg-accent-fill-hover neon-glow-accent'
                            : 'bg-accent-surface text-accent-content hover:bg-accent-surface-hover',
                      )}
                      icon={<Icon icon={isPaused && hasNextPage ? Play : Pause} size={IconSize.MD} />}
                    />
                  </Tooltip>
                </div>
              ) : (
                <span
                  aria-hidden="true"
                  className="h-9 w-9 rounded-full bg-surface-secondary/50 ring-1 ring-inset ring-line-subtle"
                />
              )}
            </div>

            {/* Center Cassette Tape Window (fixed height & width, dark moving magnetic tape behind counter) */}
            <div
              className={cn(
                'relative z-10 flex h-12 min-w-0 flex-col items-center justify-center overflow-hidden rounded-control bg-app-surface/90 px-3 text-center ring-1 ring-inset neon-cassette-window',
                status === FeedWaveStatus.ERROR ? 'ring-danger-line' : 'ring-line-subtle',
              )}
            >
              {/* Moving dark magnetic tape ribbon spanning the window */}
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-1.5 -inset-x-6 flex flex-col justify-between opacity-75 neon-cassette-tape',
                  isTapeFast ? 'animate-cassette-tape-fast' : 'animate-cassette-tape',
                  !isTapeRolling && 'animate-paused',
                )}
              >
                <div className="h-px w-full bg-line-default/60" />
                <div className="h-px w-full bg-line-default/60" />
              </div>

              {/* Subtle top glass sheen & cassette window ruler ticks */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-surface-tertiary/35 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 bottom-0.5 flex items-end justify-between opacity-45"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((tick) => (
                  <span key={tick} className={cn('w-px bg-content-muted', tick === 4 ? 'h-1.5' : 'h-1')} />
                ))}
              </div>

              <div className="relative z-10 flex items-center justify-center gap-1.5 text-body-small">
                {status === FeedWaveStatus.LOADING && (
                  <Icon icon={Loader2} size={IconSize.XS} tone={IconTone.ACCENT} className="animate-spin" />
                )}
                {status !== FeedWaveStatus.LOADING && status !== FeedWaveStatus.COMPLETE && (
                  <Dot
                    size={DotSize.XS}
                    tone={
                      status === FeedWaveStatus.ERROR
                        ? DotTone.DANGER
                        : status === FeedWaveStatus.PAUSED
                          ? DotTone.WARNING
                          : DotTone.ACCENT
                    }
                    pulse={status === FeedWaveStatus.COUNTDOWN && !isHovered}
                  />
                )}

                <span
                  className={cn(
                    'truncate font-display text-content-primary tabular-nums',
                    status === FeedWaveStatus.COMPLETE
                      ? 'text-body sm:text-subheading font-bold tracking-widest uppercase'
                      : 'font-semibold tracking-wide',
                  )}
                >
                  {status === FeedWaveStatus.COMPLETE ? 'THE END' : `${loadedCount} / ${totalCount}`}
                </span>
              </div>

              {status !== FeedWaveStatus.COMPLETE && (
                <span
                  title={status === FeedWaveStatus.ERROR ? fetchNextPageError : undefined}
                  className={cn(
                    'relative z-10 w-full truncate text-micro uppercase tracking-wider tabular-nums',
                    status === FeedWaveStatus.ERROR ? 'font-medium text-danger-content' : 'text-content-muted',
                  )}
                  aria-live="polite"
                >
                  {status === FeedWaveStatus.COUNTDOWN &&
                    (isHovered ? `Held · ${countdownSeconds}s` : `Next in ${countdownSeconds}s`)}
                  {status === FeedWaveStatus.LOADING && 'Loading wave…'}
                  {status === FeedWaveStatus.PAUSED && `Paused · ${countdownSeconds}s`}
                  {status === FeedWaveStatus.IDLE && `Wave ${loadedWavesCount}`}
                  {status === FeedWaveStatus.ERROR && 'Load failed · Tap retry'}
                </span>
              )}
            </div>

            {/* Right Reel Slot: Soft Ghosty Neon Pink Skip / Load / Retry / Top button */}
            <div className="relative z-10 flex h-12 w-[56px] items-center justify-center">
              {showRightReel ? (
                <div className="relative flex items-center justify-center">
                  <CassetteReelRing tone={CassetteReelTone.PINK} rolling={isTapeRolling} fast={isTapeFast} />
                  <Tooltip placement={TooltipPlacement.TOP} content={rightLabel}>
                    <IconButton
                      variant={ButtonVariant.GHOST}
                      size={ButtonSize.LG}
                      isLoading={status === FeedWaveStatus.LOADING}
                      onClick={actionRightPrimary}
                      aria-label={rightLabel}
                      className={cn(
                        'rounded-full',
                        status === FeedWaveStatus.ERROR
                          ? 'bg-danger-surface text-danger-content ring-1 ring-danger-line hover:ring-danger-fill'
                          : 'bg-accent-secondary-surface text-accent-secondary-content hover:bg-accent-secondary-surface-hover',
                      )}
                      icon={<Icon icon={rightIcon} size={IconSize.MD} />}
                    />
                  </Tooltip>
                </div>
              ) : (
                <span
                  aria-hidden="true"
                  className="h-9 w-9 rounded-full bg-surface-secondary/50 ring-1 ring-inset ring-line-subtle"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
