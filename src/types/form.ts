import type React from 'react';
import type {
  UseFormProps,
  FieldValues,
  DefaultValues,
  Path,
  PathValue,
  FieldErrors,
  UseFormReturn,
  SetValueConfig,
} from 'react-hook-form';
import type { z } from 'zod';
import { LabelVariant, LabelSize, LabelAsTag } from './ui';

/**
 * Schema-derived field constraints extracted from a Zod schema.
 */
export interface SchemaFieldMeta {
  required: boolean;
  maxLength?: number;
}

/**
 * Minimal structural contract for DOM/synthetic change events accepted by `extractEventValue`
 * and `FormFieldBinding.onChange`.
 */
export interface FormChangeEventTargetLike {
  type?: string;
  value?: unknown;
  checked?: boolean;
}

export interface FormChangeEventLike {
  target: FormChangeEventTargetLike;
}

/**
 * Immutable snapshot state for a single form field yielded by `FormFieldStore.getSnapshot()`.
 */
export interface FormFieldSnapshot<TValue = unknown> {
  value: TValue;
  error?: string;
  hasError: boolean;
  disabled: boolean;
}

/**
 * Isolated reactive store for a single form field, returned by `form.getFieldStore(name)`
 * and embedded inside `form.getField(name)`.
 *
 * Allows components to subscribe strictly to a single field's updates via
 * `React.useSyncExternalStore` without re-rendering the entire form:
 * - In the parent form: call `form.useFieldValue('name')`.
 * - In an isolated child component: pass `form.getFieldStore('name')` as a prop and call `useFormFieldValue(store)`.
 * - For interactive controls and pickers: spread `{...form.getField('name')}` and consume via `useFormFieldProps(props)`.
 */
export interface FormFieldStore<TValue = unknown> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => FormFieldSnapshot<TValue>;
}

/**
 * ============================================================================
 * FORM CONTRACT & HOOK PAIRING GUIDE
 * ============================================================================
 * Every form-connected component falls into one of 2 consumption patterns:
 *
 * 1. INTERACTIVE FIELD CONTROLS & PICKERS
 *    - Parent usage:   `<InputField label="Title" {...form.getField('title')} />`
 *                      `<HomeNookPicker {...form.getField('venueOrPlace')} />`
 *    - Props contract: `FormFieldControlProps<TValue, TChange>` (with label/hint/wrapper presentation)
 *                      or `FormFieldBindingProps<TValue, TChange>` (headless/composite field binding)
 *    - Internal hook:  `useFormFieldProps(props)` -> subscribes to `fieldStore`, generates a11y IDs,
 *                      and partitions props into `{ wrapperProps, controlProps, restProps }`.
 *
 * 2. REACTIVE VALUE & DIRTY STATE SUBSCRIBERS
 *    - Parent form field value: `const value = form.useFieldValue('fieldName');`
 *    - Child store prop value:  `const value = useFormFieldValue(fieldStore);`
 *    - Parent form dirty state: `const isDirty = form.useDirty();`
 * ============================================================================
 */

/**
 * Base field binding contract accepted by composite feature pickers (`HomeNookPicker`,
 * `VenuePickerWithMap`, `PlanIdentityAttribution`) and extended by `FormFieldControlProps`.
 */
export interface FormFieldBindingProps<TValue = unknown, TChange = NonNullable<TValue>> {
  /** Field key passed automatically when spreading `{...form.getField(name)}`. */
  name?: string;
  /** Reactive per-field store subscription managed by `useAppForm` and `useFormFieldProps`. */
  fieldStore?: FormFieldStore<TValue | undefined>;
  /** Current live field value subscribed from `fieldStore` via `useSyncExternalStore`. */
  value?: TValue;
  /** Value update dispatcher wired to `fieldStore` with optional `onCustomChange` cascading resets. */
  onChange?: (value: TChange) => void;
  /** Blur handler tracking field touched status and triggering validation. */
  onBlur?: (e?: React.FocusEvent<unknown>) => void;
  /**
   * Auto-wired from form-level disabled status and `form.isSubmitting`; can also be forced manually.
   * @default false
   */
  disabled?: boolean;
  /**
   * Validation constraint inferred directly from the Zod schema (`!schema.isOptional()`).
   * @default false
   */
  required?: boolean;
  /** String length constraint inferred directly from `z.string().max(N)`. */
  maxLength?: number;
  /** Active validation error message string resolved from `fieldStore` validation state. */
  error?: string;
  /**
   * Auto-derived boolean error flag from form state; can be overridden manually for standalone testing.
   * @default false
   */
  hasError?: boolean;
  /** Explicit accessible label when no visible `label` prop is provided. */
  'aria-label'?: string;
  /** Auto-computed or explicit label element ID for custom non-native controls. */
  'aria-labelledby'?: string;
  /** Auto-computed ARIA attribute matching the resolved `required` status. */
  'aria-required'?: boolean;
  /** Auto-computed ARIA attribute set to `true` when `hasError` is active. */
  'aria-invalid'?: boolean;
  /** Auto-computed space-separated string referencing `hintId` and `errorId`. */
  'aria-describedby'?: string;
  /** Auto-computed ID pointing directly to the error message container. */
  'aria-errormessage'?: string;
}

/**
 * Universal spreadable `getField()` return contract (`{...form.getField('name')}`).
 *
 * Intentionally omits render-time `value`, `error`, `hasError`, and `disabled` properties
 * so consumers never read stale values from the non-re-rendering parent form; live state is
 * resolved strictly from `fieldStore` via `useFormFieldProps`.
 */
export interface FormFieldBinding<TValue = unknown> {
  name: string;
  fieldStore: FormFieldStore<TValue>;
  onChange: (
    value: TValue | undefined | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  onBlur: (e?: React.FocusEvent<unknown>) => void;
  required: boolean;
  maxLength?: number;
}

/**
 * Static presentation & layout configuration for labeled form controls.
 */
export interface FormFieldPresentationProps {
  /** Unique DOM ID wired to the control, label, hint, and error elements. */
  id?: string;
  /** Visible field heading rendered above (or beside in horizontal layout) the control. */
  label?: string;
  /**
   * Typography preset applied to the field label.
   * @default LabelVariant.UPPERCASE
   */
  labelVariant?: LabelVariant;
  /**
   * Font size scale applied to the field label.
   * @default LabelSize.XS
   */
  labelSize?: LabelSize;
  /** Optional trailing ReactNode rendered on the right side of the label header row. */
  labelExtra?: React.ReactNode;
  /** Appends `(optional)` (or a custom string) to the field label. Auto-derived from Zod schema when using `form.getField()`. */
  labelOptional?: boolean | string;
  /**
   * Semantic HTML tag used for the field label (`LABEL` for native inputs, `SPAN` for custom ARIA groups).
   * @default LabelAsTag.LABEL
   */
  labelAs?: LabelAsTag;
  /** Auto-generated DOM ID for the label element. */
  labelId?: string;
  /** Supporting helper text displayed beneath the control and linked via `aria-describedby`. */
  hint?: string;
  /** Auto-generated DOM ID for the hint paragraph. */
  hintId?: string;
  /** Auto-generated DOM ID for the validation error alert. */
  errorId?: string;
  /**
   * Additional Tailwind utility classes applied to the outer `FormFieldWrapper` container.
   * @default ''
   */
  wrapperClassName?: string;
  /**
   * Additional Tailwind utility classes applied to the control element.
   * @default ''
   */
  className?: string;
}

/**
 * Unified contract for atomic UI form controls (`InputField`, `Select`, `Toggle`,
 * `SelectableGroup`, `SegmentedControl`, `Autocomplete`), combining `FormFieldBindingProps`
 * with `FormFieldPresentationProps`.
 *
 * **Required Hook**: Consume inside the component via `useFormFieldProps(props)`.
 */
export interface FormFieldControlProps<TValue = unknown, TChange = NonNullable<TValue>>
  extends FormFieldBindingProps<TValue, TChange>,
    FormFieldPresentationProps {}

/**
 * Self-contained properties consumed by `<FormFieldWrapper>` to render labels, hints, and errors,
 * including resolved DOM IDs (`labelId`, `hintId`, `errorId`) and validation state (`error`, `hasError`).
 */
export interface BaseFormFieldWrapperProps
  extends Omit<FormFieldPresentationProps, 'className'>,
    Pick<FormFieldBindingProps, 'name' | 'maxLength' | 'error'> {
  currentLength?: number;
  hasError: boolean;
}

/**
 * Self-contained interactive control attributes targeting any focusable DOM widget
 * (`<input>`, `<button>`, `<div role="radiogroup">`).
 * Includes `id`, `onBlur`, and computed ARIA attributes (`aria-label`, `aria-labelledby`,
 * `aria-invalid`, `aria-describedby`, `aria-errormessage`, `aria-required`).
 */
export interface FormControlCoreProps
  extends Pick<
    FormFieldBindingProps,
    | 'onBlur'
    | 'aria-label'
    | 'aria-labelledby'
    | 'aria-required'
    | 'aria-invalid'
    | 'aria-describedby'
    | 'aria-errormessage'
  > {
  id: string;
}

/**
 * Keys stripped from `props` and consumed or normalized by `useFormFieldProps`.
 */
export type ConsumedFormFieldProps =
  | Exclude<keyof FormFieldPresentationProps, 'className'>
  | 'fieldStore'
  | 'error'
  | 'hasError'
  | 'onBlur'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-required'
  | 'aria-invalid'
  | 'aria-describedby'
  | 'aria-errormessage';

/**
 * Result returned by `useFormFieldProps`, cleanly partitioning props into non-overlapping targets:
 * - `wrapperProps`: For `<FormFieldWrapper {...wrapperProps}>` inside atomic UI primitives (includes `hasError` and `error`)
 * - `controlProps`: Universal focusable widget attributes (`id`, `onBlur`, `aria-*`) spreadable onto `<input>`, `<button>`, or `<div role="radiogroup">`
 * - `restProps`: Component-specific props plus live-resolved `value`, `disabled`, `onChange`, `name`, `required`, `maxLength`, and `className`
 */
export interface UseFormFieldPropsResult<T> {
  wrapperProps: BaseFormFieldWrapperProps;
  controlProps: FormControlCoreProps;
  restProps: Omit<T, ConsumedFormFieldProps>;
}

/**
 * Input contract constraint for `useFormFieldProps`.
 */
export interface UseFormFieldPropsInput<TValue = unknown>
  extends Omit<FormFieldBindingProps<TValue>, 'value' | 'onChange'>,
    Partial<FormFieldPresentationProps> {
  value?: TValue;
  onChange?: unknown;
}

/**
 * Per-field configuration overrides passed to `form.getField(name, options)`.
 */
export interface GetFieldOptions<TValue> {
  /** Override schema-derived required flag. */
  required?: boolean;
  /** Override schema-derived maxLength constraint. */
  maxLength?: number;
  /**
   * Side-effect callback invoked synchronously when the user changes this field's value
   * (e.g., calling `form.resetDependentFields(...)` when a parent selector changes).
   */
  onCustomChange?: (val: TValue) => void;
}

/**
 * Equality comparator overrides used by `useFormSync` when reconciling external values.
 */
export interface UseFormSyncOptions<TValues extends FieldValues> {
  isEqual?: {
    [K in Path<TValues>]?: (
      liveValue: PathValue<TValues, K>,
      externalValue: PathValue<TValues, K>
    ) => boolean;
  };
}

/**
 * Configuration options for `useAppForm`.
 */
export interface UseAppFormOptions<
  TValues extends FieldValues
> extends Omit<UseFormProps<TValues>, 'resolver' | 'defaultValues' | 'values'> {
  schema: z.ZodType<TValues, FieldValues>;
  defaultValues: DefaultValues<NoInfer<TValues>>;
  disabled?: boolean;
  /** Synchronous change listener invoked whenever user edits or cascading resets mutate fields. */
  onValuesChange?: (changedValues: Partial<TValues>, allValues: TValues) => void;
}

/**
 * Return contract of `useAppForm`.
 *
 * ### Render-Isolation Decision Guide
 * - **Binding an editable input or picker**: Spread `{...form.getField('fieldName')}`. Does NOT subscribe the parent form; only the target control re-renders.
 * - **Subscribing to a live field value in the parent form**: Call `form.useFieldValue('fieldName')`.
 * - **Subscribing to a live field value in a child component**: Pass `form.getFieldStore('fieldName')` as a prop and call `useFormFieldValue(store)`.
 * - **Subscribing to form dirty state** (e.g., enabling a Save button): Call `form.useDirty()`.
 * - **Reading state inside an event handler** (e.g., button `onClick`): Call `form.getValue('fieldName')` or `form.getIsDirty()` for a synchronous, non-reactive read.
 */
export interface UseAppFormReturn<TValues extends FieldValues> {
  /** True while the `handleSubmit` async `onValid` callback is in flight. */
  isSubmitting: boolean;
  /** True when either `options.disabled` or `isSubmitting` is true. */
  isDisabled: boolean;
  /**
   * Reactive hook that subscribes the calling component to form-level dirty state
   * (`true` when any field differs from `defaultValues`).
   */
  useDirty: () => boolean;
  /**
   * Reactive hook that subscribes the calling component strictly to a single field's live value.
   */
  useFieldValue: <K extends Path<TValues>>(name: K) => PathValue<TValues, K>;
  /**
   * Synchronous, **non-reactive** snapshot read of whether any field currently differs from `defaultValues`.
   * For reactive UI updates, call `form.useDirty()`.
   */
  getIsDirty: () => boolean;
  /**
   * Produces a spreadable `FormFieldBinding` (`{...form.getField('name')}`) for form controls
   * (`InputField`, `Select`, `Toggle`, etc.) and composite feature pickers (`HomeNookPicker`, `VenuePickerWithMap`).
   *
   * Does **not** subscribe the parent form to field updates; the target component subscribes
   * internally to the attached `fieldStore` via `useFormFieldProps`.
   */
  getField: <K extends Path<TValues>>(
    name: K,
    options?: GetFieldOptions<PathValue<TValues, K>>
  ) => FormFieldBinding<PathValue<TValues, K>>;
  /**
   * Returns a stable, field-scoped `FormFieldStore<T>` reference without subscribing the calling component.
   *
   * Pass the returned store as a prop to isolated child components (`PasswordStrengthChecklist`,
   * `MatchingPlanNotice`, `ProfileIdentityCard`), which consume it via `useFormFieldValue(store)`.
   */
  getFieldStore: <K extends Path<TValues>>(
    name: K
  ) => FormFieldStore<PathValue<TValues, K>>;
  /**
   * Synchronous, **non-reactive** snapshot read of a field's current value.
   *
   * Use inside event handlers (`onClick`, `onCustomChange`, async actions) when you need the
   * latest value on demand without subscribing the component to re-render on keystrokes.
   */
  getValue: <K extends Path<TValues>>(name: K) => PathValue<TValues, K>;
  /**
   * Wraps the form submission handler with schema validation, automatic `isSubmitting` lifecycle
   * management, and smooth scrolling to the first invalid field in DOM order.
   */
  handleSubmit: (
    onValid: (data: TValues) => void | Promise<void>,
    onInvalid?: (errors: FieldErrors<TValues>) => void
  ) => (e?: React.BaseSyntheticEvent) => Promise<void>;
  setError: UseFormReturn<TValues>['setError'];
  clearErrors: UseFormReturn<TValues>['clearErrors'];
  /**
   * Programmatically updates a single field value. Defaults to `shouldDirty: true` and smart
   * conditional `shouldValidate` (validates immediately only if the field was already touched,
   * currently has an error, or the form was already submitted).
   */
  setValue: <K extends Path<TValues>>(
    name: K,
    value: PathValue<TValues, K>,
    options?: SetValueConfig
  ) => void;
  /**
   * Batch-resets dependent fields when a controlling field changes (e.g., inside `onCustomChange`).
   * Updates their values, marks the form dirty, clears their `touched` history, and clears any
   * stale validation errors without triggering premature validation on the newly reset fields.
   */
  resetDependentFields: (fields: Partial<TValues>) => void;
  /** Resets the entire form state and clears internal touched-field tracking. */
  reset: UseFormReturn<TValues>['reset'];
  trigger: UseFormReturn<TValues>['trigger'];
}
