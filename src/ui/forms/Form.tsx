import React from 'react';
import { cn } from '#shared/utils/classNames';

export interface FormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  /** Optional DOM ID for external submit buttons (`<button form="...">`). */
  id?: string;
  /** Submit handler produced by `form.handleSubmit(onValid, onInvalid)`. */
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  /** Additional Tailwind utility classes applied to the `<form>` element. */
  className?: string;
  /** Form fields, error banners, and action buttons. */
  children?: React.ReactNode;
}

/**
 * Canonical form container for `useAppForm`-backed forms.
 *
 * - Enforces `noValidate` so native HTML5 browser validation tooltips (`required`, `maxLength`)
 *   never intercept submission before `form.handleSubmit` runs Zod validation and smooth error scrolling.
 * - Provides consistent vertical rhythm (`flex flex-col gap-form`) driven by `--spacing-form`.
 */
export function Form({
  className,
  children,
  ...restProps
}: FormProps): React.ReactElement {
  return (
    <form
      {...restProps}
      noValidate
      className={cn('flex flex-col gap-form', className)}
    >
      {children}
    </form>
  );
}
