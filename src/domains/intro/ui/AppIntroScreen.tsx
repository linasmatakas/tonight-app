import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '#shared/ui/Button';
import { Dot } from '#shared/ui/Dot';
import { Icon } from '#shared/ui/Icon';
import { ButtonSize, ButtonVariant, DotSize, DotTone, IconSize, IconTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { CityGirlFrame } from './CityGirlFrame';
import { CookingGamerFrame } from './CookingGamerFrame';
import { CyberpunkBarFrame } from './CyberpunkBarFrame';
import { RiverwalkManFrame } from './RiverwalkManFrame';

interface AppIntroScreenProps {
  onComplete: () => void;
  isAppReady?: boolean;
}

const FRAME_EXIT_TIMING_CLASS =
  'opacity-0 duration-[750ms] md:duration-[850ms] ease-[cubic-bezier(0.32,0,0.67,0)] md:ease-[cubic-bezier(0.4,0,0.2,1)]';

const INTRO_FRAMES = [
  {
    id: 'city-girl',
    Component: CityGirlFrame,
    enterDelayMs: 0,
    exitClass: `-translate-x-[115vw] md:translate-x-[55%] md:translate-y-[55%] md:scale-10 ${FRAME_EXIT_TIMING_CLASS}`,
  },
  {
    id: 'cooking-gamer',
    Component: CookingGamerFrame,
    enterDelayMs: 80,
    exitClass: `translate-x-[115vw] md:-translate-x-[55%] md:translate-y-[55%] md:scale-10 ${FRAME_EXIT_TIMING_CLASS}`,
  },
  {
    id: 'riverwalk-man',
    Component: RiverwalkManFrame,
    enterDelayMs: 120,
    exitClass: `-translate-x-[115vw] md:translate-x-[55%] md:-translate-y-[55%] md:scale-10 ${FRAME_EXIT_TIMING_CLASS}`,
  },
  {
    id: 'cyberpunk-bar',
    Component: CyberpunkBarFrame,
    enterDelayMs: 160,
    exitClass: `translate-x-[115vw] md:-translate-x-[55%] md:-translate-y-[55%] md:scale-10 ${FRAME_EXIT_TIMING_CLASS}`,
  },
] as const;

export function AppIntroScreen({
  onComplete,
  isAppReady = true,
}: AppIntroScreenProps) {
  const [isExiting, setIsExiting] = useState(false);
  const [isQuickSkipping, setIsQuickSkipping] = useState(false);
  const [minDurationElapsed, setMinDurationElapsed] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Gathering tonight’s vibes...');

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

  // Progression of loading messages and minimum intro showcase timer
  useEffect(() => {
    const timer1 = setTimeout(() => {
      setLoadingMessage('Loading anonymous plans & city maps...');
    }, 700);

    const timer2 = setTimeout(() => {
      setLoadingMessage('Connecting nocturnal explorers...');
    }, 1400);

    const timer3 = setTimeout(() => {
      setLoadingMessage('Tonight is live!');
    }, 2100);

    const minTimer = setTimeout(() => {
      setMinDurationElapsed(true);
    }, 2600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(minTimer);
    };
  }, []);

  // Exit once both minimum intro duration and background workspace mount complete
  useEffect(() => {
    if (minDurationElapsed && isAppReady) {
      setIsExiting(true);
    }
  }, [minDurationElapsed, isAppReady]);

  const onCompleteRef = React.useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // When exiting starts, fire onComplete after full departure (950ms) or quick skip dissolve (180ms)
  useEffect(() => {
    if (isExiting) {
      const exitDurationMs = isQuickSkipping ? 180 : 950;
      const finishTimer = setTimeout(() => {
        onCompleteRef.current();
      }, exitDurationMs);
      return () => clearTimeout(finishTimer);
    }
  }, [isExiting, isQuickSkipping]);

  const actionSkip = () => {
    if (!isAppReady || isExiting) {
      return;
    }
    setIsQuickSkipping(true);
    setIsExiting(true);
  };

  const isFrameExiting = isExiting && !isQuickSkipping;

  return (
    <div
      className={cn(
        'fixed inset-0 z-overlay flex flex-col bg-surface-primary text-content-primary overflow-hidden select-none touch-none overscroll-none transition-[translate,scale,transform,opacity] duration-150 ease-out motion-reduce:transition-none',
        isQuickSkipping && isExiting
          ? 'opacity-0 scale-[0.985]'
          : 'animate-intro-fade-in opacity-100 scale-100'
      )}
    >
      {/* Ambient background glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/3 -translate-x-1/2 w-[700px] h-[500px] bg-accent-fill/18 blur-[150px] rounded-full" />
        <div className="absolute bottom-10 left-10 w-[440px] h-[440px] bg-accent-secondary-fill/16 blur-[135px] rounded-full" />
        <div className="absolute top-10 right-10 w-[480px] h-[480px] bg-accent-secondary-fill/14 blur-[140px] rounded-full" />
      </div>

      {/* Main Frames Grid / Rows Container */}
      {/* On desktop: 2x2 grid filling screen while strictly preserving 16:9 image aspect ratio */}
      {/* On mobile: 4 rows filling 100% of vertical height with 0 horizontal padding */}
      <div className="relative z-10 flex-1 w-full h-full p-0 md:p-3 lg:p-4 flex items-center justify-center">
        <div
          className="w-full h-full md:h-auto max-w-none md:max-w-[calc((100vh-2.5rem)*16/9)] md:max-h-[calc(100vh-2.5rem)] md:aspect-video grid grid-cols-1 md:grid-cols-2 md:grid-rows-2 gap-0 md:gap-3 lg:gap-4 items-center justify-center"
        >
          {INTRO_FRAMES.map(({ id, Component, enterDelayMs, exitClass }) => (
            <div
              key={id}
              style={!isFrameExiting && enterDelayMs > 0 ? { animationDelay: `${enterDelayMs}ms` } : undefined}
              className={cn(
                'h-[25vh] md:h-full md:w-full md:aspect-video transition-[translate,scale,transform,opacity] motion-reduce:transition-none',
                isFrameExiting ? exitClass : 'animate-intro-frame-enter opacity-100 scale-100 translate-x-0 translate-y-0'
              )}
            >
              <Component />
            </div>
          ))}
        </div>
      </div>

      {/* Floating Loading Message Status - Semi-transparent */}
      <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
        <div
          className={cn(
            'transition-[translate,scale,transform,opacity] ease-out motion-reduce:transition-none',
            isQuickSkipping ? 'duration-[150ms]' : 'duration-[400ms]',
            isExiting
              ? 'opacity-0 translate-y-[15px] scale-95'
              : 'animate-intro-pill-enter opacity-100 translate-y-0 scale-100'
          )}
        >
          <div className="flex items-center gap-2 rounded-full border border-line-strong bg-app-surface/90 px-4 py-1.5 text-body-small font-medium text-content-secondary backdrop-blur-md shadow-xl">
            <Dot size={DotSize.SM} tone={DotTone.ACCENT} ping />
            <span className="tracking-wide select-none">{loadingMessage}</span>
          </div>
        </div>
      </div>

      {/* Minimal floating skip button shown only once the background workspace is ready */}
      {isAppReady && (
        <div
          className={cn(
            'absolute top-3 right-3 z-30 pointer-events-auto transition-[translate,scale,transform,opacity] ease-out motion-reduce:transition-none',
            isQuickSkipping ? 'duration-[120ms]' : 'duration-[250ms]',
            isExiting
              ? 'opacity-0 scale-[0.85]'
              : 'animate-intro-button-enter opacity-100 scale-100'
          )}
        >
          <Button
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.SM}
            pill
            onClick={actionSkip}
            rightIcon={<Icon icon={ArrowRight} size={IconSize.SM} tone={IconTone.ACCENT} />}
            className="bg-app-surface/90 backdrop-blur-md shadow-lg text-content-primary"
            aria-label="Enter App"
          >
            Enter
          </Button>
        </div>
      )}
    </div>
  );
}
