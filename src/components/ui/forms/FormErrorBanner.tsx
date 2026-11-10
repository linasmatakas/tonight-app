import React from 'react';
import { ShieldAlert } from 'lucide-react';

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
  className = '',
}: FormErrorBannerProps): React.ReactElement | undefined {
  if (!message) {
    return undefined;
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`rounded-xl border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-300 flex items-center gap-2 ${className}`.trim()}
    >
      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
      <span>{message}</span>
    </div>
  );
}
