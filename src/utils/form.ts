import type { FieldValues, Path } from 'react-hook-form';
import type { z } from 'zod';
import {
  type FormChangeEventLike,
  type SchemaFieldMeta,
} from '#shared/types';

interface JsonSchemaProperty {
  type?: string;
  maxLength?: number;
  const?: unknown;
  anyOf?: JsonSchemaProperty[];
}

interface JsonSchemaObject {
  properties?: Record<string, JsonSchemaProperty>;
  required?: string[];
}

/**
 * Derives field requirements and length constraints directly from a typed Zod schema
 * using Zod v4's native `toJSONSchema()` generator.
 */
export function extractSchemaMetadata<TSchema extends z.ZodType<FieldValues>>(
  schema: TSchema
): Partial<Record<Path<z.output<TSchema>>, SchemaFieldMeta>> {
  type TValues = z.output<TSchema>;
  const json = schema.toJSONSchema({ unrepresentable: 'any' }) as JsonSchemaObject;
  const properties = json.properties ?? {};
  const requiredFields = new Set(json.required ?? []);
  const meta: Partial<Record<Path<TValues>, SchemaFieldMeta>> = {};

  for (const [key, prop] of Object.entries(properties)) {
    const branchMaxLength = prop.anyOf?.find((item) => item.maxLength !== undefined)?.maxLength;
    const allowsEmptyLiteral = Boolean(prop.anyOf?.some((item) => item.const === ''));
    meta[key as Path<TValues>] = {
      required: requiredFields.has(key) && !allowsEmptyLiteral,
      maxLength: prop.maxLength ?? branchMaxLength,
    };
  }

  return meta;
}

/**
 * Normalizes a direct value or DOM/synthetic input change event into the underlying field value.
 */
export function extractEventValue<TValue>(
  valOrEvent: TValue | FormChangeEventLike
): TValue {
  if (
    valOrEvent &&
    typeof valOrEvent === 'object' &&
    'target' in valOrEvent &&
    valOrEvent.target &&
    typeof valOrEvent.target.value !== 'undefined'
  ) {
    const target = valOrEvent.target;
    const extracted = target.type === 'checkbox' ? target.checked : target.value;
    return extracted as TValue;
  }
  return valOrEvent as TValue;
}

