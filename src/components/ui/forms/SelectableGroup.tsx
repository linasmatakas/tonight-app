import React from 'react';
import { SelectableItemVariant, SelectableItemRole, LabelAsTag } from '../../../types';
import { BaseFormFieldProps, useFormFieldProps } from './types';
import { FormFieldWrapper } from './FormFieldWrapper';
import { SelectableItem } from './SelectableItem';
import { useRovingOptionSelect } from './useRovingOptionSelect';

export interface SelectableOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  sublabel?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  accentColor?: string;
  disabled?: boolean;
  title?: string;
}

export interface BaseSelectableGroupProps<T extends string = string> extends BaseFormFieldProps {
  ref?: React.Ref<HTMLDivElement>;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  options: SelectableOption<T>[];
  value?: T;
  variant?: SelectableItemVariant;
  gridClassName?: string;
}

export type SelectableGroupProps<T extends string = string> = BaseSelectableGroupProps<T> &
  (
    | {
        allowDeselect: true;
        onChange: (value: T | undefined) => void;
      }
    | {
        allowDeselect?: false;
        onChange: (value: T) => void;
      }
  );

/**
 * Standard single-select option group (chips, cards, tiles) with FormFieldWrapper,
 * WAI-ARIA radiogroup semantics, roving tabindex, and arrow-key keyboard navigation.
 */
export function SelectableGroup<T extends string = string>(
  props: SelectableGroupProps<T>
): React.ReactElement {
  const { wrapperProps, controlProps, fieldA11y, restProps } = useFormFieldProps({
    ...props,
    labelAs: props.labelAs || LabelAsTag.SPAN,
  });
  const {
    ref,
    options,
    value,
    onChange,
    variant = SelectableItemVariant.CARD,
    allowDeselect = false,
    gridClassName = '',
    'aria-label': ariaLabel,
    'aria-labelledby': explicitAriaLabelledBy,
  } = restProps as BaseSelectableGroupProps<T> & {
    allowDeselect?: boolean;
    onChange: (value?: T) => void;
  };

  const {
    id,
    disabled,
    className,
  } = controlProps;

  const { itemRefs, getTabIndex, listenKeyDown } = useRovingOptionSelect({
    options,
    value,
    onChange: (val) => onChange(val),
    disabled,
  });

  const defaultGridClass =
    variant === SelectableItemVariant.CHIP
      ? 'flex flex-wrap gap-1.5'
      : variant === SelectableItemVariant.TILE
      ? 'grid gap-2'
      : 'grid grid-cols-2 sm:grid-cols-4 gap-2';

  const actionSelect = (optionValue: T) => () => {
    if (disabled) {
      return;
    }
    if (allowDeselect && value === optionValue) {
      (onChange as (val?: T) => void)(undefined);
    } else {
      onChange(optionValue);
    }
  };

  return (
    <FormFieldWrapper {...wrapperProps} fieldA11y={fieldA11y}>
      <div
        ref={ref}
        id={id}
        role="radiogroup"
        aria-labelledby={explicitAriaLabelledBy || (wrapperProps.label ? fieldA11y.labelId : undefined)}
        aria-label={ariaLabel}
        aria-describedby={fieldA11y.ariaDescribedBy}
        aria-disabled={disabled}
        className={`${gridClassName || defaultGridClass} ${
          disabled ? 'opacity-50 pointer-events-none' : ''
        } ${className}`}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const isOptionDisabled = disabled || Boolean(option.disabled);

          return (
            <SelectableItem
              key={option.value}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              variant={variant}
              isSelected={isSelected}
              disabled={isOptionDisabled}
              onClick={actionSelect(option.value)}
              onKeyDown={listenKeyDown}
              tabIndex={getTabIndex(option.value, index)}
              role={SelectableItemRole.RADIO}
              label={option.label}
              sublabel={option.sublabel}
              icon={option.icon}
              badge={option.badge}
              accentColor={option.accentColor}
              title={option.title}
            />
          );
        })}
      </div>
    </FormFieldWrapper>
  );
}
