import React from 'react';
import { cn } from '#shared/utils/classNames';

export interface CharacterCountProps {
  /** Current character count */
  current: number;
  /** Maximum character limit */
  max?: number;
  /** Minimum count before the indicator becomes visible (defaults to 80% of max) */
  threshold?: number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Reusable character counter indicator with automated progressive warning colors:
 * - Neutral (zinc) when first visible at threshold
 * - Amber warning midway through visible range (threshold + ~42% of remaining span)
 * - Rose alert near or exceeding limit (threshold + ~83% of remaining span)
 */
export function CharacterCount({
  current,
  max,
  threshold,
  className,
}: CharacterCountProps): React.ReactElement | undefined {
  if (max === undefined || max < 10) {
    return undefined;
  }

  const resolvedThreshold = threshold ?? Math.ceil(max * 0.8);

  if (current < resolvedThreshold) {
    return undefined;
  }

  const range = Math.max(0, max - resolvedThreshold);
  const warnThreshold = Math.round(resolvedThreshold + range * (5 / 12));
  const dangerThreshold = Math.round(resolvedThreshold + range * (5 / 6));

  let colorClass = 'text-content-muted';
  if (current >= dangerThreshold) {
    colorClass = 'text-danger-content font-semibold';
  } else if (current >= warnThreshold) {
    colorClass = 'text-warning-content';
  }

  return (
    <span
      className={cn('text-micro font-mono transition-colors', colorClass, className)}
      aria-live="polite"
      aria-label={`${current} of ${max} characters`}
    >
      {current}/{max}
    </span>
  );
}
