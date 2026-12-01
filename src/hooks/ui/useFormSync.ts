import { useEffect, useRef } from 'react';
import type { FieldValues, Path, PathValue } from 'react-hook-form';
import type { UseAppFormReturn, UseFormSyncOptions } from '#shared/types';

/**
 * Light helper hook that reconciles external values (e.g. mapped URL query params)
 * into a `useAppForm` instance whenever external fields transition, without marking
 * fields dirty or triggering user `onValuesChange` emissions.
 */
export function useFormSync<TValues extends FieldValues>(
  form: Pick<UseAppFormReturn<TValues>, 'getValue' | 'setValue'>,
  externalValues: Partial<TValues>,
  options?: UseFormSyncOptions<TValues>,
): void {
  const prevExternalRef = useRef<Partial<TValues>>({ ...externalValues });
  const isEqualRef = useRef(options?.isEqual);
  isEqualRef.current = options?.isEqual;

  useEffect(() => {
    const prevExternal = prevExternalRef.current;
    const keys = Object.keys(externalValues) as Path<TValues>[];

    for (const key of keys) {
      const nextVal = externalValues[key as keyof TValues];
      if (Object.is(prevExternal[key as keyof TValues], nextVal)) {
        continue;
      }

      const liveVal = form.getValue(key);
      const compare = isEqualRef.current?.[key];
      const matchesLive = compare
        ? compare(liveVal, nextVal as PathValue<TValues, typeof key>)
        : Object.is(liveVal, nextVal);

      if (!matchesLive) {
        form.setValue(key, nextVal as PathValue<TValues, typeof key>, {
          shouldDirty: false,
        });
      }
    }

    prevExternalRef.current = { ...prevExternal, ...externalValues };
  }, [form, externalValues]);
}
