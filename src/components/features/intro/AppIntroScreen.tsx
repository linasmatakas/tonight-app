import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Button, Dot, Icon } from '#shared/ui';
import { ButtonSize, ButtonVariant, DotSize, DotTone, IconSize, IconTone } from '#shared/types';
import { CityGirlFrame } from './CityGirlFrame';
import { CookingGamerFrame } from './CookingGamerFrame';
import { CyberpunkBarFrame } from './CyberpunkBarFrame';
import { RiverwalkManFrame } from './RiverwalkManFrame';

interface AppIntroScreenProps {
  onComplete: () => void;
  isAppReady?: boolean;
}

export function AppIntroScreen({
  onComplete,
  isAppReady = true,
}: AppIntroScreenProps) {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768;
    }
    return false;
  });

  const [isExiting, setIsExiting] = useState(false);
  const [isQuickSkipping, setIsQuickSkipping] = useState(false);
  const [minDurationElapsed, setMinDurationElapsed] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Gathering tonight’s vibes...');

  // Track viewport size for mobile vs desktop exit animation
  useEffect(() => {
    const listenResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', listenResize);
    return () => window.removeEventListener('resize', listenResize);
  }, []);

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

  // Exit Animation Variants:
  // Desktop: "all frames move to middle and disappear"
  // Mobile: "all rows dissappear 1 and 3 to left, others to right"

  // Frame 1: Top Left (Row 1 on Mobile)
  const frame1Exit = isMobile
    ? { x: '-115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] as const } }
    : { x: '55%', y: '55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] as const } };

  // Frame 2: Top Right (Row 2 on Mobile)
  const frame2Exit = isMobile
    ? { x: '115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] as const } }
    : { x: '-55%', y: '55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] as const } };

  // Frame 3: Bottom Left (Row 3 on Mobile)
  const frame3Exit = isMobile
    ? { x: '-115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] as const } }
    : { x: '55%', y: '-55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] as const } };

  // Frame 4: Bottom Right (Row 4 on Mobile)
  const frame4Exit = isMobile
    ? { x: '115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] as const } }
    : { x: '-55%', y: '-55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] as const } };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={
          isQuickSkipping && isExiting
            ? { opacity: 0, scale: 0.985 }
            : { opacity: 1, scale: 1 }
        }
        transition={
          isQuickSkipping && isExiting
            ? { duration: 0.16, ease: 'easeOut' }
            : { duration: 0.25 }
        }
        exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.5 } }}
        className="fixed inset-0 z-overlay flex flex-col bg-surface-primary text-content-primary overflow-hidden select-none touch-none overscroll-none"
      >
        {/* Ambient background glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-violet-600/15 blur-[150px] rounded-full" />
          <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-cyan-600/10 blur-[130px] rounded-full" />
          <div className="absolute top-10 right-10 w-[450px] h-[450px] bg-amber-500/10 blur-[140px] rounded-full" />
        </div>

        {/* Main Frames Grid / Rows Container */}
        {/* On desktop: 2x2 grid filling screen while strictly preserving 16:9 image aspect ratio */}
        {/* On mobile: 4 rows filling 100% of vertical height with 0 horizontal padding */}
        <div className="relative z-10 flex-1 w-full h-full p-0 md:p-3 lg:p-4 flex items-center justify-center">
          <div
            className="w-full h-full md:h-auto max-w-none md:max-w-[calc((100vh-2.5rem)*16/9)] md:max-h-[calc(100vh-2.5rem)] md:aspect-video grid grid-cols-1 md:grid-cols-2 md:grid-rows-2 gap-0 md:gap-3 lg:gap-4 items-center justify-center"
          >
            {/* 1. Top Left (Row 1): Anime style girl in vibrant rustic city exploring */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting && !isQuickSkipping
                  ? frame1Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-[25vh] md:h-full md:w-full md:aspect-video"
            >
              <CityGirlFrame />
            </motion.div>

            {/* 2. Top Right (Row 2): Western style art man cooking at home with gaming setup */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting && !isQuickSkipping
                  ? frame2Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, delay: 0.08, ease: 'easeOut' }}
              className="h-[25vh] md:h-full md:w-full md:aspect-video"
            >
              <CookingGamerFrame />
            </motion.div>

            {/* 3. Bottom Left (Row 3): Man enjoying outdoor night festival with ambient lights */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting && !isQuickSkipping
                  ? frame3Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, delay: 0.12, ease: 'easeOut' }}
              className="h-[25vh] md:h-full md:w-full md:aspect-video"
            >
              <RiverwalkManFrame />
            </motion.div>

            {/* 4. Bottom Right (Row 4): Women enjoying drinks at a stylish city bar */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting && !isQuickSkipping
                  ? frame4Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, delay: 0.16, ease: 'easeOut' }}
              className="h-[25vh] md:h-full md:w-full md:aspect-video"
            >
              <CyberpunkBarFrame />
            </motion.div>
          </div>
        </div>

        {/* Floating Loading Message Status - Semi-transparent */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={isExiting ? { opacity: 0, y: 15, scale: 0.95 } : { opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
        >
          <div className="flex items-center gap-2 rounded-full border border-line-strong bg-app-surface/90 px-4 py-1.5 text-body-small font-medium text-content-secondary backdrop-blur-md shadow-xl">
            <Dot size={DotSize.SM} tone={DotTone.ACCENT} ping />
            <span className="tracking-wide select-none">{loadingMessage}</span>
          </div>
        </motion.div>

        {/* Minimal floating skip button shown only once the background workspace is ready */}
        {isAppReady && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isExiting ? { opacity: 0, scale: 0.85 } : { opacity: 1, scale: 1 }}
            transition={{ duration: isQuickSkipping ? 0.12 : 0.25 }}
            className="absolute top-3 right-3 z-30 pointer-events-auto"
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
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
