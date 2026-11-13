import { z } from 'zod';
import {
  RequestFieldSource,
  TypeModelKind,
  TypeModelRelationTier,
  type ExpandedTypeModel,
  type TsPropertyField,
} from '#storybook/overview/apiContractsTypes';

interface JsonSchemaNode {
  title?: string;
  type?: string | string[];
  enum?: unknown[];
  anyOf?: JsonSchemaNode[];
  oneOf?: JsonSchemaNode[];
  items?: JsonSchemaNode;
  properties?: Record<string, JsonSchemaNode>;
  required?: string[];
  additionalProperties?: boolean | JsonSchemaNode;
}

export interface SharedEnumDescriptor {
  name: string;
  entries: ReadonlyArray<readonly [string, string | number]>;
}

export type SharedEnumResolver = (
  enumValues: readonly unknown[],
  propertyHint?: string
) => SharedEnumDescriptor | undefined;

export interface ZodSchemaNamingIndex {
  getSchemaName: (schema: unknown) => string | undefined;
  getModelName: (schema: unknown) => string | undefined;
}

export function buildZodSchemaNamingIndex(
  schemasModule: Record<string, unknown>
): ZodSchemaNamingIndex {
  const schemaNames = new Map<unknown, string>();
  const modelNames = new Map<unknown, string>();

  for (const [exportName, exported] of Object.entries(schemasModule)) {
    const stripped = exportName.replace(/Schema$/, '');
    schemaNames.set(exported, exportName);
    modelNames.set(exported, stripped.charAt(0).toUpperCase() + stripped.slice(1));
  }

  return {
    getSchemaName: (schema) => schemaNames.get(schema),
    getModelName: (schema) => modelNames.get(schema),
  };
}

function toPascalModelName(propName: string, isArrayItem = false): string {
  const base = propName
    .replace(/[-_](\w)/g, (_, c: string) => c.toUpperCase())
    .replace(/^\w/, (c) => c.toUpperCase());
  return isArrayItem ? `${base}Item` : base;
}

function fieldsKey(fields: TsPropertyField[]): string {
  return fields.map((f) => `${f.name}:${f.tsType}:${f.optional ? 1 : 0}`).join('|');
}

function registerNestedModel(
  models: Map<string, ExpandedTypeModel>,
  candidateName: string,
  kind: TypeModelKind,
  isDirect: boolean,
  parentName: string | undefined,
  buildFields: () => TsPropertyField[]
): string {
  const tier =
    kind === TypeModelKind.INTERFACE
      ? isDirect
        ? TypeModelRelationTier.DIRECT_INTERFACE
        : TypeModelRelationTier.SECONDARY_INTERFACE
      : isDirect
        ? TypeModelRelationTier.DIRECT_ENUM
        : TypeModelRelationTier.SECONDARY_ENUM;

  const builtFields = buildFields();
  const sig = fieldsKey(builtFields);

  const upsert = (name: string): string => {
    const existing = models.get(name);
    if (existing) {
      if (existing.kind === kind && fieldsKey(existing.fields) === sig) {
        if (isDirect && !existing.isDirect) {
          existing.isDirect = true;
          existing.tier = tier;
        }
        return name;
      }
      return '';
    }
    models.set(name, { name, kind, isDirect, tier, fields: builtFields });
    return name;
  };

  if (upsert(candidateName)) {
    return candidateName;
  }

  const prefixed = parentName ? `${parentName}${candidateName}` : `${candidateName}Model`;
  if (upsert(prefixed)) {
    return prefixed;
  }

  let suffix = 2;
  while (!upsert(`${candidateName}${suffix}`)) {
    suffix++;
  }
  return `${candidateName}${suffix}`;
}

function formatJsonSchemaType(
  node: JsonSchemaNode | undefined,
  propName: string,
  models: Map<string, ExpandedTypeModel>,
  isDirect: boolean,
  resolveEnum: SharedEnumResolver,
  parentName?: string
): string {
  if (!node) {
    return 'unknown';
  }
  if (Array.isArray(node.enum) && node.enum.length > 0) {
    const matchedEnum = resolveEnum(node.enum, propName);
    if (matchedEnum) {
      return registerNestedModel(
        models,
        matchedEnum.name,
        TypeModelKind.ENUM,
        isDirect,
        parentName,
        () =>
          matchedEnum.entries.map(([key, val]) => ({
            name: key,
            tsType: JSON.stringify(val),
            optional: false,
          }))
      );
    }
    return node.enum.map((v) => JSON.stringify(v)).join(' | ');
  }
  const unionList = node.anyOf ?? node.oneOf;
  if (Array.isArray(unionList) && unionList.length > 0) {
    return unionList
      .map((m) => formatJsonSchemaType(m, propName, models, isDirect, resolveEnum, parentName))
      .filter((t, i, arr) => arr.indexOf(t) === i)
      .join(' | ');
  }
  if (node.type === 'array') {
    const items = node.items;
    if (items?.properties) {
      const name = items.title || toPascalModelName(propName, true);
      return `${registerNestedModel(models, name, TypeModelKind.INTERFACE, isDirect, parentName, () =>
        extractObjectNodeFields(items, models, false, resolveEnum, undefined, name)
      )}[]`;
    }
    return `${formatJsonSchemaType(items, propName, models, isDirect, resolveEnum, parentName)}[]`;
  }
  if (node.type === 'object' && node.properties) {
    const name = node.title || toPascalModelName(propName, false);
    return registerNestedModel(models, name, TypeModelKind.INTERFACE, isDirect, parentName, () =>
      extractObjectNodeFields(node, models, false, resolveEnum, undefined, name)
    );
  }
  if (
    node.type === 'object' &&
    node.additionalProperties &&
    typeof node.additionalProperties === 'object'
  ) {
    return `Record<string, ${formatJsonSchemaType(node.additionalProperties, propName, models, isDirect, resolveEnum, parentName)}>`;
  }
  if (Array.isArray(node.type)) {
    return node.type.map((t) => (t === 'integer' ? 'number' : t)).join(' | ');
  }
  return node.type === 'integer' ? 'number' : (node.type ?? 'unknown');
}

function extractObjectNodeFields(
  node: JsonSchemaNode,
  models: Map<string, ExpandedTypeModel>,
  isDirect: boolean,
  resolveEnum: SharedEnumResolver,
  source?: RequestFieldSource,
  parentName?: string
): TsPropertyField[] {
  const required = new Set(node.required ?? []);
  return Object.entries(node.properties ?? {}).map(([name, prop]) => ({
    name,
    tsType: formatJsonSchemaType(prop, name, models, isDirect, resolveEnum, parentName),
    optional: !required.has(name),
    source,
  }));
}

/**
 * Converts a Zod schema into property fields while collecting referenced nested models.
 */
export function extractZodFields(
  schema: z.ZodType | undefined,
  models: Map<string, ExpandedTypeModel>,
  isDirect: boolean,
  namingIndex: ZodSchemaNamingIndex,
  resolveEnum: SharedEnumResolver,
  source?: RequestFieldSource
): TsPropertyField[] {
  if (!schema) {
    return [];
  }
  const jsonSchema = z.toJSONSchema(schema, {
    unrepresentable: 'any',
    override: (ctx) => {
      const jsonNode = ctx.jsonSchema as JsonSchemaNode;
      if (ctx.zodSchema instanceof z.ZodDate || ctx.zodSchema.constructor?.name === 'ZodDate') {
        jsonNode.type = 'Date';
      } else if ((ctx.zodSchema as unknown) !== schema) {
        const modelName = namingIndex.getModelName(ctx.zodSchema);
        if (modelName) {
          jsonNode.title = modelName;
        }
      }
    },
  }) as JsonSchemaNode;

  return extractObjectNodeFields(jsonSchema, models, isDirect, resolveEnum, source);
}
