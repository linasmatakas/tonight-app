import React, {
  createContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  useId,
  useContext,
} from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronDown } from 'lucide-react';
import { IconButton } from '../IconButton';
import { ModalMaxWidth, ButtonVariant, ButtonSize } from '#shared/types';
import { ANIMATION_DURATION, ANIMATION_SCALE, ANIMATION_EASING } from '#shared/utils/animations';

const ModalBackdropContext = createContext<boolean>(false);

/**
 * Marks a parent modal host container as rendering a shared persistent backdrop
 * across lazy `<Suspense>` transitions so nested `<Modal>` instances suppress
 * their own standalone backdrop.
 */
export function ModalBackdropProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <ModalBackdropContext.Provider value={true}>
      {children}
    </ModalBackdropContext.Provider>
  );
}

export interface ModalProps {
  /** Controls whether the modal dialog is mounted and visible. */
  isOpen: boolean;
  /** Callback invoked when the user dismisses the modal via close button, `Escape`, or backdrop click. */
  onClose: () => void;
  /** Optional callback fired after the exit animation finishes. */
  onExitComplete?: () => void;
  /** Primary dialog heading linked via `aria-labelledby`. */
  title?: React.ReactNode;
  /** Supporting subtitle linked via `aria-describedby`. */
  subtitle?: React.ReactNode;
  /** Optional leading icon badge rendered in the modal header. */
  icon?: React.ReactNode;
  /** Optional status badge rendered beside the dialog title. */
  badge?: React.ReactNode;
  /** Main dialog body content. */
  children: React.ReactNode;
  /** Optional sticky footer region for action buttons. */
  footer?: React.ReactNode;
  /** Maximum width preset of the dialog card. */
  maxWidth?: ModalMaxWidth;
  /** Renders the top-right dismiss `IconButton` in the header. */
  showCloseButton?: boolean;
  /** Additional Tailwind utility classes applied to the dialog card. */
  className?: string;
  /** Additional Tailwind utility classes applied to the header container. */
  headerClassName?: string;
  /** Additional Tailwind utility classes applied to the scrollable body container. */
  bodyClassName?: string;
  /** Additional Tailwind utility classes applied to the footer container. */
  footerClassName?: string;
  /** Removes default outer padding from the dialog card. */
  noPadding?: boolean;
  /** Enables internal vertical scrolling within the dialog body. */
  scrollable?: boolean;
  /** Displays top/bottom gradient fade masks when content overflows vertically. */
  showScrollFade?: boolean;
  /** Displays a floating "Scroll for more" pill when additional content is below the fold. */
  showScrollHint?: boolean;
  /** Dismisses the modal when clicking the backdrop overlay outside the dialog card. */
  closeOnOverlayClick?: boolean;
  /** Dismisses the modal when pressing the `Escape` key. */
  closeOnEsc?: boolean;
  /** Suppresses the standalone backdrop overlay when managed by a parent container. */
  hideBackdrop?: boolean;
  /** Optional DOM ID prefix for the dialog, title, and close button. */
  id?: string;
}

const sizeClasses: Record<ModalMaxWidth, string> = {
  [ModalMaxWidth.SM]: 'max-w-sm',
  [ModalMaxWidth.MD]: 'max-w-md',
  [ModalMaxWidth.LG]: 'max-w-lg',
  [ModalMaxWidth.XL]: 'max-w-xl',
  [ModalMaxWidth.TWO_XL]: 'max-w-2xl',
  [ModalMaxWidth.THREE_XL]: 'max-w-3xl',
  [ModalMaxWidth.FOUR_XL]: 'max-w-4xl',
  [ModalMaxWidth.FIVE_XL]: 'max-w-5xl',
};

/**
 * Focus-trapped WAI-ARIA dialog (`role="dialog"`, `aria-modal="true"`) with `Escape`
 * and backdrop dismissal, scroll-fade indicators, and configurable max-width presets.
 */
export function Modal({
  isOpen,
  onClose,
  onExitComplete,
  title,
  subtitle,
  icon,
  badge,
  children,
  footer,
  maxWidth = ModalMaxWidth.LG,
  showCloseButton = true,
  className = '',
  headerClassName = '',
  bodyClassName = '',
  footerClassName = '',
  noPadding = false,
  scrollable = true,
  showScrollFade = true,
  showScrollHint = true,
  closeOnOverlayClick = false,
  closeOnEsc = true,
  hideBackdrop = false,
  id,
}: ModalProps): React.ReactElement {
  const hasSharedBackdrop = useContext(ModalBackdropContext);
  const shouldRenderBackdrop = !hasSharedBackdrop && !hideBackdrop;
  const reactId = useId();
  const dialogId = id || `modal-${reactId.replace(/:/g, '')}`;
  const titleId = `${dialogId}-title`;
  const subtitleId = `${dialogId}-subtitle`;

  const modalRef = useRef<HTMLDivElement>(undefined);
  const scrollContainerRef = useRef<HTMLDivElement>(undefined);

  const onCloseRef = useRef(onClose);
  const closeOnEscRef = useRef(closeOnEsc);

  useEffect(() => {
    onCloseRef.current = onClose;
    closeOnEscRef.current = closeOnEsc;
  }, [onClose, closeOnEsc]);

  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const listenScrollCheck = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {return;}
    const hasScrollableContent = el.scrollHeight > el.clientHeight + 4;
    setCanScrollUp(hasScrollableContent && el.scrollTop > 8);
    setCanScrollDown(hasScrollableContent && el.scrollTop + el.clientHeight < el.scrollHeight - 8);
  }, []);

  // Check scroll on open & content resize
  useEffect(() => {
    if (!isOpen || !scrollable) {return;}
    const timer = setTimeout(listenScrollCheck, 50);

    const el = scrollContainerRef.current;
    if (!el) {return;}

    const resizeObserver = new ResizeObserver(() => {
      listenScrollCheck();
    });
    resizeObserver.observe(el);

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
    };
  }, [isOpen, scrollable, listenScrollCheck]);

  // Focus preservation & trapping + ESC handling (runs ONLY on modal open/close transitions)
  useEffect(() => {
    if (!isOpen) {return;}

    // Capture the element that was focused BEFORE the modal opened
    const activeEl = document.activeElement;
    const previouslyFocused = activeEl instanceof HTMLElement ? activeEl : undefined;

    // Focus whole modal container on open for screen readers and accessible context
    const focusTimer = requestAnimationFrame(() => {
      if (modalRef.current) {
        modalRef.current.focus({ preventScroll: true });
      }
    });

    const listenKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscRef.current && e.key === 'Escape') {
        onCloseRef.current();
        return;
      }

      // Trap focus
      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])'
        );
        if (focusableElements.length === 0) {
          e.preventDefault();
          return;
        }

        const firstEl = focusableElements[0];
        const lastEl = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          // If shift+tabbing from first element or from the modal container itself, cycle to last element
          if (document.activeElement === firstEl || document.activeElement === modalRef.current) {
            e.preventDefault();
            lastEl.focus();
          }
        } else {
          // If tabbing from last element, cycle to first element
          if (document.activeElement === lastEl) {
            e.preventDefault();
            firstEl.focus();
          }
        }
      }
    };

    // Fallback body scroll lock if modal is used without ModalProvider
    const isManagedByProvider = document.documentElement.classList.contains('modal-open');
    if (!isManagedByProvider) {
      document.body.style.overflow = 'hidden';
    }
    window.addEventListener('keydown', listenKeyDown);

    const currentModalElement = modalRef.current;

    return () => {
      cancelAnimationFrame(focusTimer);
      if (!isManagedByProvider) {
        document.body.style.overflow = '';
      }
      window.removeEventListener('keydown', listenKeyDown);
      // Restore focus ONLY when modal closes, never during re-renders or typing
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        if (!currentModalElement?.contains(previouslyFocused)) {
          previouslyFocused.focus();
        }
      }
    };
  }, [isOpen]);

  const actionBackdropClick = () => {
    if (closeOnOverlayClick) {
      onClose();
    }
  };

  return (
    <AnimatePresence onExitComplete={onExitComplete}>
      {isOpen && (
        <div
          id={id ? `${id}-overlay` : undefined}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto overscroll-contain touch-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pointer-events-none"
        >
          {/* Backdrop (rendered only when not provided by shared ModalContainer) */}
          {shouldRenderBackdrop && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: ANIMATION_DURATION.OVERLAY }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md pointer-events-auto"
              onClick={actionBackdropClick}
              aria-hidden="true"
            />
          )}

          {/* Modal Dialog Card */}
          <motion.div
            id={id}
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={!title ? 'Modal dialog' : undefined}
            aria-describedby={subtitle ? subtitleId : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, scale: ANIMATION_SCALE.SURFACE, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: ANIMATION_SCALE.SURFACE, y: 16 }}
            transition={{ duration: ANIMATION_DURATION.OVERLAY, ease: ANIMATION_EASING.DECELERATE }}
            className={`pointer-events-auto relative z-10 w-full ${sizeClasses[maxWidth]} max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col rounded-2xl border border-zinc-800/80 bg-zinc-950/95 backdrop-blur-xl shadow-2xl text-zinc-100 overflow-hidden outline-none focus:outline-none ${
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
                        <h2 id={titleId} className="text-base sm:text-lg font-bold text-white tracking-tight">
                          {title}
                        </h2>
                      )}
                      {badge}
                    </div>
                    {subtitle && <div id={subtitleId} className="text-xs text-zinc-400 mt-0.5">{subtitle}</div>}
                  </div>
                </div>

                {showCloseButton && (
                  <IconButton
                    id={id ? `${id}-close-btn` : undefined}
                    onClick={onClose}
                    variant={ButtonVariant.GHOST}
                    size={ButtonSize.SM}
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
                  className={`pointer-events-none absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-zinc-950 via-zinc-950/80 to-transparent z-10 transition-opacity duration-panel ease-decelerate ${
                    canScrollUp ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}

              {/* Main Content */}
              <div
                ref={scrollContainerRef}
                onScroll={scrollable ? listenScrollCheck : undefined}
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
                  className={`pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent z-10 transition-opacity duration-panel ease-decelerate flex items-end justify-center pb-0.5 ${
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
}
