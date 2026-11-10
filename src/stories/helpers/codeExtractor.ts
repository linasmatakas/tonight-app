/// <reference types="vite/client" />
import type { StoryArgTypes } from './types';

const RAW_STORY_SOURCES = import.meta.glob<string>(
  '../{presentation,forms,overlays}/*.stories.tsx',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  }
);

const SNIPPET_BOX_REGEX = /<SnippetBox[^>]*>([\s\S]*?)<\/SnippetBox>/;

const FORM_CONTROL_TAG_REGEX =
  /(?=<(?:InputField|Select|Autocomplete|SegmentedControl|SelectableGroup|Toggle)\b)/;

const AUTO_WIRED_GET_FIELD_LINE_REGEX =
  /\n\s*(?:name|value|required|maxLength|onChange|onBlur)(?:=(?:"[^"]*"|'[^']*'|\{[^}]*\}))?(?=\s*\n|\s*\/>)/g;

const AUTO_WIRED_GET_FIELD_INLINE_REGEX =
  /\s+(?:name|value|required|maxLength|onChange|onBlur)(?:=(?:"[^"]*"|'[^']*'|\{[^}]*\}))?(?=\s|\/>)/g;

const NEXT_VARIANT_BOUNDARY_REGEX = /\n\s*\{\s*\n\s*title:\s*['"`]/;

/**
 * Replaces auto-wired form field attributes (`name`, `value`, `required`, `maxLength`, `onChange`, `onBlur`)
 * with `{...form.getField('<name>')}` on form control JSX tags.
 */
export function formatFormFieldSnippet(source: string, fallbackFieldName = 'field'): string {
  return source
    .split(FORM_CONTROL_TAG_REGEX)
    .map((segment) => {
      if (
        !/^<(?:InputField|Select|Autocomplete|SegmentedControl|SelectableGroup|Toggle)\b/.test(
          segment
        )
      ) {
        return segment;
      }
      const nameMatch = segment.match(/\bname=["']([^"']+)["']/);
      const fieldName = nameMatch?.[1] ?? fallbackFieldName;
      if (!fieldName) {
        return segment;
      }

      const cleaned = segment
        .replace(AUTO_WIRED_GET_FIELD_LINE_REGEX, '')
        .replace(AUTO_WIRED_GET_FIELD_INLINE_REGEX, '');

      if (/^<[A-Z]\w*\n(\s+)/.test(cleaned)) {
        return cleaned.replace(
          /^(<[A-Z]\w*)\n(\s+)/,
          `$1\n$2{...form.getField('${fieldName}')}\n$2`
        );
      }
      return cleaned.replace(/^(<[A-Z]\w*)(\s+|\s*\/>)/, `$1 {...form.getField('${fieldName}')}$2`);
    })
    .join('');
}

/**
 * Extracts the inner JSX inside `<SnippetBox>...</SnippetBox>` for a `DocVariantItem`
 * from the raw `.stories.tsx` source.
 */
export function extractVariantCode(variantTitle: string): string | undefined {
  for (const rawSource of Object.values(RAW_STORY_SOURCES)) {
    const titleIdx = rawSource.indexOf(variantTitle);
    if (titleIdx === -1) {
      continue;
    }

    const afterTitle = rawSource.slice(titleIdx + variantTitle.length);
    const nextBoundaryMatch = NEXT_VARIANT_BOUNDARY_REGEX.exec(afterTitle);
    const variantBlock = nextBoundaryMatch
      ? afterTitle.slice(0, nextBoundaryMatch.index)
      : afterTitle;

    const helperMatch = variantBlock.match(/render:\s*\(\)\s*=>\s*<([A-Z]\w+)\s*\/>/);
    const targetBlock = helperMatch
      ? rawSource.slice(rawSource.indexOf(`const ${helperMatch[1]}`))
      : variantBlock;

    const match = targetBlock.match(SNIPPET_BOX_REGEX);
    if (match?.[1]) {
      const normalized = match[1].replace(/Interactive(\w+)Preview/g, '$1');
      return formatFormFieldSnippet(normalized);
    }
  }
  return undefined;
}

/**
 * Replaces raw string attribute values in Storybook's `SNIPPET_RENDERED` JSX output
 * with strongly-typed Enum identifiers from `context.argTypes[prop].control.labels`,
 * and injects `{...form.getField('<name>')}` for form field controls.
 */
export function applyEnumLabels(source: string, argTypes?: StoryArgTypes): string {
  if (!source || !argTypes) {
    return source;
  }
  const withEnums = source.replace(/(\w+)=["']([^"']+)["']/g, (match, prop, val) => {
    const ctrl = argTypes[prop]?.control;
    const enumLabel = typeof ctrl === 'object' ? ctrl.labels?.[val] : undefined;
    return enumLabel ? `${prop}={${enumLabel}}` : match;
  });
  return 'fieldStore' in argTypes
    ? formatFormFieldSnippet(withEnums, 'field')
    : withEnums;
}
