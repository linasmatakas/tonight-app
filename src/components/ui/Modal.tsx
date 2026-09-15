import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronDown } from 'lucide-react';
import { IconButton } from './IconButton';
import { ModalMaxWidth, ModalMaxWidthEnum } from '../../types';

export { ModalMaxWidthEnum };
export type { ModalMaxWidth };

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: ModalMaxWidth;
  showCloseButton?: boolean;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  noPadding?: boolean;
  scrollable?: boolean;
  showScrollFade?: boolean;
  showScrollHint?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEsc?: boolean;
  id?: string;
}

const sizeClasses: Record<ModalMaxWidthEnum, string> = {
  [ModalMaxWidthEnum.SM]: 'max-w-sm',
  [ModalMaxWidthEnum.MD]: 'max-w-md',
  [ModalMaxWidthEnum.LG]: 'max-w-lg',
  [ModalMaxWidthEnum.XL]: 'max-w-xl',
  [ModalMaxWidthEnum.TWO_XL]: 'max-w-2xl',
  [ModalMaxWidthEnum.THREE_XL]: 'max-w-3xl',
  [ModalMaxWidthEnum.FOUR_XL]: 'max-w-4xl',
  [ModalMaxWidthEnum.FIVE_XL]: 'max-w-5xl',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  badge,
  children,
  footer,
  maxWidth = ModalMaxWidthEnum.LG,
  showCloseButton = true,
  className = '',
  headerClassName = '',
  bodyClassName = '',
  footerClassName = '',
  noPadding = false,
  scrollable = true,
  showScrollFade = true,
  showScrollHint = false,
  closeOnOverlayClick = false,
  closeOnEsc = true,
  id,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const onCloseRef = useRef(onClose);
  const closeOnEscRef = useRef(closeOnEsc);

  useEffect(() => {
    onCloseRef.current = onClose;
    closeOnEscRef.current = closeOnEsc;
  }, [onClose, closeOnEsc]);

  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const handleScrollCheck = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {return;}
    const hasScrollableContent = el.scrollHeight > el.clientHeight + 4;
    setCanScrollUp(hasScrollableContent && el.scrollTop > 8);
    setCanScrollDown(hasScrollableContent && el.scrollTop + el.clientHeight < el.scrollHeight - 8);
  }, []);

  // Check scroll on open & content resize
  useEffect(() => {
    if (!isOpen || !scrollable) {return;}
    const timer = setTimeout(handleScrollCheck, 50);

    const el = scrollContainerRef.current;
    if (!el) {return;}

    const resizeObserver = new ResizeObserver(() => {
      handleScrollCheck();
    });
    resizeObserver.observe(el);

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
    };
  }, [isOpen, scrollable, handleScrollCheck]);

  // Focus preservation & trapping + ESC handling (runs ONLY on modal open/close transitions)
  useEffect(() => {
    if (!isOpen) {return;}

    // Capture the element that was focused BEFORE the modal opened
    const previouslyFocused = (document.activeElement as HTMLElement | null) || undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscRef.current && e.key === 'Escape') {
        onCloseRef.current();
        return;
      }

      // Trap focus
      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) {return;}

        const firstEl = focusableElements[0];
        const lastEl = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstEl) {
            e.preventDefault();
            lastEl.focus();
          }
        } else {
          if (document.activeElement === lastEl) {
            e.preventDefault();
            firstEl.focus();
          }
        }
      }
    };

    // Body scroll lock
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    const currentModalElement = modalRef.current;

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      // Restore focus ONLY when modal closes, never during re-renders or typing
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        if (!currentModalElement?.contains(previouslyFocused)) {
          previouslyFocused.focus();
        }
      }
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          id={id ? `${id}-overlay` : undefined}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          role="dialog"
          aria-modal="true"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
            onClick={closeOnOverlayClick ? onClose : undefined}
            aria-hidden="true"
          />

          {/* Modal Dialog Card */}
          <motion.div
            id={id}
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', damping: 26, stiffness: 360 }}
            className={`relative z-10 w-full ${sizeClasses[maxWidth]} max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col rounded-2xl sm:rounded-3xl border border-zinc-800/90 bg-zinc-950 shadow-2xl shadow-violet-950/30 text-zinc-100 overflow-hidden ${
              noPadding ? '' : 'p-4 sm:p-6'
            } ${className}`}
          >
            {/* Header */}
            {(title || subtitle || icon || showCloseButton) && (
              <div
                className={`flex items-start justify-between gap-3 pb-3 border-b border-zinc-800/80 shrink-0 ${
                  noPadding ? 'p-4 sm:p-5' : ''
                } ${headerClassName}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {icon && (
                    <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-300 shrink-0 shadow-sm">
                      {icon}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {title && (
                        <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                          {title}
                        </h2>
                      )}
                      {badge}
                    </div>
                    {subtitle && <div className="text-xs text-zinc-400 mt-0.5">{subtitle}</div>}
                  </div>
                </div>

                {showCloseButton && (
                  <IconButton
                    id={id ? `${id}-close-btn` : undefined}
                    onClick={onClose}
                    variant="ghost"
                    size="sm"
                    icon={<X className="h-5 w-5" />}
                    aria-label="Close dialog"
                    title="Close dialog (Esc)"
                    className="!rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800"
                  />
                )}
              </div>
            )}

            {/* Scrollable Container with Automatic Fades */}
            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Top scroll fade */}
              {showScrollFade && scrollable && (
                <div
                  className={`pointer-events-none absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-zinc-950 via-zinc-950/80 to-transparent z-10 transition-opacity duration-200 ${
                    canScrollUp ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}

              {/* Main Content */}
              <div
                ref={scrollContainerRef}
                onScroll={scrollable ? handleScrollCheck : undefined}
                className={`flex-1 min-h-0 ${
                  scrollable
                    ? 'overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
                    : 'overflow-hidden'
                } ${noPadding ? '' : 'pt-4'} ${bodyClassName}`}
              >
                {children}
              </div>

              {/* Bottom scroll fade & optional hint */}
              {showScrollFade && scrollable && (
                <div
                  className={`pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent z-10 transition-opacity duration-200 flex items-end justify-center pb-0.5 ${
                    canScrollDown ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {showScrollHint && (
                    <span className="text-[10px] text-zinc-400/90 font-medium flex items-center gap-1 bg-zinc-900/90 px-2 py-0.5 rounded-full border border-zinc-800/80 shadow-md backdrop-blur-xs">
                      <span>Scroll for more</span>
                      <ChevronDown className="h-3 w-3 text-zinc-400 animate-bounce" />
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Optional Footer */}
            {footer && (
              <div
                className={`pt-3 border-t border-zinc-800/80 shrink-0 ${
                  noPadding ? 'p-4 sm:p-5' : 'mt-4'
                } ${footerClassName}`}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
