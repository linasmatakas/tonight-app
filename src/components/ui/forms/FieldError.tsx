import React from 'react';
import { AlertCircle } from 'lucide-react';

export interface FieldErrorProps {
  id?: string;
  error?: string;
  className?: string;
}

export function FieldError({
  id,
  error,
  className = '',
}: FieldErrorProps): React.ReactElement | undefined {
  if (!error) {return undefined;}

  return (
    <div
      id={id}
      role="alert"
      aria-live="polite"
      className={`mt-1.5 flex items-center gap-1.5 text-xs text-rose-400 font-medium transition-all duration-micro ease-decelerate ${className}`}
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
      <span>{error}</span>
    </div>
  );
}

