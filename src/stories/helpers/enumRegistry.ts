import * as SharedTypes from '#shared/types';

export interface SharedEnumInfo {
  name: string;
  entries: [string, string][];
  signature: string;
}

export function getEnumSignature(values: readonly unknown[]): string {
  return values
    .map((v) => String(v))
    .sort()
    .join('|');
}

export const ALL_SHARED_ENUMS: SharedEnumInfo[] = [];
export const ENUM_BY_NAME = new Map<string, SharedEnumInfo>();
export const ENUM_BY_SIGNATURE = new Map<string, SharedEnumInfo>();
export const COLLIDING_ENUM_SIGNATURES = new Set<string>();

for (const [exportName, exportVal] of Object.entries(SharedTypes)) {
  if (
    /^[A-Z][a-zA-Z0-9]+$/.test(exportName) &&
    exportVal !== undefined &&
    typeof exportVal === 'object' &&
    !Array.isArray(exportVal)
  ) {
    const entries = Object.entries(exportVal as Record<string, unknown>).filter(
      (e): e is [string, string] => typeof e[1] === 'string'
    );
    if (entries.length > 0) {
      const signature = getEnumSignature(entries.map(([, val]) => val));
      const info: SharedEnumInfo = {
        name: exportName,
        entries,
        signature,
      };
      ALL_SHARED_ENUMS.push(info);
      ENUM_BY_NAME.set(exportName, info);
      if (ENUM_BY_SIGNATURE.has(signature)) {
        COLLIDING_ENUM_SIGNATURES.add(signature);
      } else {
        ENUM_BY_SIGNATURE.set(signature, info);
      }
    }
  }
}

export function resolveSharedEnum(
  values: readonly unknown[],
  hintPropName?: string
): SharedEnumInfo | undefined {
  const signature = getEnumSignature(values);
  if (COLLIDING_ENUM_SIGNATURES.has(signature)) {
    if (hintPropName) {
      const normalizedHint = hintPropName.toLowerCase();
      const matched = ALL_SHARED_ENUMS.find(
        (info) =>
          info.signature === signature &&
          info.name.toLowerCase().includes(normalizedHint)
      );
      if (matched) {
        return matched;
      }
    }
    return undefined;
  }
  return ENUM_BY_SIGNATURE.get(signature);
}
