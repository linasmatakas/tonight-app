import React from 'react';
import { SegmentedControlSize, SegmentedControlRole, LabelAsTag, type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps, useRovingOptionSelect } from '#shared/hooks/ui';
import { cn } from '#shared/utils/classNames';
import { FormFieldWrapper } from './FormFieldWrapper';

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
  title?: string;
  ariaControls?: string;
}

export interface SegmentedControlProps<T extends string = string> extends FormFieldControlProps<T> {
  ref?: React.Ref<HTMLDivElement>;
  /** Mutually exclusive segment options to render. */
  options: SegmentedControlOption<T>[];
  /**
   * Height, padding, and typography scale of the segmented track.
   * @default SegmentedControlSize.SM
   */
  size?: SegmentedControlSize;
  /**
   * Expands the track to 100% width with equal-width segment columns.
   * @default false
   */
  fullWidth?: boolean;
  /**
   * WAI-ARIA container semantics (`RADIOGROUP` for form fields, `TABLIST` for view switchers).
   * @default SegmentedControlRole.TABLIST
   */
  role?: SegmentedControlRole;
}

const sizeStyles: Record<
  SegmentedControlSize,
  {
    container: string;
    item: string;
  }
> = {
  [SegmentedControlSize.XS]: {
    container: 'p-0.5 rounded-compact text-micro',
    item: 'py-1 px-2 gap-1 rounded-compact',
  },
  [SegmentedControlSize.SM]: {
    container: 'h-control p-1 rounded-control text-body-small',
    item: 'h-full px-3 gap-1.5 rounded-compact font-medium',
  },
  [SegmentedControlSize.MD]: {
    container: 'p-1.5 rounded-control text-body-small sm:text-body',
    item: 'py-2 px-3.5 gap-2 rounded-compact font-semibold',
  },
  [SegmentedControlSize.LG]: {
    container: 'p-1.5 rounded-surface text-body sm:text-subheading',
    item: 'py-2.5 px-4 gap-2 rounded-control font-bold',
  },
};

/**
 * Mutually exclusive segmented option selector supporting radiogroup or tablist semantics,
 * roving tabIndex keyboard navigation, and customizable size scales.
 */
export function SegmentedControl<T extends string = string>(props: SegmentedControlProps<T>): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps({
    ...props,
    labelAs: props.labelAs || LabelAsTag.SPAN,
  });
  const {
    ref,
    options,
    value,
    disabled,
    onChange,
    size = SegmentedControlSize.SM,
    fullWidth = false,
    role = SegmentedControlRole.TABLIST,
    className = '',
  } = restProps;

  const { itemRefs, getTabIndex, listenKeyDown } = useRovingOptionSelect({
    options,
    value,
    onChange,
    disabled,
  });

  const isTablist = role === SegmentedControlRole.TABLIST;
  const containerRole = isTablist ? 'tablist' : 'radiogroup';
  const itemRole = isTablist ? 'tab' : 'radio';

  const styles = sizeStyles[size];

  const actionSelectOption = (optionValue: T) => () => {
    if (!disabled) {
      onChange?.(optionValue);
    }
  };

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div
        {...controlProps}
        ref={ref}
        role={containerRole}
        aria-disabled={disabled}
        aria-orientation="horizontal"
        className={cn(
          fullWidth ? 'w-full grid grid-flow-col auto-cols-fr' : 'inline-flex items-center',
          'bg-surface-secondary border select-none',
          wrapperProps.hasError ? 'border-danger-line ring-1 ring-danger-line' : 'border-line-default',
          styles.container,
          disabled && 'opacity-50 pointer-events-none',
          className,
        )}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const isOptionDisabled = Boolean(disabled || option.disabled);

          return (
            <button
              key={option.value}
              ref={(el) => {
                itemRefs.current[index] = el ?? undefined;
              }}
              type="button"
              role={itemRole}
              aria-selected={isTablist ? isSelected : undefined}
              aria-checked={isTablist ? undefined : isSelected}
              aria-controls={isTablist ? option.ariaControls : undefined}
              tabIndex={getTabIndex(option.value, index)}
              disabled={isOptionDisabled}
              title={option.title}
              onClick={actionSelectOption(option.value)}
              onKeyDown={listenKeyDown}
              className={cn(
                'relative flex items-center justify-center transition-all focus-ring',
                styles.item,
                isSelected
                  ? 'border border-accent-fill bg-accent-surface text-accent-content neon-glow-accent-sm font-semibold'
                  : 'border border-transparent text-content-muted hover:text-content-primary hover:bg-surface-tertiary',
                isOptionDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer',
              )}
            >
              {option.icon && <span className="shrink-0 inline-flex items-center">{option.icon}</span>}
              <span className="truncate">{option.label}</span>
              {option.badge && <span className="shrink-0">{option.badge}</span>}
            </button>
          );
        })}
      </div>
    </FormFieldWrapper>
  );
}
