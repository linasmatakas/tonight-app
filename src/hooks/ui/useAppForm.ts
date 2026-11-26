import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  useForm,
  FieldValues,
  Path,
  PathValue,
  FieldErrors,
  UseFormReturn,
  SetValueConfig,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import {
  JsDomAttr,
  type FormFieldBinding,
  type FormFieldSnapshot,
  type FormFieldStore,
  type GetFieldOptions,
  type UseAppFormOptions,
  type UseAppFormReturn,
} from '#shared/types';
import { extractEventValue, extractSchemaMetadata } from '#shared/utils/form';
import { useFormFieldValue } from './useFormField';

export type {
  GetFieldOptions,
  UseAppFormOptions,
  UseAppFormReturn,
} from '#shared/types';

function scrollToFirstInvalidField(
  errorKeys: Iterable<string>,
  formRoot?: ParentNode
): void {
  const keySet = new Set(errorKeys);
  const root =
    formRoot ?? (typeof document !== 'undefined' ? document : undefined);

  if (keySet.size === 0 || !root) {
    return;
  }

  const candidates = Array.from<HTMLElement>(
    root.querySelectorAll<HTMLElement>(`[${JsDomAttr.FIELD}], [name]`)
  );
  const firstErrorEl = candidates.find((el) => {
    const fieldName =
      el.getAttribute(JsDomAttr.FIELD) ?? el.getAttribute('name');
    return Boolean(fieldName && keySet.has(fieldName));
  });
  const scrollTarget =
    firstErrorEl?.closest<HTMLElement>(`[${JsDomAttr.FIELD}]`) ?? firstErrorEl;

  if (scrollTarget && typeof scrollTarget.scrollIntoView === 'function') {
    requestAnimationFrame(() => {
      scrollTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }
}

/**
 * Universal type-safe form management hook pairing React Hook Form with Zod schemas.
 * Enforces field-level render isolation via `getField` / `getFieldStore`, scoped reactive hooks
 * via `form.useFieldValue` / `form.useDirty`, non-reactive reads via `getValue` / `getIsDirty`,
 * and optional synchronous `onValuesChange` patch notifications.
 */
export function useAppForm<TValues extends FieldValues>(
  options: UseAppFormOptions<TValues>
): UseAppFormReturn<TValues> {
  const {
    schema,
    defaultValues,
    disabled: formDisabled = false,
    mode = 'onBlur',
    reValidateMode = 'onChange',
    onValuesChange,
    ...formConfig
  } = options;

  // Align schema Input with Output (TValues) so schemas with .default() satisfy useForm<TValues>'s invariant Resolver<TValues>
  const resolver = useMemo(
    () => zodResolver(schema as z.ZodType<TValues, TValues>),
    [schema]
  );
  const schemaMeta = useMemo(() => extractSchemaMetadata(schema), [schema]);
  const touchedFieldsRef = useRef<Set<Path<TValues>>>(new Set());
  const fieldStoresRef = useRef<Map<Path<TValues>, FormFieldStore<unknown>>>(
    new Map()
  );
  const storeListenersRef = useRef<Set<() => void>>(new Set());
  const dirtyListenersRef = useRef<Set<() => void>>(new Set());
  const isDirtyRef = useRef(false);
  const formDisabledRef = useRef(formDisabled);
  formDisabledRef.current = formDisabled;
  const isSubmittingRef = useRef(false);
  const onValuesChangeRef = useRef(onValuesChange);
  onValuesChangeRef.current = onValuesChange;
  const activeChangePatchRef = useRef<Partial<TValues> | undefined>(undefined);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<TValues>({
    resolver,
    defaultValues,
    mode,
    reValidateMode,
    ...formConfig,
  });

  const {
    setValue: rhfSetValue,
    trigger,
    setError,
    clearErrors,
    reset: rhfReset,
  } = form;

  const isDisabled = Boolean(formDisabled || isSubmitting);

  const notifyValuesChange = useCallback(
    (patch: Partial<TValues>) => {
      if (!onValuesChangeRef.current) {
        return;
      }
      if (activeChangePatchRef.current) {
        Object.assign(activeChangePatchRef.current, patch);
        return;
      }
      onValuesChangeRef.current(patch, form.getValues());
    },
    [form]
  );

  useEffect(() => {
    storeListenersRef.current.forEach((notify) => notify());
  }, [isDisabled]);

  useEffect(() => {
    return form.subscribe({
      formState: { values: true, errors: true, isDirty: true },
      callback: (state) => {
        storeListenersRef.current.forEach((notify) => notify());
        const nextDirty = Boolean(state.isDirty);
        if (nextDirty !== isDirtyRef.current) {
          isDirtyRef.current = nextDirty;
          dirtyListenersRef.current.forEach((notify) => notify());
        }
      },
    });
  }, [form]);

  const subscribeDirty = useCallback((listener: () => void) => {
    dirtyListenersRef.current.add(listener);
    return () => {
      dirtyListenersRef.current.delete(listener);
    };
  }, []);

  const getIsDirty = useCallback((): boolean => isDirtyRef.current, []);

  const shouldValidateField = useCallback(
    (name: Path<TValues>): boolean =>
      touchedFieldsRef.current.has(name) ||
      form.formState.isSubmitted ||
      Boolean(form.getFieldState(name).error?.message),
    [form]
  );

  const setValue = useCallback(
    <K extends Path<TValues>>(
      name: K,
      value: PathValue<TValues, K>,
      setValueOptions?: SetValueConfig
    ) => {
      const shouldDirty = setValueOptions?.shouldDirty ?? true;
      rhfSetValue(name, value, {
        shouldDirty,
        shouldValidate: shouldValidateField(name),
        ...setValueOptions,
      });

      if (shouldDirty) {
        notifyValuesChange({ [name]: value } as Partial<TValues>);
      }
    },
    [notifyValuesChange, rhfSetValue, shouldValidateField]
  );

  const resetDependentFields = useCallback(
    (fields: Partial<TValues>) => {
      const keys = Object.keys(fields) as Path<TValues>[];
      for (const key of keys) {
        touchedFieldsRef.current.delete(key);
        rhfSetValue(key, fields[key] as PathValue<TValues, Path<TValues>>, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
      if (keys.length > 0) {
        clearErrors(keys);
        notifyValuesChange(fields);
      }
    },
    [clearErrors, notifyValuesChange, rhfSetValue]
  );

  const reset: UseFormReturn<TValues>['reset'] = useCallback(
    (...args) => {
      touchedFieldsRef.current.clear();
      return rhfReset(...args);
    },
    [rhfReset]
  );

  const getFieldStore = useCallback(
    <K extends Path<TValues>>(name: K): FormFieldStore<PathValue<TValues, K>> => {
      const existing = fieldStoresRef.current.get(name);
      if (existing) {
        return existing as FormFieldStore<PathValue<TValues, K>>;
      }

      let cachedSnapshot: FormFieldSnapshot<PathValue<TValues, K>> | undefined;
      const getSnapshot = (): FormFieldSnapshot<PathValue<TValues, K>> => {
        const value = form.getValues(name);
        const error = form.getFieldState(name).error?.message;
        const disabled = Boolean(formDisabledRef.current || isSubmittingRef.current);
        const hasError = Boolean(error);

        if (
          cachedSnapshot &&
          Object.is(cachedSnapshot.value, value) &&
          cachedSnapshot.error === error &&
          cachedSnapshot.hasError === hasError &&
          cachedSnapshot.disabled === disabled
        ) {
          return cachedSnapshot;
        }
        cachedSnapshot = { value, error, hasError, disabled };
        return cachedSnapshot;
      };

      const fieldStore: FormFieldStore<PathValue<TValues, K>> = {
        subscribe: (listener) => {
          let prev = getSnapshot();
          const notifyIfChanged = () => {
            const next = getSnapshot();
            if (next !== prev) {
              prev = next;
              listener();
            }
          };
          storeListenersRef.current.add(notifyIfChanged);
          return () => {
            storeListenersRef.current.delete(notifyIfChanged);
          };
        },
        getSnapshot,
      };
      fieldStoresRef.current.set(name, fieldStore as FormFieldStore<unknown>);
      return fieldStore;
    },
    [form]
  );

  const getValue = useCallback(
    <K extends Path<TValues>>(name: K): PathValue<TValues, K> => form.getValues(name),
    [form]
  );

  const getField = useCallback(
    <K extends Path<TValues>>(
      name: K,
      fieldOptions?: GetFieldOptions<PathValue<TValues, K>>
    ): FormFieldBinding<PathValue<TValues, K>> => {
      const fieldMeta = schemaMeta[name];
      const required = fieldOptions?.required ?? fieldMeta?.required ?? false;
      const maxLength = fieldOptions?.maxLength ?? fieldMeta?.maxLength;
      const fieldStore = getFieldStore(name);

      const handleChange = (
        valOrEvent:
          | PathValue<TValues, K>
          | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
      ) => {
        const nextValue = extractEventValue<PathValue<TValues, K>>(valOrEvent);
        const patch = { [name]: nextValue } as Partial<TValues>;
        activeChangePatchRef.current = patch;

        try {
          if (fieldOptions?.onCustomChange) {
            const shouldValidate = shouldValidateField(name);
            rhfSetValue(name, nextValue, { shouldValidate: false, shouldDirty: true });
            fieldOptions.onCustomChange(nextValue);
            if (shouldValidate) {
              void trigger(name);
            }
          } else {
            rhfSetValue(name, nextValue, {
              shouldDirty: true,
              shouldValidate: shouldValidateField(name),
            });
          }
        } finally {
          activeChangePatchRef.current = undefined;
        }

        onValuesChangeRef.current?.(patch, form.getValues());
      };

      const handleBlur = () => {
        touchedFieldsRef.current.add(name);
        void trigger(name);
      };

      return { name, fieldStore, onChange: handleChange, onBlur: handleBlur, required, maxLength };
    },
    [schemaMeta, getFieldStore, shouldValidateField, rhfSetValue, trigger, form]
  );

  const handleSubmit = useCallback(
    (
      onValid: (data: TValues) => void | Promise<void>,
      onInvalid?: (errors: FieldErrors<TValues>) => void
    ) => {
      return async (e?: React.BaseSyntheticEvent) => {
        if (formDisabledRef.current || isSubmittingRef.current) {
          e?.preventDefault();
          return;
        }
        const formRoot =
          e?.currentTarget instanceof HTMLElement ? e.currentTarget : undefined;

        await form.handleSubmit(
          async (data) => {
            isSubmittingRef.current = true;
            setIsSubmitting(true);
            await Promise.resolve(onValid(data)).finally(() => {
              isSubmittingRef.current = false;
              setIsSubmitting(false);
            });
          },
          (errors) => {
            scrollToFirstInvalidField(Object.keys(errors), formRoot);
            onInvalid?.(errors);
          }
        )(e);
      };
    },
    [form]
  );

  const useDirty = useCallback(
    function useDirty(): boolean {
      return useSyncExternalStore(subscribeDirty, getIsDirty, getIsDirty);
    },
    [subscribeDirty, getIsDirty]
  );

  const useFieldValue = useCallback(
    function useFieldValue<K extends Path<TValues>>(name: K): PathValue<TValues, K> {
      return useFormFieldValue(getFieldStore(name));
    },
    [getFieldStore]
  );

  return useMemo(
    () => ({
      isSubmitting,
      isDisabled,
      useDirty,
      useFieldValue,
      getIsDirty,
      getField,
      getFieldStore,
      getValue,
      handleSubmit,
      setError,
      clearErrors,
      setValue,
      resetDependentFields,
      reset,
      trigger,
    }),
    [
      isSubmitting,
      isDisabled,
      useDirty,
      useFieldValue,
      getIsDirty,
      getField,
      getFieldStore,
      getValue,
      handleSubmit,
      setError,
      clearErrors,
      setValue,
      resetDependentFields,
      reset,
      trigger,
    ]
  );
}
