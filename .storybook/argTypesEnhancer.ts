import type { ArgTypesEnhancer, StrictArgTypes, StrictInputType } from 'storybook/internal/types';
import uiArgTypesMeta from 'virtual:ui-argtypes-meta';
import { ENUM_BY_NAME } from '#storybook/helpers/enumRegistry';

const AUTO_WIRED_CATEGORY_LABEL = 'Auto-wired via ...form.getField()';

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

const enhancedArgTypesByStoryId = new Map<string, StrictArgTypes>();

export function getEnhancedArgTypes(storyId: string): StrictArgTypes | undefined {
  return enhancedArgTypesByStoryId.get(storyId);
}

export function getComponentDisplayName(component: unknown): string | undefined {
  if (typeof component === 'string') {
    return component || undefined;
  }
  if (typeof component === 'function') {
    const fn = component as { displayName?: string; name?: string };
    return fn.displayName || fn.name || undefined;
  }
  if (component && typeof component === 'object') {
    const obj = component as { displayName?: string; render?: { displayName?: string; name?: string } };
    return obj.displayName || obj.render?.displayName || obj.render?.name || undefined;
  }
  return undefined;
}

/**
 * Storybook ArgTypesEnhancer (compatible with Storybook 11 `docgenServer`):
 * - Uses `virtual:ui-argtypes-meta` (TypeScript compiler metadata) to inject strongly-typed
 *   Enum `control.labels` & union summaries, and `'Auto-wired via ...form.getField()'` grouping
 *   that Storybook's `mergeServiceArgTypes` merges on top of server docgen props.
 */
export const enhanceUiArgTypes: ArgTypesEnhancer = (context) => {
  const rawComponentName = getComponentDisplayName(context.component);
  const titleLeafName = context.title?.split('/').pop()?.trim();
  let componentName = rawComponentName;
  if (rawComponentName && uiArgTypesMeta[rawComponentName]) {
    componentName = rawComponentName;
  } else if (titleLeafName && uiArgTypesMeta[titleLeafName]) {
    componentName = titleLeafName;
  }
  const meta = componentName ? uiArgTypesMeta[componentName] : undefined;
  const isFormControl = Boolean(meta?.isFormControl || 'fieldStore' in context.argTypes);

  const enhanced: StrictArgTypes = {};
  const propNames = new Set<string>(Object.keys(context.argTypes));

  propNames.add('ref');
  propNames.add('key');
  if (isFormControl) {
    for (const prop of AUTO_WIRED_FORM_PROPS) {
      propNames.add(prop);
    }
    for (const prop of NON_INTERACTIVE_FORM_PROPS) {
      propNames.add(prop);
    }
  }
  if (meta) {
    for (const prop of Object.keys(meta.enumProps)) {
      propNames.add(prop);
    }
    for (const prop of meta.booleanProps) {
      propNames.add(prop);
    }
    for (const prop of meta.textProps) {
      propNames.add(prop);
    }
  }

  for (const propName of propNames) {
    const rawArgType = context.argTypes[propName];
    const argType: StrictInputType = rawArgType ? { ...rawArgType } : { name: propName };
    const existingTable = argType.table ?? {};
    const existingType = existingTable.type ?? {};
    const existingDefault = existingTable.defaultValue ?? {};

    if (propName === 'ref' || propName === 'key' || (isFormControl && propName === 'name')) {
      argType.table = { ...existingTable, disable: true };
      enhanced[propName] = argType;
      continue;
    }

    const categoryPatch =
      isFormControl && AUTO_WIRED_FORM_PROPS.has(propName) ? { category: AUTO_WIRED_CATEGORY_LABEL } : {};

    if (isFormControl && NON_INTERACTIVE_FORM_PROPS.has(propName)) {
      argType.control = false;
    }

    const cleanTypeSummary = (meta?.enumProps[propName] || existingType.summary || '')
      .replace(/\s*\|\s*undefined$/, '')
      .trim();
    const matchedEnum = ENUM_BY_NAME.get(cleanTypeSummary);

    if (matchedEnum) {
      const { entries } = matchedEnum;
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
          labels: Object.fromEntries(entries.map(([key, val]) => [val, `${cleanTypeSummary}.${key}`])),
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
      if (meta?.booleanProps.includes(propName)) {
        argType.control = { type: 'boolean' };
      } else if (meta?.textProps.includes(propName)) {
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

  enhancedArgTypesByStoryId.set(context.id, enhanced);
  return enhanced;
};
