import { cn } from '#shared/utils/classNames';

export interface ControlSurfaceOptions {
  hasError?: boolean;
  isActive?: boolean;
  disabled?: boolean;
  compact?: boolean;
  interactiveHover?: boolean;
  focusWithinVisible?: boolean;
  className?: string;
}

/**
 * Shared surface, height, border, and focus/error ring classes for dark-mode form controls
 * (`InputField`, `Select`, `Autocomplete`).
 */
export function getControlSurfaceClasses({
  hasError = false,
  isActive = false,
  disabled = false,
  compact = false,
  interactiveHover = false,
  focusWithinVisible = false,
  className,
}: ControlSurfaceOptions): string {
  return cn(
    'w-full min-w-0 rounded-control border bg-surface-secondary text-body-small text-content-primary transition-colors',
    compact ? 'h-control-compact' : 'h-control',
    hasError
      ? focusWithinVisible
        ? 'border-danger-line bg-danger-surface focus-visible:border-danger-fill focus-visible:ring-2 focus-visible:ring-danger-line'
        : 'border-danger-line bg-danger-surface'
      : isActive
      ? 'border-line-focus ring-2 ring-accent-line bg-surface-secondary'
      : cn(
          'border-line-default',
          interactiveHover && 'hover:border-line-strong hover:bg-surface-secondary',
          focusWithinVisible && 'focus-visible:border-line-focus focus-ring'
        ),
    disabled && 'opacity-50 cursor-not-allowed',
    className
  );
}
