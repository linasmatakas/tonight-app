import { useCallback, useId, useSyncExternalStore } from 'react';
import {
  LabelAsTag,
  LabelVariant,
  type BaseFormFieldWrapperProps,
  type ConsumedFormFieldProps,
  type FormControlCoreProps,
  type FormFieldStore,
  type UseFormFieldPropsInput,
  type UseFormFieldPropsResult,
} from '#shared/types';

const NOOP_SUBSCRIBE = () => () => {};
const getUndefinedSnapshot = (): undefined => undefined;

/**
 * Subscribes a component strictly to a single `FormFieldStore<TValue>`'s value via
 * `useSyncExternalStore` so updates to that field re-render only the subscribed component.
 *
 * Usage:
 * - In an isolated child component receiving a store prop: `const val = useFormFieldValue(fieldStore);`
 * - In a parent form: prefer `const val = form.useFieldValue('fieldName');`
 */
export function useFormFieldValue<TValue>(fieldStore: FormFieldStore<TValue>): TValue {
  const getValueSnapshot = useCallback(
    () => fieldStore.getSnapshot().value,
    [fieldStore]
  );
  return useSyncExternalStore(
    fieldStore.subscribe,
    getValueSnapshot,
    getValueSnapshot
  );
}

/**
 * Universal hook for form controls and interactive field pickers.
 * Subscribes to `props.fieldStore` via `useSyncExternalStore`, auto-generates accessibility IDs,
 * and partitions props into `{ wrapperProps, controlProps, restProps }`.
 */
export function useFormFieldProps<T extends UseFormFieldPropsInput<T['value']>>(
  props: T
): UseFormFieldPropsResult<T> {
  const autoId = useId();
  const {
    fieldStore,
    id: explicitId,
    label,
    labelVariant = LabelVariant.UPPERCASE,
    labelSize,
    labelExtra,
    labelOptional,
    labelAs,
    labelId: explicitLabelId,
    hint,
    hintId: explicitHintId,
    error: propError,
    errorId: explicitErrorId,
    hasError: explicitHasError,
    disabled: propDisabled = false,
    value: propValue,
    onBlur,
    wrapperClassName,
    'aria-label': explicitAriaLabel,
    'aria-labelledby': explicitAriaLabelledBy,
    'aria-describedby': explicitAriaDescribedBy,
    'aria-errormessage': explicitAriaErrorMessage,
    'aria-invalid': explicitAriaInvalid,
    'aria-required': explicitAriaRequired,
    ...rest
  } = props;

  const subscribe = fieldStore ? fieldStore.subscribe : NOOP_SUBSCRIBE;
  const getSnapshot = fieldStore ? fieldStore.getSnapshot : getUndefinedSnapshot;
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const value = snapshot ? snapshot.value : propValue;
  const error = snapshot ? (snapshot.error ?? propError) : propError;
  const disabled = Boolean(propDisabled || snapshot?.disabled);

  const id = explicitId || autoId;
  const hasError = explicitHasError ?? (Boolean(error) || Boolean(snapshot?.hasError));
  const resolvedError = hasError ? error : undefined;
  const errorId = explicitErrorId || `${id}-error`;
  const hintId = explicitHintId || (hint ? `${id}-hint` : undefined);
  const labelId = explicitLabelId || (label ? `${id}-label` : undefined);

  const resolvedRequired = rest.required ?? explicitAriaRequired;
  const resolvedLabelOptional =
    labelOptional ?? (resolvedRequired === false ? true : undefined);
  const isNonNativeLabel = Boolean(labelAs && labelAs !== LabelAsTag.LABEL);
  const autoDescribedBy = [
    hasError ? errorId : undefined,
    hint && hintId ? hintId : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const currentLength =
    rest.maxLength !== undefined && typeof value === 'string'
      ? value.length
      : undefined;

  const wrapperProps: BaseFormFieldWrapperProps = {
    id,
    name: rest.name,
    label,
    labelVariant,
    labelSize,
    labelExtra,
    labelOptional: resolvedLabelOptional,
    labelAs,
    labelId,
    hint,
    hintId,
    error: resolvedError,
    errorId,
    hasError,
    maxLength: rest.maxLength,
    currentLength,
    wrapperClassName,
  };

  const controlProps: FormControlCoreProps = {
    id,
    onBlur,
    'aria-label': explicitAriaLabel || undefined,
    'aria-labelledby':
      explicitAriaLabelledBy || (isNonNativeLabel && label ? labelId : undefined),
    'aria-required': explicitAriaRequired ?? (resolvedRequired ? true : undefined),
    'aria-invalid': explicitAriaInvalid ?? (hasError ? true : undefined),
    'aria-describedby': explicitAriaDescribedBy || autoDescribedBy || undefined,
    'aria-errormessage': explicitAriaErrorMessage || (hasError ? errorId : undefined),
  };

  return {
    wrapperProps,
    controlProps,
    restProps: {
      ...rest,
      value,
      disabled,
      required: resolvedRequired,
    } as Omit<T, ConsumedFormFieldProps>,
  };
}


