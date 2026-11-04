import React from 'react';
import { ShieldAlert } from 'lucide-react';

export interface FormErrorBannerProps {
  message?: string;
  className?: string;
}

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
