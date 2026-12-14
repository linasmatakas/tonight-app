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
  let stateClasses: string;
  if (hasError) {
    stateClasses = focusWithinVisible
      ? 'border-danger-line bg-danger-surface focus-visible:border-danger-fill focus-visible:ring-2 focus-visible:ring-danger-line'
      : 'border-danger-line bg-danger-surface';
  } else if (isActive) {
    stateClasses = 'border-line-focus focus-ring-active bg-surface-secondary';
  } else {
    stateClasses = cn(
      'border-line-default',
      interactiveHover && 'hover:border-accent-line hover:bg-surface-secondary',
      focusWithinVisible && 'focus-ring-control',
    );
  }

  return cn(
    'w-full min-w-0 rounded-control border bg-surface-secondary text-body-small text-content-primary transition-colors',
    compact ? 'h-control-compact' : 'h-control',
    stateClasses,
    disabled && 'opacity-50 cursor-not-allowed',
    className,
  );
}
