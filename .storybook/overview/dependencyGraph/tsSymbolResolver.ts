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

export interface TsGraphContext {
  resolvedTargetsBySource: Map<string, Set<string>>;
  sourceLinesByFile: Map<string, number>;
}

/**
 * Creates one shared TypeScript `ts.Program` to both unwrap `#shared/*` aliases
 * and `index.ts` barrel re-exports to concrete declaration files and collect
 * accurate line counts without extra disk reads.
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

  const trackedRootNames = parsedConfig.fileNames.filter((absPath) => {
    const relPath = path.relative(rootDir, absPath).replace(/\\/g, '/');
    return isTrackedGraphSource(relPath, config);
  });

  const program = ts.createProgram({
    rootNames: trackedRootNames,
    options: {
      ...parsedConfig.options,
      noLib: true,
      types: [],
    },
  });
  const checker = program.getTypeChecker();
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

    const declarations =
      targetSym.getDeclarations() ?? sym.getDeclarations() ?? [];

    for (const decl of declarations) {
      const declFile = path
        .relative(rootDir, decl.getSourceFile().fileName)
        .replace(/\\/g, '/');
      if (
        isTrackedGraphSource(declFile, config) &&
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
    if (
      !isTrackedGraphSource(relSource, config) ||
      isBarrelFile(relSource, config) ||
      isBootstrapOrStyleFile(relSource, config)
    ) {
      continue;
    }

    const trimmed = sourceFile.text.trimEnd();
    sourceLinesByFile.set(
      relSource,
      trimmed ? trimmed.split(/\r?\n/).length : 0
    );

    const targets = new Set<string>();

    ts.forEachChild(sourceFile, (node) => {
      if (!ts.isImportDeclaration(node) || !node.importClause) {
        return;
      }
      const { name, namedBindings } = node.importClause;
      if (name) {
        recordSymbolTarget(targets, name);
      }
      if (!namedBindings) {
        return;
      }
      if (ts.isNamespaceImport(namedBindings)) {
        recordSymbolTarget(targets, namedBindings.name);
      } else if (ts.isNamedImports(namedBindings)) {
        for (const element of namedBindings.elements) {
          recordSymbolTarget(targets, element.name);
        }
      }
    });

    resolvedTargetsBySource.set(relSource, targets);
  }

  return { resolvedTargetsBySource, sourceLinesByFile };
}
