import React from 'react';
import { IconSize, IconTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';

/** Component type accepted by `Icon` (compatible with `lucide-react` and custom SVGs). */
export type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'ref'> {
  /** Icon component to render directly without an extra DOM wrapper. */
  icon: IconComponent;
  /**
   * Square visual dimension scale (`2xs` 10px, `xs` 12px, `sm` 14px, `md` 16px, `lg` 20px, `xl` 24px).
   * @default IconSize.MD
   */
  size?: IconSize;
  /**
   * Semantic color token applied to the icon stroke/fill.
   * @default IconTone.INHERIT
   */
  tone?: IconTone;
  /** Applies continuous spin animation (e.g. for loading indicators). */
  spin?: boolean;
  /** Accessible label when the icon is standalone and meaningful; decorative icons default to `aria-hidden="true"`. */
  label?: string;
  /** Additional Tailwind utility classes. */
  className?: string;
}

const iconSizeClasses: Record<IconSize, string> = {
  [IconSize.TWO_XS]: 'h-2.5 w-2.5',
  [IconSize.XS]: 'h-3 w-3',
  [IconSize.SM]: 'h-3.5 w-3.5',
  [IconSize.MD]: 'h-4 w-4',
  [IconSize.LG]: 'h-5 w-5',
  [IconSize.XL]: 'h-6 w-6',
};

const iconToneClasses: Record<IconTone, string> = {
  [IconTone.INHERIT]: '',
  [IconTone.PRIMARY]: 'text-content-primary',
  [IconTone.SECONDARY]: 'text-content-secondary',
  [IconTone.MUTED]: 'text-content-muted',
  [IconTone.ACCENT]: 'text-accent-content',
  [IconTone.ACCENT_SECONDARY]: 'text-accent-secondary-content',
  [IconTone.SUCCESS]: 'text-success-content',
  [IconTone.WARNING]: 'text-warning-content',
  [IconTone.DANGER]: 'text-danger-content',
};

/**
 * Standardized vector icon primitive with unified dimension steps, semantic color tones,
 * non-shrinking flex protection, and decorative/accessible ARIA defaults.
 */
export function Icon({
  icon: IconSvg,
  size = IconSize.MD,
  tone = IconTone.INHERIT,
  spin = false,
  label,
  className,
  ...rest
}: IconProps): React.ReactElement {
  return (
    <IconSvg
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
      className={cn(
        'shrink-0',
        iconSizeClasses[size],
        iconToneClasses[tone],
        spin && 'animate-spin',
        className
      )}
    />
  );
}
