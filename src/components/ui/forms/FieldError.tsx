import React from 'react';
import { AlertCircle } from 'lucide-react';

export interface FieldErrorProps {
  id?: string;
  error?: string;
  touched?: boolean;
  className?: string;
}

export const FieldError: React.FC<FieldErrorProps> = ({
  id,
  error,
  touched = true,
  className = '',
}) => {
  if (!touched || !error) {return <></>;}

  return (
    <div
      id={id}
      role="alert"
      aria-live="polite"
      className={`mt-1.5 flex items-center gap-1.5 text-xs text-rose-400 font-medium transition-all animate-in fade-in duration-150 ${className}`}
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
      <span>{error}</span>
    </div>
  );
};

export type FormFieldErrorProps = FieldErrorProps;
export const FormFieldError = FieldError;
