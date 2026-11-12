import type { ArgTypesEnhancer } from 'storybook/internal/types';
import * as Enums from '#shared/types';

const enumRegistry = Enums as unknown as Record<string, Record<string, string>>;

const AUTO_WIRED_FORM_PROPS = new Set([
  'name',
  'fieldStore',
  'value',
  'onChange',
  'onBlur',
  'disabled',
  'labelOptional',
  'required',
  'maxLength',
  'error',
  'hasError',
  'id',
  'labelId',
  'hintId',
  'errorId',
  'aria-required',
  'aria-invalid',
  'aria-describedby',
  'aria-errormessage',
  'aria-labelledby',
  'currentLength',
  'labelAs',
  'labelVariant',
]);

const NON_INTERACTIVE_FORM_PROPS = new Set([
  'fieldStore',
  'onChange',
  'onBlur',
  'labelExtra',
  'labelId',
  'hintId',
  'errorId',
  'aria-required',
  'aria-invalid',
  'aria-describedby',
  'aria-errormessage',
  'aria-labelledby',
  'currentLength',
  'labelAs',
  'labelVariant',
]);

/**
 * Storybook ArgTypesEnhancer:
 * - Matches prop type summaries against `src/types` Enums to populate `control.labels` and enum union summaries.
 * - Automatically categorizes `FormFieldControlProps` under `'Auto-wired via ...form.getField()'` for form primitives.
 */
export const enhanceUiArgTypes: ArgTypesEnhancer = (context) => {
  const enhanced: Record<string, Record<string, unknown>> = {};
  const isFormControl = 'fieldStore' in context.argTypes;

  for (const [propName, rawArgType] of Object.entries(context.argTypes)) {
    const argType = { ...(rawArgType as Record<string, unknown>) };
    const existingTable = (argType.table as Record<string, unknown> | undefined) ?? {};
    const existingType =
      (existingTable.type as { summary?: string; detail?: string } | undefined) ?? {};
    const existingDefault =
      (existingTable.defaultValue as { summary?: string; detail?: string } | undefined) ?? {};

    if (propName === 'ref' || propName === 'key' || (isFormControl && propName === 'name')) {
      argType.table = { ...existingTable, disable: true };
      enhanced[propName] = argType;
      continue;
    }

    const categoryPatch =
      isFormControl && AUTO_WIRED_FORM_PROPS.has(propName)
        ? { category: 'Auto-wired via ...form.getField()' }
        : {};

    if (isFormControl && NON_INTERACTIVE_FORM_PROPS.has(propName)) {
      argType.control = false;
    }

    const cleanTypeSummary = (existingType.summary || '').replace(/\s*\|\s*undefined$/, '').trim();
    const matchedEnum = enumRegistry[cleanTypeSummary];

    if (matchedEnum && typeof matchedEnum === 'object') {
      const entries = Object.entries(matchedEnum);
      const memberSummary = entries.map(([key]) => `${cleanTypeSummary}.${key}`).join(' | ');

      let resolvedDefaultSummary = existingDefault.summary;
      if (resolvedDefaultSummary) {
        const cleanedDefault = resolvedDefaultSummary.replace(/^['"]|['"]$/g, '');
        if (!cleanedDefault.startsWith(`${cleanTypeSummary}.`)) {
          const matchedEntry = entries.find(([, val]) => val === cleanedDefault);
          if (matchedEntry) {
            resolvedDefaultSummary = `${cleanTypeSummary}.${matchedEntry[0]}`;
          }
        }
      }

      argType.table = {
        ...existingTable,
        ...categoryPatch,
        type: { summary: memberSummary },
        ...(resolvedDefaultSummary ? { defaultValue: { summary: resolvedDefaultSummary } } : {}),
      };

      if (argType.control !== false) {
        argType.options = entries.map(([, val]) => val);
        argType.control = {
          type: 'select',
          labels: Object.fromEntries(
            entries.map(([key, val]) => [val, `${cleanTypeSummary}.${key}`])
          ),
        };
      }

      enhanced[propName] = argType;
      continue;
    }

    const isClassNameOrEmpty =
      propName === 'className' ||
      existingDefault.summary === '""' ||
      existingDefault.summary === "''" ||
      argType.defaultValue === '';

    if (argType.control === undefined) {
      if (cleanTypeSummary === 'string | boolean' || cleanTypeSummary === 'boolean | string') {
        argType.control = { type: 'boolean' };
      } else if (
        cleanTypeSummary === 'string | number | readonly string[]' ||
        cleanTypeSummary === 'string | number' ||
        cleanTypeSummary === 'HTMLInputTypeAttribute' ||
        cleanTypeSummary === 'ReactNode'
      ) {
        argType.control = { type: 'text' };
      }
    }

    const updatedTable = {
      ...existingTable,
      ...categoryPatch,
    };

    if (isClassNameOrEmpty) {
      delete updatedTable.defaultValue;
      delete argType.defaultValue;
      updatedTable.defaultValue = undefined;
      argType.defaultValue = undefined;
    }

    argType.table = updatedTable;

    enhanced[propName] = argType;
  }

  return enhanced;
};

