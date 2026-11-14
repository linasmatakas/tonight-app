import React from 'react';
import { ToggleLeft, ToggleRight } from 'lucide-react';
import { LabelAsTag, FormFieldLayout, type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps } from '#shared/hooks/ui';
import { FormFieldWrapper } from './FormFieldWrapper';

export interface ToggleProps extends FormFieldControlProps<boolean> {
  ref?: React.Ref<HTMLButtonElement>;
  /**
   * Status badge text displayed inside the switch button when checked (`true`).
   * @default 'ON'
   */
  activeText?: string;
  /**
   * Status badge text displayed inside the switch button when unchecked (`false`).
   * @default 'OFF'
   */
  inactiveText?: string;
}

/**
 * Binary switch control (`role="switch"`, `aria-checked`) with horizontal
 * label alignment, customizable ON/OFF badges, and `useAppForm` binding.
 */
export function Toggle(props: ToggleProps): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps({
    ...props,
    labelAs: props.labelAs || LabelAsTag.SPAN,
    labelOptional: props.labelOptional ?? false,
  });
  const {
    ref,
    name,
    value = false,
    disabled,
    onChange,
    activeText = 'ON',
    inactiveText = 'OFF',
    className = '',
  } = restProps;

  const isChecked = Boolean(value);

  const actionToggle = () => {
    if (!disabled) {
      onChange?.(!isChecked);
    }
  };

  return (
    <FormFieldWrapper
      {...wrapperProps}
      layout={FormFieldLayout.HORIZONTAL}
      wrapperClassName={`rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3.5 ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${wrapperProps.wrapperClassName || ''}`}
    >
      <button
        {...controlProps}
        ref={ref}
        name={name}
        type="button"
        role="switch"
        aria-checked={isChecked}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={actionToggle}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition shrink-0 ${
          isChecked
            ? 'border-indigo-500/50 bg-indigo-600/20 text-indigo-300'
            : 'border-zinc-700 bg-zinc-800 text-zinc-400'
        } ${disabled ? 'cursor-not-allowed' : ''} ${className}`}
      >
        {isChecked ? (
          <>
            <span>{activeText}</span>
            <ToggleRight className="h-4 w-4 text-indigo-400" />
          </>
        ) : (
          <>
            <span>{inactiveText}</span>
            <ToggleLeft className="h-4 w-4 text-zinc-500" />
          </>
        )}
      </button>
    </FormFieldWrapper>
  );
}
