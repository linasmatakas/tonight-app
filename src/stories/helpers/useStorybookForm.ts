import { useEffect, useMemo } from 'react';
import { z } from 'zod';
import { useAppForm } from '#shared/hooks/ui';
import type { UseAppFormOptions } from '#shared/types';
import type { StorybookFormControlArgs, UseStorybookFormOptions, UseStorybookFormReturn } from './types';

/**
 * Shared single-field Storybook form harness built on `useAppForm`.
 * Preserves production `FormFieldStore` render isolation (`useSyncExternalStore`),
 * schema-driven `required` / `maxLength` metadata, and live Storybook Controls `value` syncing
 * under a standardized `'field'` key (`form.getField('field')`).
 */
export function useStorybookForm<TProps extends StorybookFormControlArgs<unknown>>(
  props: TProps,
  options: UseStorybookFormOptions<boolean> & { isBoolean: true },
): UseStorybookFormReturn<TProps, boolean>;
export function useStorybookForm<TProps extends StorybookFormControlArgs<unknown>>(
  props: TProps,
  options?: UseStorybookFormOptions<string>,
): UseStorybookFormReturn<TProps, string>;
export function useStorybookForm<TProps extends StorybookFormControlArgs<unknown>>(
  props: TProps,
  options?: UseStorybookFormOptions<string | boolean>,
): UseStorybookFormReturn<TProps, string> | UseStorybookFormReturn<TProps, boolean> {
  const { value, onChange: _onChange, onBlur: _onBlur, name: _name, fieldStore: _fieldStore, ...controlProps } = props;

  const isBooleanField =
    options?.isBoolean ?? (typeof value === 'boolean' || typeof options?.defaultValue === 'boolean');

  const required = Boolean(controlProps.required);
  const maxLength = controlProps.maxLength;
  const requiredMessage = options?.requiredMessage ?? 'This field is required.';
  const maxLengthMessage = options?.maxLengthMessage;

  const schema = useMemo(() => {
    if (isBooleanField) {
      return z.object({ field: z.boolean() });
    }

    let rule = z.string({ error: requiredMessage });
    if (required) {
      rule = rule.min(1, requiredMessage);
    }
    if (maxLength !== undefined) {
      const msg = maxLengthMessage ? maxLengthMessage(maxLength) : `Cannot exceed ${maxLength} characters.`;
      rule = rule.max(maxLength, msg);
    }

    return z.object({
      field: required ? rule : rule.optional(),
    });
  }, [isBooleanField, required, maxLength, requiredMessage, maxLengthMessage]);

  let resolvedValue: boolean | string | undefined;
  if (isBooleanField) {
    resolvedValue = Boolean(value ?? options?.defaultValue ?? false);
  } else if (value !== undefined) {
    resolvedValue = String(value);
  } else {
    resolvedValue = options?.defaultValue as string | undefined;
  }

  const form = useAppForm<{ field: string }>({
    schema: schema as unknown as UseAppFormOptions<{ field: string }>['schema'],
    defaultValues: {
      field: resolvedValue as string,
    } as UseAppFormOptions<{ field: string }>['defaultValues'],
  });

  useEffect(() => {
    form.setValue('field', resolvedValue as string);
  }, [resolvedValue, form]);

  const field = form.getField('field');

  return {
    form,
    field,
    controlProps: controlProps as Omit<TProps, 'value' | 'onChange' | 'onBlur' | 'name' | 'fieldStore'>,
  } as UseStorybookFormReturn<TProps, string> | UseStorybookFormReturn<TProps, boolean>;
}
