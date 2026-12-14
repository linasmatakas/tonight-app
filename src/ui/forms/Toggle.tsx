import React from 'react';
import { ToggleLeft, ToggleRight } from 'lucide-react';
import { LabelAsTag, FormFieldLayout, IconSize, IconTone, type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps } from '#shared/hooks/ui';
import { cn } from '#shared/utils/classNames';
import { Icon } from '../Icon';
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
  /**
   * Renders only the switch button without the bordered `FormFieldWrapper` container,
   * for embedding directly inside cards or headers.
   * @default false
   */
  inline?: boolean;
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
    inline = false,
    className = '',
  } = restProps;

  const isChecked = Boolean(value);

  const actionToggle = () => {
    if (!disabled) {
      onChange?.(!isChecked);
    }
  };

  const switchButton = (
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
      className={cn(
        'flex items-center gap-1.5 px-3 py-1.5 rounded-compact border text-body-small font-semibold cursor-pointer transition shrink-0 focus-ring',
        isChecked
          ? 'border-accent-line bg-accent-surface text-accent-content'
          : 'border-line-strong bg-surface-tertiary text-content-muted',
        disabled && (inline ? 'opacity-50 cursor-not-allowed' : 'cursor-not-allowed'),
        className,
      )}
    >
      {isChecked ? (
        <>
          <span>{activeText}</span>
          <Icon icon={ToggleRight} size={IconSize.MD} tone={IconTone.ACCENT} />
        </>
      ) : (
        <>
          <span>{inactiveText}</span>
          <Icon icon={ToggleLeft} size={IconSize.MD} tone={IconTone.MUTED} />
        </>
      )}
    </button>
  );

  if (inline) {
    return switchButton;
  }

  return (
    <FormFieldWrapper
      {...wrapperProps}
      layout={FormFieldLayout.HORIZONTAL}
      wrapperClassName={cn(
        'rounded-control border border-line-default bg-surface-secondary p-3.5',
        disabled && 'opacity-50 cursor-not-allowed',
        wrapperProps.wrapperClassName,
      )}
    >
      {switchButton}
    </FormFieldWrapper>
  );
}
