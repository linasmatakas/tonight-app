import path from 'node:path';
import ts from 'typescript';
import {
  isBarrelFile,
  isBootstrapOrStyleFile,
  isTrackedGraphSource,
} from './sourceClassifier';

/**
 * Uses the native TypeScript Compiler API (`checker.getAliasedSymbol`) to unwrap
 * `#shared/*` path aliases and `index.ts` barrel re-exports directly to the
 * concrete `src/` or `server/` file that declares each imported symbol.
 */
export function resolveTsSymbolDependenciesBySourceFile(
  rootDir: string
): Map<string, Set<string>> {
  const configPath = path.join(rootDir, 'tsconfig.json');
  const readResult = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsedConfig = ts.parseJsonConfigFileContent(
    readResult.config,
    ts.sys,
    rootDir
  );

  const program = ts.createProgram({
    rootNames: parsedConfig.fileNames,
    options: parsedConfig.options,
  });
  const checker = program.getTypeChecker();
  const resolvedTargetsBySource = new Map<string, Set<string>>();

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
        isTrackedGraphSource(declFile) &&
        !isBarrelFile(declFile) &&
        !isBootstrapOrStyleFile(declFile)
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
      !isTrackedGraphSource(relSource) ||
      relSource.startsWith('src/stories/') ||
      isBarrelFile(relSource) ||
      isBootstrapOrStyleFile(relSource)
    ) {
      continue;
    }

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

  return resolvedTargetsBySource;
}
