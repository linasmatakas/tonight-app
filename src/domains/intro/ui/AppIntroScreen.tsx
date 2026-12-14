import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '#shared/ui/Button';
import { Dot } from '#shared/ui/Dot';
import { Icon } from '#shared/ui/Icon';
import { ButtonSize, ButtonVariant, DotSize, DotTone, IconSize, IconTone, IntroPhase } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { CityGirlFrame } from './CityGirlFrame';
import { CookingGamerFrame } from './CookingGamerFrame';
import { CyberpunkBarFrame } from './CyberpunkBarFrame';
import { RiverwalkManFrame } from './RiverwalkManFrame';

interface AppIntroScreenProps {
  onComplete: () => void;
  onPhaseChange: (phase: IntroPhase) => void;
  isAppReady?: boolean;
}

interface IntroTimelineScene {
  id: string;
  timeStamp: string;
  vibeLabel: string;
  Component: React.ComponentType;
}

const INTRO_TIMELINE_SCENES: readonly IntroTimelineScene[] = [
  {
    id: 'city-girl',
    timeStamp: '19:45',
    vibeLabel: 'GOLDEN HOUR',
    Component: CityGirlFrame,
  },
  {
    id: 'cooking-gamer',
    timeStamp: '21:10',
    vibeLabel: 'STAYING IN',
    Component: CookingGamerFrame,
  },
  {
    id: 'riverwalk-man',
    timeStamp: '22:40',
    vibeLabel: 'OUT IN THE CITY',
    Component: RiverwalkManFrame,
  },
  {
    id: 'cyberpunk-bar',
    timeStamp: '00:15',
    vibeLabel: 'LATE NIGHT',
    Component: CyberpunkBarFrame,
  },
];

interface IntroStatusStep {
  atMs: number;
  label: string;
}

const INTRO_STATUS_STEPS: readonly IntroStatusStep[] = [
  { atMs: 0, label: 'Loading city map...' },
  { atMs: 1050, label: 'Finding tonight’s moves...' },
  { atMs: 2150, label: 'Tonight is live.' },
];

const INTRO_CONTINUOUS_ROLL_MS = 3140;
const INTRO_MINI_EXPAND_MS = 360;
const INTRO_QUICK_SKIP_MS = 180;

const BACKDROP_FADE_CLASS: Record<IntroPhase, string> = {
  [IntroPhase.REEL]: 'opacity-100',
  [IntroPhase.EXPANDING]: 'duration-[320ms] opacity-0',
  [IntroPhase.QUICK_SKIP]: 'duration-[180ms] opacity-0',
};

export function AppIntroScreen({ onComplete, onPhaseChange, isAppReady = true }: AppIntroScreenProps) {
  const [statusIndex, setStatusIndex] = useState(0);
  const [rollComplete, setRollComplete] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>(IntroPhase.REEL);

  // Sync intro phase to App so the live mini website expands seamlessly when the continuous roll lands
  useEffect(() => {
    onPhaseChange(phase);
  }, [phase, onPhaseChange]);

  // Lock body/html scrolling while intro is active to prevent background scrolling
  useEffect(() => {
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const originalOverscroll = document.body.style.overscrollBehavior;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    const listenPreventScroll = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('wheel', listenPreventScroll, { passive: false });
    window.addEventListener('touchmove', listenPreventScroll, { passive: false });

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.body.style.overscrollBehavior = originalOverscroll;

      window.removeEventListener('wheel', listenPreventScroll);
      window.removeEventListener('touchmove', listenPreventScroll);
    };
  }, []);

  // Step calmly through 3 readable status cues (~1s each) reflecting real background loading, then expand
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    INTRO_STATUS_STEPS.forEach((step, index) => {
      if (step.atMs <= 0) {
        return;
      }
      timers.push(
        setTimeout(() => {
          setStatusIndex(index);
        }, step.atMs),
      );
    });

    timers.push(
      setTimeout(() => {
        setRollComplete(true);
      }, INTRO_CONTINUOUS_ROLL_MS),
    );

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  // Flow directly into mini-website expansion (no stop) as soon as the roll lands and workspace is ready
  useEffect(() => {
    if (!rollComplete || !isAppReady || phase !== IntroPhase.REEL) {
      return;
    }
    setPhase(IntroPhase.EXPANDING);
  }, [rollComplete, isAppReady, phase]);

  const onCompleteRef = React.useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Unmount intro right after the 360ms expansion (3.50s total) or 180ms quick skip
  useEffect(() => {
    if (phase === IntroPhase.REEL) {
      return;
    }
    const exitDurationMs = phase === IntroPhase.QUICK_SKIP ? INTRO_QUICK_SKIP_MS : INTRO_MINI_EXPAND_MS;
    const finishTimer = setTimeout(() => {
      onCompleteRef.current();
    }, exitDurationMs);
    return () => clearTimeout(finishTimer);
  }, [phase]);

  const actionSkip = () => {
    if (!isAppReady || phase !== IntroPhase.REEL) {
      return;
    }
    setPhase(IntroPhase.QUICK_SKIP);
  };

  const isExpanding = phase === IntroPhase.EXPANDING;
  const isQuickSkipping = phase === IntroPhase.QUICK_SKIP;
  const statusMessage = INTRO_STATUS_STEPS[statusIndex]?.label ?? INTRO_STATUS_STEPS[0].label;

  return (
    <>
      {/* Layer z-[40]: Nocturnal Tonite Canvas Backdrop behind both the timeline reel and mini website */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none fixed inset-0 z-[40] overflow-hidden bg-app-surface transition-opacity ease-out motion-reduce:transition-none',
          BACKDROP_FADE_CLASS[phase],
        )}
      >
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 w-[560px] h-[420px] bg-accent-fill/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-10 right-10 w-[480px] h-[480px] bg-accent-secondary-fill/10 blur-[150px] rounded-full" />
      </div>

      {/* Layer z-[42]: Continuous Tonight Timeline Column */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none fixed inset-0 z-[42] flex justify-center overflow-hidden select-none touch-none overscroll-none transition-opacity ease-out motion-reduce:transition-none',
          isQuickSkipping ? 'duration-[180ms] opacity-0' : 'animate-intro-fade-in opacity-100',
        )}
      >
        <div
          className={cn(
            'intro-timeline-track absolute top-1/2 flex flex-col gap-[var(--intro-gap)] bg-surface-primary border-x border-line-subtle px-[var(--intro-gutter-x)] pt-[var(--intro-pad-y)] pb-[65dvh] shadow-2xl',
            isExpanding && 'intro-timeline-track--expanding',
          )}
        >
          {/* Opening Tonite Brand Card positioned directly above the first evening moment */}
          <div className="pointer-events-none absolute top-[calc(var(--intro-pad-y)-var(--intro-step))] left-[var(--intro-gutter-x)] w-[var(--intro-frame-w)] h-[var(--intro-frame-h)]">
            <div className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden rounded-control border border-line-default bg-surface-secondary px-4 pb-6 sm:pb-8">
              <div className="absolute -top-14 -left-14 h-40 w-40 rounded-full bg-accent-fill/15 blur-3xl" />
              <div className="absolute -bottom-14 -right-14 h-40 w-40 rounded-full bg-accent-secondary-fill/15 blur-3xl" />
              <div className="absolute inset-x-0 bottom-0 neon-hairline" />

              <div className="relative flex items-center gap-3 sm:gap-4">
                <div className="relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-control border border-accent-fill bg-surface-primary neon-glow-dual shrink-0">
                  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="h-9 w-9 sm:h-10 sm:w-10">
                    <path d="M6 4H10V10H14V14H10V22H14V26H8L6 24V14H4V10H6V4Z" fill="var(--color-accent-content)" />
                    <path d="M16 10H26L28 12V26H24V14H20V26H16V10Z" fill="var(--color-accent-secondary-content)" />
                  </svg>
                </div>
                <div className="flex flex-col justify-center gap-1">
                  <span className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-none flex items-center">
                    <span className="text-accent-content neon-text-accent">to</span>
                    <span className="text-accent-secondary-content neon-text-secondary animate-neon-flicker">nite</span>
                  </span>
                  <p className="text-micro sm:text-caption uppercase tracking-[0.24em] text-content-secondary leading-none">
                    Plans &amp; moves
                  </p>
                </div>
              </div>
            </div>
          </div>

          {INTRO_TIMELINE_SCENES.map(({ id, timeStamp, vibeLabel, Component }) => (
            <div key={id} className="relative w-[var(--intro-frame-w)] h-[var(--intro-frame-h)] shrink-0">
              {/* Clean horizontal Tonight Timeline header sitting in the divider above each moment */}
              <div className="pointer-events-none absolute -top-[var(--intro-gap)] inset-x-0 h-[var(--intro-gap)] flex items-center justify-between px-0.5 font-mono text-[10px] sm:text-micro tracking-[0.2em] whitespace-nowrap">
                <span className="flex items-center gap-1.5 text-accent-content">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-fill" />
                  {timeStamp}
                </span>
                <span className="text-content-muted">{vibeLabel}</span>
              </div>

              <Component />
            </div>
          ))}

          {/* Live App Backing Slot: Live mini website rides right on top of this exact rectangle at z-[45] */}
          <div className="relative w-[var(--intro-frame-w)] h-[var(--intro-frame-h)] shrink-0 rounded-control bg-surface-primary ring-1 ring-accent-line">
            <div className="pointer-events-none absolute -top-[var(--intro-gap)] inset-x-0 h-[var(--intro-gap)] flex items-center justify-between px-0.5 font-mono text-[10px] sm:text-micro tracking-[0.2em] whitespace-nowrap">
              <span className="flex items-center gap-1.5 text-accent-secondary-content">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-secondary-fill" />
                NOW
              </span>
              <span className="text-content-secondary">LIVE TONITE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Layer z-[46]: Crisp Active Frame Focus Border around the center viewport window */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none fixed left-1/2 top-1/2 z-[46] -translate-x-1/2 -translate-y-1/2 w-[var(--intro-frame-w)] h-[var(--intro-frame-h)] rounded-control ring-1 ring-line-strong transition-opacity duration-[180ms] ease-out motion-reduce:transition-none',
          isExpanding || isQuickSkipping ? 'opacity-0' : 'opacity-100',
        )}
      />

      {/* Layer z-[48]: Seamless Full-Width Top & Bottom Depth Scrims */}
      <div
        aria-hidden="true"
        className={cn(
          'intro-timeline-scrim pointer-events-none fixed top-0 inset-x-0 z-[48] bg-gradient-to-b from-app-surface/85 via-surface-primary/45 to-transparent backdrop-blur-[2px] transition-opacity duration-[240ms] ease-out motion-reduce:transition-none',
          isExpanding || isQuickSkipping ? 'opacity-0' : 'opacity-100',
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          'intro-timeline-scrim pointer-events-none fixed bottom-0 inset-x-0 z-[48] bg-gradient-to-t from-app-surface/85 via-surface-primary/45 to-transparent backdrop-blur-[2px] transition-opacity duration-[240ms] ease-out motion-reduce:transition-none',
          isExpanding || isQuickSkipping ? 'opacity-0' : 'opacity-100',
        )}
      />

      {/* Layer z-[50]: Floating Loading Message Status */}
      <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-[50] pointer-events-none select-none">
        <div
          className={cn(
            'transition-[transform,opacity] ease-out motion-reduce:transition-none',
            isQuickSkipping ? 'duration-[150ms]' : 'duration-[220ms]',
            isExpanding || isQuickSkipping
              ? 'opacity-0 translate-y-[10px] scale-95'
              : 'animate-intro-pill-enter opacity-100 translate-y-0 scale-100',
          )}
        >
          <div className="flex items-center gap-2.5 rounded-full border border-line-strong bg-surface-secondary/95 px-4 py-1.5 text-body-small font-medium text-content-secondary shadow-xl">
            <Dot size={DotSize.SM} tone={DotTone.ACCENT} ping />
            <span key={statusIndex} className="animate-intro-caption-swap tracking-wide whitespace-nowrap">
              {statusMessage}
            </span>
          </div>
        </div>
      </div>

      {/* Layer z-[50]: Minimal floating skip button shown only once the background workspace is ready */}
      {isAppReady && (
        <div
          className={cn(
            'fixed top-3 right-3 z-[50] pointer-events-auto transition-[transform,opacity] ease-out motion-reduce:transition-none',
            isQuickSkipping ? 'duration-[120ms]' : 'duration-[180ms]',
            isExpanding || isQuickSkipping
              ? 'opacity-0 scale-[0.85] pointer-events-none'
              : 'animate-intro-button-enter opacity-100 scale-100',
          )}
        >
          <Button
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.SM}
            pill
            onClick={actionSkip}
            rightIcon={<Icon icon={ArrowRight} size={IconSize.SM} tone={IconTone.ACCENT} />}
            className="bg-surface-secondary/95 shadow-lg text-content-primary"
            aria-label="Enter App"
          >
            Enter
          </Button>
        </div>
      )}
    </>
  );
}
