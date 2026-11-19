import React from 'react';
import { DividerTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface DividerProps extends React.HTMLAttributes<HTMLElement> {
  /** Contrast strength mapped to semantic theme line tokens. */
  tone?: DividerTone;
  /** Renders a vertical divider line suitable inside a `Row` or inline flex container. */
  vertical?: boolean;
  /** Hides the divider from assistive technologies when used purely visually (e.g., card footers). */
  decorative?: boolean;
  /** Optional centered text or badge content within a horizontal divider. */
  label?: React.ReactNode;
  /** Additional Tailwind utility classes. */
  className?: string;
}

const horizontalToneClasses: Record<DividerTone, string> = {
  [DividerTone.SUBTLE]: 'border-line-subtle',
  [DividerTone.DEFAULT]: 'border-line-default',
  [DividerTone.STRONG]: 'border-line-strong',
};

const verticalToneClasses: Record<DividerTone, string> = {
  [DividerTone.SUBTLE]: 'bg-line-subtle',
  [DividerTone.DEFAULT]: 'bg-line-default',
  [DividerTone.STRONG]: 'bg-line-strong',
};

/**
 * Semantic or decorative horizontal/vertical divider line backed by theme line tokens,
 * with optional centered label content.
 */
export function Divider({
  tone = DividerTone.SUBTLE,
  vertical = false,
  decorative = false,
  label,
  className,
  ...rest
}: DividerProps): React.ReactElement {
  if (vertical) {
    return (
      <div
        {...rest}
        role={decorative ? undefined : 'separator'}
        aria-orientation={decorative ? undefined : 'vertical'}
        aria-hidden={decorative || undefined}
        className={cn('w-px self-stretch shrink-0', verticalToneClasses[tone], className)}
      />
    );
  }

  if (label !== undefined) {
    return (
      <div
        {...rest}
        role={decorative ? undefined : 'separator'}
        aria-hidden={decorative || undefined}
        className={cn('flex items-center gap-3 w-full', className)}
      >
        <span aria-hidden="true" className={cn('flex-1 border-t', horizontalToneClasses[tone])} />
        <span className="text-caption shrink-0">{label}</span>
        <span aria-hidden="true" className={cn('flex-1 border-t', horizontalToneClasses[tone])} />
      </div>
    );
  }

  return (
    <hr
      {...rest}
      aria-hidden={decorative || undefined}
      className={cn('w-full border-0 border-t', horizontalToneClasses[tone], className)}
    />
  );
}
