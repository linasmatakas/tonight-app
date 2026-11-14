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
import {
  extractEventValue,
  extractSchemaMetadata,
} from '#shared/utils/form';
import { useFormFieldValue } from './ui/useFormField';

export type {
  GetFieldOptions,
  UseAppFormOptions,
  UseAppFormReturn,
} from '#shared/types';

/**
 * Scrolls smoothly to the first invalid form field wrapper in DOM order without stealing focus.
 */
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
 * via `form.useFieldValue` / `form.useDirty`, and non-reactive reads via `getValue` / `getIsDirty`.
 */
export function useAppForm<
  TValues extends FieldValues
>(
  options: UseAppFormOptions<TValues>
): UseAppFormReturn<TValues> {
  const {
    schema,
    defaultValues,
    disabled: formDisabled = false,
    mode = 'onBlur',
    reValidateMode = 'onChange',
    ...formConfig
  } = options;

  // Align schema Input with Output (TValues) so schemas with .default() satisfy useForm<TValues>'s invariant Resolver<TValues>
  const resolver = useMemo(
    () => zodResolver(schema as z.ZodType<TValues, TValues>),
    [schema]
  );
  const schemaMeta = useMemo(() => extractSchemaMetadata(schema), [schema]);
  const touchedFieldsRef = useRef<Set<Path<TValues>>>(new Set());
  const fieldStoresRef = useRef<Map<Path<TValues>, FormFieldStore<unknown>>>(new Map());
  const storeListenersRef = useRef<Set<() => void>>(new Set());
  const dirtyListenersRef = useRef<Set<() => void>>(new Set());
  const isDirtyRef = useRef<boolean>(false);
  const formDisabledRef = useRef<boolean>(formDisabled);
  formDisabledRef.current = formDisabled;
  const isSubmittingRef = useRef<boolean>(false);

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

  // Notify subscribed field stores whenever form-level disabled state transitions
  useEffect(() => {
    storeListenersRef.current.forEach((notify) => notify());
  }, [isDisabled]);

  // Single multiplexed RHF subscription for field values, field errors, and form-level isDirty
  useEffect(() => {
    return form.subscribe({
      formState: {
        values: true,
        errors: true,
        isDirty: true,
      },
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
    (name: Path<TValues>): boolean => {
      return (
        touchedFieldsRef.current.has(name) ||
        form.formState.isSubmitted ||
        Boolean(form.getFieldState(name).error?.message)
      );
    },
    [form]
  );

  const setValue: UseFormReturn<TValues>['setValue'] = useCallback(
    (name, value, setValueOptions) => {
      rhfSetValue(name, value, {
        shouldDirty: true,
        shouldValidate: shouldValidateField(name),
        ...setValueOptions,
      });
    },
    [rhfSetValue, shouldValidateField]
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
      }
    },
    [rhfSetValue, clearErrors]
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
      let fieldStore = fieldStoresRef.current.get(name) as
        | FormFieldStore<PathValue<TValues, K>>
        | undefined;
      if (!fieldStore) {
        let cachedSnapshot: FormFieldSnapshot<PathValue<TValues, K>> | undefined;

        const getSnapshot = (): FormFieldSnapshot<PathValue<TValues, K>> => {
          const liveVal = form.getValues(name);
          const liveErr = form.getFieldState(name).error?.message;
          const resolvedDisabled = Boolean(
            formDisabledRef.current || isSubmittingRef.current
          );
          const resolvedHasError = Boolean(liveErr);

          if (
            cachedSnapshot &&
            Object.is(cachedSnapshot.value, liveVal) &&
            cachedSnapshot.error === liveErr &&
            cachedSnapshot.hasError === resolvedHasError &&
            cachedSnapshot.disabled === resolvedDisabled
          ) {
            return cachedSnapshot;
          }

          cachedSnapshot = {
            value: liveVal,
            error: liveErr,
            hasError: resolvedHasError,
            disabled: resolvedDisabled,
          };
          return cachedSnapshot;
        };

        fieldStore = {
          subscribe: (listener: () => void) => {
            let prevSnapshot = getSnapshot();
            const notifyIfChanged = () => {
              const nextSnapshot = getSnapshot();
              if (nextSnapshot !== prevSnapshot) {
                prevSnapshot = nextSnapshot;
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
      }
      return fieldStore;
    },
    [form]
  );

  const getValue = useCallback(
    <K extends Path<TValues>>(name: K): PathValue<TValues, K> => {
      return form.getValues(name);
    },
    [form]
  );

  const getField = useCallback(
    <K extends Path<TValues>>(
      name: K,
      fieldOptions?: GetFieldOptions<PathValue<TValues, K>>
    ): FormFieldBinding<PathValue<TValues, K>> => {
      const fieldMeta = schemaMeta[name];
      const isRequired =
        fieldOptions?.required !== undefined
          ? fieldOptions.required
          : (fieldMeta?.required ?? false);
      const maxLength =
        fieldOptions?.maxLength !== undefined
          ? fieldOptions.maxLength
          : fieldMeta?.maxLength;

      const fieldStore = getFieldStore(name);

      const handleChange = (
        valOrEvent:
          | PathValue<TValues, K>
          | React.ChangeEvent<
              HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
            >
      ) => {
        const nextValue = extractEventValue<PathValue<TValues, K>>(valOrEvent);

        if (fieldOptions?.onCustomChange) {
          const shouldValidate = shouldValidateField(name);
          rhfSetValue(name, nextValue, {
            shouldValidate: false,
            shouldDirty: true,
          });
          fieldOptions.onCustomChange(nextValue);
          if (shouldValidate) {
            void trigger(name);
          }
        } else {
          setValue(name, nextValue);
        }
      };

      const handleBlur = () => {
        touchedFieldsRef.current.add(name);
        void trigger(name);
      };

      return {
        name,
        fieldStore,
        onChange: handleChange,
        onBlur: handleBlur,
        required: isRequired,
        maxLength,
      };
    },
    [schemaMeta, getFieldStore, shouldValidateField, rhfSetValue, trigger, setValue]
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

        const submitHandler = form.handleSubmit(
          async (data) => {
            isSubmittingRef.current = true;
            setIsSubmitting(true);
            await Promise.resolve(onValid(data)).finally(() => {
              isSubmittingRef.current = false;
              setIsSubmitting(false);
            });
          },
          (validationErrors) => {
            scrollToFirstInvalidField(Object.keys(validationErrors), formRoot);
            if (onInvalid) {
              onInvalid(validationErrors);
            }
          }
        );

        await submitHandler(e);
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
    function useFieldValue<K extends Path<TValues>>(
      name: K
    ): PathValue<TValues, K> {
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
