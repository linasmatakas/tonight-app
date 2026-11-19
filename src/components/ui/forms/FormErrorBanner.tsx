import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { IconSize, IconTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { Icon } from '../Icon';

export interface FormErrorBannerProps {
  /** Top-level error message string. When empty or undefined, nothing is rendered. */
  message?: string;
  /** Additional Tailwind utility classes. */
  className?: string;
}

/**
 * Top-level form alert banner (`role="alert"`, `aria-live="polite"`)
 * for surfacing server-side, authentication, or rate-limit errors.
 */
export function FormErrorBanner({
  message,
  className,
}: FormErrorBannerProps): React.ReactElement | undefined {
  if (!message) {
    return undefined;
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        'rounded-control border border-danger-line bg-danger-surface p-2.5 text-body-small text-danger-content flex items-center gap-2',
        className
      )}
    >
      <Icon icon={ShieldAlert} size={IconSize.MD} tone={IconTone.DANGER} />
      <span>{message}</span>
    </div>
  );
}

