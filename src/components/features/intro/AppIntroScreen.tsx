import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Moon, Sparkles, ArrowRight } from 'lucide-react';
import { CityGirlFrame } from './CityGirlFrame';
import { CookingGamerFrame } from './CookingGamerFrame';
import { CyberpunkBarFrame } from './CyberpunkBarFrame';
import { RiverwalkManFrame } from './RiverwalkManFrame';

interface AppIntroScreenProps {
  onComplete: () => void;
  isAppReady?: boolean;
}

export const AppIntroScreen: React.FC<AppIntroScreenProps> = ({
  onComplete,
  isAppReady = true,
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768;
    }
    return false;
  });

  const [progress, setProgress] = useState(15);
  const [isExiting, setIsExiting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Gathering tonight’s vibe...');

  // Track viewport size for mobile vs desktop exit animation
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Smooth loading progression
  useEffect(() => {
    const timer1 = setTimeout(() => {
      setProgress(45);
      setStatusMessage('Loading anonymous plans & city maps...');
    }, 600);

    const timer2 = setTimeout(() => {
      setProgress(85);
      setStatusMessage('Connecting nocturnal explorers...');
    }, 1300);

    const timer3 = setTimeout(() => {
      setProgress(100);
      setStatusMessage('Tonight is live!');
    }, 2000);

    // Auto-trigger exit once loaded (minimum 2.4s so art is experienced)
    const exitTimer = setTimeout(() => {
      if (isAppReady) {
        setIsExiting(true);
      }
    }, 2400);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(exitTimer);
    };
  }, [isAppReady]);

  const onCompleteRef = React.useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // When exiting starts, fire onComplete after the frames finish departing
  useEffect(() => {
    if (isExiting) {
      const finishTimer = setTimeout(() => {
        onCompleteRef.current();
      }, 950);
      return () => clearTimeout(finishTimer);
    }
  }, [isExiting]);

  const handleSkip = () => {
    setIsExiting(true);
  };

  // Exit Animation Variants:
  // Desktop: "all frames move to middle and disappear"
  // Mobile: "all rows dissappear 1 and 3 to left, others to right"

  // Frame 1: Top Left (Row 1 on Mobile)
  const frame1Exit = isMobile
    ? { x: '-115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] } }
    : { x: '55%', y: '55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] } };

  // Frame 2: Top Right (Row 2 on Mobile)
  const frame2Exit = isMobile
    ? { x: '115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] } }
    : { x: '-55%', y: '55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] } };

  // Frame 3: Bottom Left (Row 3 on Mobile)
  const frame3Exit = isMobile
    ? { x: '-115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] } }
    : { x: '55%', y: '-55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] } };

  // Frame 4: Bottom Right (Row 4 on Mobile)
  const frame4Exit = isMobile
    ? { x: '115vw', opacity: 0, transition: { duration: 0.75, ease: [0.32, 0, 0.67, 0] } }
    : { x: '-55%', y: '-55%', scale: 0.1, opacity: 0, transition: { duration: 0.85, ease: [0.4, 0, 0.2, 1] } };

  return (
    <AnimatePresence>
      <motion.div
        id="app-intro-loading-screen"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.5 } }}
        className="fixed inset-0 z-[100] flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden overflow-y-auto"
      >
        {/* Ambient background glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-violet-600/15 blur-[150px] rounded-full" />
          <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-cyan-600/10 blur-[130px] rounded-full" />
          <div className="absolute top-10 right-10 w-[450px] h-[450px] bg-amber-500/10 blur-[140px] rounded-full" />
        </div>

        {/* Top Header Bar with Logo and Skip Action */}
        <motion.header
          animate={isExiting ? { y: -50, opacity: 0 } : { y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="relative z-20 flex items-center justify-between px-4 sm:px-8 py-3.5 border-b border-zinc-900/80 bg-zinc-950/70 backdrop-blur-md"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-amber-500 shadow-md shadow-violet-600/30">
              <Moon className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white flex items-center gap-1.5">
                tonight
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              </span>
            </div>
          </div>

          {/* Skip / Enter Action */}
          <button
            type="button"
            onClick={handleSkip}
            className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 text-xs font-semibold text-zinc-300 shadow-sm transition hover:border-violet-500/40 hover:bg-zinc-800 hover:text-white active:scale-95"
          >
            <span>Enter App</span>
            <ArrowRight className="w-3.5 h-3.5 text-violet-400" />
          </button>
        </motion.header>

        {/* Center / Top Loading Bar Indicator */}
        <motion.div
          animate={isExiting ? { scale: 0.8, opacity: 0 } : { scale: 1, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="relative z-20 mx-auto w-full max-w-md px-4 pt-3 pb-2 text-center"
        >
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400 mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500"></span>
              </span>
              {statusMessage}
            </span>
            <span className="font-mono text-zinc-500 text-[11px]">{progress}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900 border border-zinc-800/80">
            <motion.div
              className="h-full bg-gradient-to-r from-violet-600 via-indigo-500 to-amber-400 rounded-full"
              initial={{ width: '10%' }}
              animate={{ width: `${progress}%` }}
              transition={{ ease: 'easeOut', duration: 0.4 }}
            />
          </div>
        </motion.div>

        {/* Main Frames Grid / Rows Container */}
        {/* On desktop: 2x2 grid (top-left, top-right, bottom-left, bottom-right) */}
        {/* On mobile: 4 rows */}
        <div className="relative z-10 flex-1 mx-auto w-full max-w-6xl p-3 sm:p-5 flex items-center justify-center">
          <div
            className="w-full grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 md:gap-5 h-full max-h-[720px]"
          >
            {/* 1. Top Left (Row 1): Anime style girl in vibrant rustic city exploring */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting
                  ? frame1Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-44 sm:h-56 md:h-[300px] lg:h-[330px] w-full"
            >
              <CityGirlFrame />
            </motion.div>

            {/* 2. Top Right (Row 2): Western style art man cooking at home with gaming setup */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting
                  ? frame2Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
              className="h-44 sm:h-56 md:h-[300px] lg:h-[330px] w-full"
            >
              <CookingGamerFrame />
            </motion.div>

            {/* 3. Bottom Left (Row 3): Western style woman drinking cocktails at cyberpunk bar */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting
                  ? frame3Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
              className="h-44 sm:h-56 md:h-[300px] lg:h-[330px] w-full"
            >
              <CyberpunkBarFrame />
            </motion.div>

            {/* 4. Bottom Right (Row 4): Anime style man enjoying outdoors by river walk with background people */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={
                isExiting
                  ? frame4Exit
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
              className="h-44 sm:h-56 md:h-[300px] lg:h-[330px] w-full"
            >
              <RiverwalkManFrame />
            </motion.div>
          </div>
        </div>

        {/* Bottom subtle message */}
        <motion.div
          animate={isExiting ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-20 py-2.5 text-center text-[11px] text-zinc-500 font-mono"
        >
          <span>What are you doing tonight? • Exploring • Staying In • Nightlife • Outdoors</span>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
