import path from 'node:path';
import ts from 'typescript';
import type {
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import {
  isBarrelFile,
  isBootstrapOrStyleFile,
  isTrackedGraphSource,
} from './sourceClassifier';
import type { DependencyGraphConfig } from './types';

export interface TsResolvedDependency {
  resolved: string;
  dynamic: boolean;
}

export interface TsModuleEntry {
  source: string;
  dependencies: TsResolvedDependency[];
}

export interface TsGraphContext {
  modulesBySource: Map<string, TsModuleEntry>;
  resolvedTargetsBySource: Map<string, Set<string>>;
  sourceLinesByFile: Map<string, number>;
}

/**
 * Creates one shared TypeScript `ts.Program` to collect all tracked modules,
 * direct static/dynamic dependencies, unwrapped barrel symbol targets, and
 * accurate line counts in a single pass.
 */
export function buildTsGraphContext(
  rootDir: string,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): TsGraphContext {
  const configPath = path.join(rootDir, 'tsconfig.json');
  const readResult = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsedConfig = ts.parseJsonConfigFileContent(
    readResult.config,
    ts.sys,
    rootDir
  );

  const excludeRegexes = (config.cruiseOptions.exclude ?? []).map(
    (pattern) => new RegExp(pattern)
  );
  const isIncludedSource = (relPath: string): boolean =>
    isTrackedGraphSource(relPath, config) &&
    !excludeRegexes.some((rx) => rx.test(relPath));

  const trackedRootNames = parsedConfig.fileNames.filter((absPath) => {
    const relPath = path.relative(rootDir, absPath).replace(/\\/g, '/');
    return isIncludedSource(relPath);
  });

  const options: ts.CompilerOptions = {
    ...parsedConfig.options,
    noLib: true,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const resolvedByContainingAndSpec = new Map<string, string>();

  host.resolveModuleNameLiterals = (moduleLiterals, containingFile) => {
    const relContaining = path
      .relative(rootDir, containingFile)
      .replace(/\\/g, '/');

    return moduleLiterals.map((lit) => {
      const name = lit.text;
      if (name.startsWith('.') && name.endsWith('.css')) {
        const relCss = path.posix.normalize(
          path.posix.join(path.posix.dirname(relContaining), name)
        );
        if (
          isIncludedSource(relCss) &&
          ts.sys.fileExists(path.join(rootDir, relCss))
        ) {
          resolvedByContainingAndSpec.set(`${relContaining}\0${name}`, relCss);
        }
        return { resolvedModule: undefined };
      }

      if (
        !name.startsWith('.') &&
        !name.startsWith('#') &&
        !name.startsWith('@/')
      ) {
        return { resolvedModule: undefined };
      }

      const resolved = ts.resolveModuleName(
        name,
        containingFile,
        options,
        host
      );
      if (resolved.resolvedModule?.resolvedFileName) {
        const relTarget = path
          .relative(rootDir, resolved.resolvedModule.resolvedFileName)
          .replace(/\\/g, '/');
        if (isIncludedSource(relTarget)) {
          resolvedByContainingAndSpec.set(
            `${relContaining}\0${name}`,
            relTarget
          );
        }
      }
      return resolved;
    });
  };

  const program = ts.createProgram({
    rootNames: trackedRootNames,
    options,
    host,
  });
  const checker = program.getTypeChecker();
  const modulesBySource = new Map<string, TsModuleEntry>();
  const resolvedTargetsBySource = new Map<string, Set<string>>();
  const sourceLinesByFile = new Map<string, number>();

  const recordSymbolTarget = (
    targets: Set<string>,
    identifierNode: ts.Node
  ) => {
    const sym = checker.getSymbolAtLocation(identifierNode);
    if (!sym) {
      return;
    }
    const targetSym =
      (sym.flags & ts.SymbolFlags.Alias) !== 0
        ? checker.getAliasedSymbol(sym)
        : sym;
    if (targetSym === sym) {
      return;
    }

    const declarations = targetSym.getDeclarations() ?? [];

    for (const decl of declarations) {
      if (decl.getSourceFile() === identifierNode.getSourceFile()) {
        continue;
      }
      const declFile = path
        .relative(rootDir, decl.getSourceFile().fileName)
        .replace(/\\/g, '/');
      if (
        isIncludedSource(declFile) &&
        !isBarrelFile(declFile, config) &&
        !isBootstrapOrStyleFile(declFile, config)
      ) {
        targets.add(declFile);
      }
    }
  };

  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.isDeclarationFile) {
      continue;
    }
    const relSource = path
      .relative(rootDir, sourceFile.fileName)
      .replace(/\\/g, '/');
    if (!isIncludedSource(relSource)) {
      continue;
    }

    const depMap = new Map<string, boolean>();
    const addModuleSpecifier = (specifier: string, isDynamic: boolean) => {
      let resolved = resolvedByContainingAndSpec.get(
        `${relSource}\0${specifier}`
      );
      if (!resolved && specifier.startsWith('.') && specifier.endsWith('.css')) {
        const relCss = path.posix.normalize(
          path.posix.join(path.posix.dirname(relSource), specifier)
        );
        if (
          isIncludedSource(relCss) &&
          ts.sys.fileExists(path.join(rootDir, relCss))
        ) {
          resolved = relCss;
        }
      }
      if (!resolved || resolved === relSource) {
        return;
      }
      depMap.set(resolved, (depMap.get(resolved) ?? false) || isDynamic);
      if (resolved.endsWith('.css') && !modulesBySource.has(resolved)) {
        modulesBySource.set(resolved, {
          source: resolved,
          dependencies: [],
        });
      }
    };

    const isGraphedSource =
      !isBarrelFile(relSource, config) &&
      !isBootstrapOrStyleFile(relSource, config);
    const targets = new Set<string>();

    if (isGraphedSource) {
      const trimmed = sourceFile.text.trimEnd();
      sourceLinesByFile.set(
        relSource,
        trimmed ? trimmed.split(/\r?\n/).length : 0
      );
    }

    ts.forEachChild(sourceFile, (node) => {
      if (ts.isImportDeclaration(node)) {
        if (
          node.moduleSpecifier &&
          ts.isStringLiteralLike(node.moduleSpecifier)
        ) {
          addModuleSpecifier(node.moduleSpecifier.text, false);
        }
        if (isGraphedSource && node.importClause) {
          const { name, namedBindings } = node.importClause;
          if (name) {
            recordSymbolTarget(targets, name);
          }
          if (namedBindings) {
            if (ts.isNamespaceImport(namedBindings)) {
              recordSymbolTarget(targets, namedBindings.name);
            } else if (ts.isNamedImports(namedBindings)) {
              for (const element of namedBindings.elements) {
                recordSymbolTarget(targets, element.name);
              }
            }
          }
        }
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteralLike(node.moduleSpecifier)
      ) {
        addModuleSpecifier(node.moduleSpecifier.text, false);
      }
    });

    if (sourceFile.text.includes('import(')) {
      const visitDynamicImports = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          node.expression.kind === ts.SyntaxKind.ImportKeyword &&
          node.arguments.length > 0 &&
          ts.isStringLiteralLike(node.arguments[0]!)
        ) {
          addModuleSpecifier(node.arguments[0]!.text, true);
        }
        ts.forEachChild(node, visitDynamicImports);
      };
      ts.forEachChild(sourceFile, visitDynamicImports);
    }

    modulesBySource.set(relSource, {
      source: relSource,
      dependencies: Array.from(depMap.entries()).map(([resolved, dynamic]) => ({
        resolved,
        dynamic,
      })),
    });

    if (isGraphedSource) {
      resolvedTargetsBySource.set(relSource, targets);
    }
  }

  return { modulesBySource, resolvedTargetsBySource, sourceLinesByFile };
}
