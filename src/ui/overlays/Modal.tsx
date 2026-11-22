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
import { Badge } from '../Badge';
import { Icon } from '../Icon';
import { Row } from '../layout/Row';
import {
  IconSize,
  IconTone,
  ModalMaxWidth,
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  BadgeSize,
  LayoutAlign,
} from '#shared/types';
import { ANIMATION_DURATION, ANIMATION_SCALE, ANIMATION_EASING } from '#shared/utils/animations';
import { cn } from '#shared/utils/classNames';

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
          className="fixed inset-0 z-modal flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto overscroll-contain touch-auto scrollbar-hidden pointer-events-none"
        >
          {/* Backdrop (rendered only when not provided by shared ModalContainer) */}
          {shouldRenderBackdrop && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: ANIMATION_DURATION.OVERLAY }}
              className="fixed inset-0 bg-modal-overlay backdrop-blur-md pointer-events-auto"
              onClick={actionBackdropClick}
              aria-hidden="true"
            />
          )}

          {/* Modal Dialog Card */}
          <motion.div
            id={id}
            ref={(el) => {
              modalRef.current = el ?? undefined;
            }}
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
            className={cn(
              'pointer-events-auto relative z-10 w-full max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col rounded-surface border border-line-subtle bg-surface-primary shadow-2xl text-content-primary overflow-hidden outline-none',
              sizeClasses[maxWidth],
              !noPadding && 'p-modal',
              className
            )}
          >
            {/* Header */}
            {(title || subtitle || icon || showCloseButton) && (
              <div
                className={cn(
                  'pb-3 border-b border-line-subtle shrink-0',
                  noPadding && 'p-modal',
                  headerClassName
                )}
              >
                <Row align={LayoutAlign.START} between md>
                  <Row align={LayoutAlign.START} md className="min-w-0">
                    {icon && (
                      <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-control bg-accent-surface border border-accent-line text-accent-content shrink-0 shadow-sm">
                        {icon}
                      </div>
                    )}
                    <div className="min-w-0">
                      <Row sm wrap>
                        {title && (
                          <h2 id={titleId} className="text-subheading sm:text-heading font-bold text-content-primary tracking-tight">
                            {title}
                          </h2>
                        )}
                        {badge}
                      </Row>
                      {subtitle && <div id={subtitleId} className="text-body-muted mt-0.5">{subtitle}</div>}
                    </div>
                  </Row>

                  {showCloseButton && (
                    <IconButton
                      id={id ? `${id}-close-btn` : undefined}
                      onClick={onClose}
                      variant={ButtonVariant.GHOST}
                      size={ButtonSize.SM}
                      icon={<Icon icon={X} size={IconSize.LG} />}
                      aria-label="Close dialog"
                      title="Close dialog (Esc)"
                      className="rounded-control"
                    />
                  )}
                </Row>
              </div>
            )}

            {/* Scrollable Container with Automatic Fades */}
            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Top scroll fade */}
              {showScrollFade && scrollable && (
                <div
                  className={cn(
                    'pointer-events-none absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-surface-primary via-surface-primary/90 to-transparent z-10 transition-opacity duration-panel ease-decelerate',
                    canScrollUp ? 'opacity-100' : 'opacity-0'
                  )}
                />
              )}

              {/* Main Content */}
              <div
                ref={(el) => {
                  scrollContainerRef.current = el ?? undefined;
                }}
                onScroll={scrollable ? listenScrollCheck : undefined}
                className={cn(
                  'flex-1 min-h-0',
                  scrollable ? 'overflow-y-auto scrollbar-hidden' : 'overflow-hidden',
                  !noPadding && 'pt-4',
                  bodyClassName
                )}
              >
                {children}
              </div>

              {/* Bottom scroll fade & optional hint */}
              {showScrollFade && scrollable && (
                <div
                  className={cn(
                    'pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-surface-primary via-surface-primary/90 to-transparent z-10 transition-opacity duration-panel ease-decelerate flex items-end justify-center pb-0.5',
                    canScrollDown ? 'opacity-100' : 'opacity-0'
                  )}
                >
                  {showScrollHint && (
                    <Badge
                      variant={BadgeVariant.DEFAULT}
                      size={BadgeSize.SM}
                      rightIcon={<Icon icon={ChevronDown} size={IconSize.XS} tone={IconTone.MUTED} className="animate-bounce" />}
                      className="shadow-md"
                    >
                      Scroll for more
                    </Badge>
                  )}
                </div>
              )}
            </div>

            {/* Optional Footer */}
            {footer && (
              <div
                className={cn(
                  'pt-3 border-t border-line-subtle shrink-0',
                  noPadding ? 'p-modal' : 'mt-4',
                  footerClassName
                )}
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
