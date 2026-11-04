import React from 'react';

export type FormProps = React.FormHTMLAttributes<HTMLFormElement>;

/**
 * Canonical form container for `useAppForm`-backed forms.
 *
 * - Enforces `noValidate` so native HTML5 browser validation tooltips (`required`, `maxLength`)
 *   never intercept submission before `form.handleSubmit` runs Zod validation and smooth error scrolling.
 * - Provides consistent vertical rhythm (`space-y-4`) across all application forms.
 */
export function Form({
  className = '',
  children,
  ...restProps
}: FormProps): React.ReactElement {
  return (
    <form
      noValidate
      className={`space-y-4 ${className}`.trim()}
      {...restProps}
    >
      {children}
    </form>
  );
}
