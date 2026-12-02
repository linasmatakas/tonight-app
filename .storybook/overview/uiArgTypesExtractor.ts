import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const UI_COMPONENTS_DIR = 'src/ui';
const FORM_CONTROL_MARKER_PROP = 'fieldStore';

const BOOLEAN_UNION_SUMMARIES: ReadonlySet<string> = new Set(['string | boolean', 'boolean | string']);
const TEXT_UNION_SUMMARIES: ReadonlySet<string> = new Set([
  'string | number | readonly string[]',
  'string | number',
  'HTMLInputTypeAttribute',
  'ReactNode',
]);

export interface UiComponentArgTypesMeta {
  isFormControl: boolean;
  enumProps: Record<string, string>;
  booleanProps: string[];
  textProps: string[];
}

function collectTsxFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) {
    return results;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(fullPath));
    } else if (entry.name.endsWith('.tsx')) {
      results.push(fullPath);
    }
  }
  return results;
}

function resolveEnumTypeName(type: ts.Type): string | undefined {
  const nonNullable = type.getNonNullableType();
  const directSymbol = nonNullable.aliasSymbol ?? nonNullable.getSymbol();
  if (directSymbol && (directSymbol.flags & ts.SymbolFlags.Enum) !== 0) {
    return directSymbol.getName();
  }

  if (nonNullable.isUnion()) {
    const memberEnumNames = new Set<string>();
    for (const member of nonNullable.types) {
      const sym = member.getSymbol();
      const parent = (sym as (ts.Symbol & { parent?: ts.Symbol }) | undefined)?.parent;
      if (parent && (parent.flags & ts.SymbolFlags.Enum) !== 0) {
        memberEnumNames.add(parent.getName());
      } else {
        return undefined;
      }
    }
    if (memberEnumNames.size === 1) {
      return [...memberEnumNames][0];
    }
  }

  return undefined;
}

/**
 * Extracts component prop metadata (form-control status, enum prop mappings, and union control hints)
 * directly from `src/ui/**\/*.tsx` via the TypeScript compiler API so `argTypesEnhancers` stays
 * fully automatic under Storybook 11's `docgenServer`.
 */
export function buildUiArgTypesMeta(rootDir: string): Record<string, UiComponentArgTypesMeta> {
  const configPath = ts.findConfigFile(rootDir, ts.sys.fileExists, 'tsconfig.json');
  const parsed = configPath
    ? ts.parseJsonConfigFileContent(ts.readConfigFile(configPath, ts.sys.readFile).config, ts.sys, rootDir)
    : undefined;

  const uiDir = path.join(rootDir, UI_COMPONENTS_DIR);
  const uiFiles = collectTsxFiles(uiDir);
  const program = ts.createProgram({
    rootNames: uiFiles,
    options: parsed?.options ?? { jsx: ts.JsxEmit.ReactJSX, moduleResolution: ts.ModuleResolutionKind.Bundler },
  });
  const checker = program.getTypeChecker();
  const result: Record<string, UiComponentArgTypesMeta> = {};

  for (const filePath of uiFiles) {
    const sourceFile = program.getSourceFile(filePath);
    if (!sourceFile) {
      continue;
    }

    for (const stmt of sourceFile.statements) {
      if (!ts.isFunctionDeclaration(stmt) || !stmt.name) {
        continue;
      }
      const isExported = stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      const componentName = stmt.name.text;
      if (!isExported || !/^[A-Z]/.test(componentName)) {
        continue;
      }

      const firstParam = stmt.parameters[0];
      if (!firstParam) {
        continue;
      }

      const propsType = checker.getTypeAtLocation(firstParam);
      const enumProps: Record<string, string> = {};
      const booleanProps: string[] = [];
      const textProps: string[] = [];
      let isFormControl = false;

      for (const prop of propsType.getProperties()) {
        const propName = prop.getName();
        if (propName === FORM_CONTROL_MARKER_PROP) {
          isFormControl = true;
        }

        const decl = prop.valueDeclaration ?? prop.declarations?.[0];
        if (!decl) {
          continue;
        }
        const declFile = decl.getSourceFile().fileName.replace(/\\/g, '/');
        if (declFile.includes('/node_modules/')) {
          continue;
        }

        const propType = checker.getTypeOfSymbolAtLocation(prop, decl);
        const enumName = resolveEnumTypeName(propType);
        if (enumName) {
          enumProps[propName] = enumName;
          continue;
        }

        const summary = checker.typeToString(propType.getNonNullableType()).trim();
        if (BOOLEAN_UNION_SUMMARIES.has(summary)) {
          booleanProps.push(propName);
        } else if (TEXT_UNION_SUMMARIES.has(summary)) {
          textProps.push(propName);
        }
      }

      result[componentName] = {
        isFormControl,
        enumProps,
        booleanProps,
        textProps,
      };
    }
  }

  return result;
}
