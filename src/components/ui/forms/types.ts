import React from 'react';
import { LabelVariant, LabelSize, LabelAsTag } from '../../../types';

/**
 * Canonical base properties for the visual wrapper & labeling presentation of a form control.
 * Decoupled from interactive control element attributes (e.g., input name, disabled, aria-label).
 */
export interface BaseFormFieldWrapperProps {
  id?: string;
  label?: string;
  labelVariant?: LabelVariant;
  labelSize?: LabelSize;
  labelExtra?: React.ReactNode;
  labelOptional?: boolean | string;
  labelAs?: LabelAsTag;
  labelId?: string;
  hint?: string;
  hintId?: string;
  error?: string;
  errorId?: string;
  touched?: boolean;
  wrapperClassName?: string;
}

/**
 * Interactive control element attributes targeting the actual form widget (<input>, <button>, etc.).
 */
export interface FormControlCoreProps {
  id?: string;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

/**
 * Canonical base properties for all form control components, composing wrapper presentation
 * with interactive control attributes.
 * Standardizes naming across inputs, toggles, segmented controls, and autocompletes.
 */
export interface BaseFormFieldProps extends BaseFormFieldWrapperProps, FormControlCoreProps {}

/**
 * Standardized accessibility & validation state computed for any form control.
 */
export interface FormFieldA11y {
  hasError: boolean;
  errorId?: string;
  hintId?: string;
  labelId?: string;
  ariaDescribedBy?: string;
}

/**
 * Computes canonical accessibility identifiers and aria-describedby for form controls.
 */
export const computeFormFieldA11y = (
  props: Pick<
    BaseFormFieldWrapperProps,
    'id' | 'hint' | 'hintId' | 'error' | 'errorId' | 'touched' | 'label' | 'labelAs' | 'labelId'
  >,
  options?: {
    errorId?: string;
    hintId?: string;
    labelId?: string;
    explicitAriaDescribedBy?: string;
  }
): FormFieldA11y => {
  const hasError = Boolean(props.touched && props.error);
  const errorId = options?.errorId || props.errorId || (props.id ? `${props.id}-error` : undefined);
  const hintId = options?.hintId || props.hintId || (props.id ? `${props.id}-hint` : undefined);
  const isNonNativeLabel = props.labelAs && props.labelAs !== LabelAsTag.LABEL;
  const needsAriaLabelLink = Boolean(props.label && isNonNativeLabel);
  const labelId = options?.labelId || props.labelId || (needsAriaLabelLink && props.id ? `${props.id}-label` : undefined);

  const autoDescribedBy = [
    hasError && errorId ? errorId : undefined,
    props.hint && hintId ? hintId : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const ariaDescribedBy = options?.explicitAriaDescribedBy || autoDescribedBy || undefined;

  return {
    hasError,
    errorId,
    hintId,
    labelId,
    ariaDescribedBy,
  };
};

/**
 * Result returned by useFormFieldProps, cleanly separating wrapper presentation,
 * interactive control attributes, and accessibility metadata.
 */
export interface UseFormFieldPropsResult<T> {
  wrapperProps: BaseFormFieldWrapperProps;
  controlProps: FormControlCoreProps & { id: string };
  fieldProps: BaseFormFieldProps;
  fieldA11y: FormFieldA11y;
  restProps: Omit<T, keyof BaseFormFieldProps | 'aria-describedby'>;
}

/**
 * Custom hook that splits form field props into BaseFormFieldWrapperProps, FormControlCoreProps,
 * computed fieldA11y attributes, and component-specific rest props, auto-generating a unique ID
 * via React.useId() if not passed.
 */
export const useFormFieldProps = <
  T extends BaseFormFieldProps & {
    'aria-describedby'?: string;
  }
>(
  props: T
): UseFormFieldPropsResult<T> => {
  const autoId = React.useId();
  const {
    id: explicitId,
    name,
    label,
    labelVariant = LabelVariant.UPPERCASE,
    labelSize,
    labelExtra,
    labelOptional,
    labelAs,
    labelId: explicitLabelId,
    hint,
    hintId,
    error,
    errorId,
    touched = false,
    disabled = false,
    required = false,
    wrapperClassName = '',
    className = '',
    'aria-describedby': explicitAriaDescribedBy,
    ...rest
  } = props;

  const id = explicitId || autoId;

  const wrapperProps: BaseFormFieldWrapperProps = {
    id,
    label,
    labelVariant,
    labelSize,
    labelExtra,
    labelOptional,
    labelAs,
    labelId: explicitLabelId,
    hint,
    hintId,
    error,
    errorId,
    touched,
    wrapperClassName,
  };

  const controlProps: FormControlCoreProps & { id: string } = {
    id,
    name,
    disabled,
    required,
    className,
  };

  const fieldProps: BaseFormFieldProps = {
    ...wrapperProps,
    ...controlProps,
  };

  const fieldA11y = computeFormFieldA11y(wrapperProps, {
    errorId,
    hintId,
    labelId: explicitLabelId,
    explicitAriaDescribedBy,
  });

  return {
    wrapperProps,
    controlProps,
    fieldProps,
    fieldA11y,
    restProps: rest as Omit<T, keyof BaseFormFieldProps | 'aria-describedby'>,
  };
};
