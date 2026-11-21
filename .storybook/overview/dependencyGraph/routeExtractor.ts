import path from 'node:path';
import ts from 'typescript';
import { RoutePresentation } from '#storybook/overview/dependencyGraphTypes';

export interface RawExtractedRoute {
  readonly fullPath: string;
  readonly parentPath?: string;
  readonly componentName: string;
  readonly componentFile: string;
  readonly componentFilePath: string;
  readonly isLazy: boolean;
  readonly presentation: RoutePresentation;
  readonly searchParamKeys?: readonly string[];
}

interface ParsedRoute {
  readonly varName?: string;
  readonly path?: string;
  readonly parentVarName?: string;
  readonly componentName?: string;
  readonly componentFilePath?: string;
  readonly isLazy: boolean;
  readonly searchParamKeys?: readonly string[];
}

const toPosixRel = (rootDir: string, filePath: string): string =>
  path.relative(rootDir, filePath).replace(/\\/g, '/');

const resolveAliasedSymbol = (
  checker: ts.TypeChecker,
  node: ts.Node
): ts.Symbol | undefined => {
  const sym = checker.getSymbolAtLocation(node);
  return sym && (sym.flags & ts.SymbolFlags.Alias) !== 0
    ? checker.getAliasedSymbol(sym)
    : sym;
};

const resolveStringLiteral = (
  checker: ts.TypeChecker,
  expr: ts.Expression | undefined
): string | undefined => {
  if (!expr) {
    return undefined;
  }
  const type = checker.getTypeAtLocation(expr);
  return type.isStringLiteral() ? type.value : undefined;
};

const getProp = (
  obj: ts.ObjectLiteralExpression,
  name: string
): ts.Expression | undefined => {
  for (const prop of obj.properties) {
    if (
      ts.isPropertyAssignment(prop) &&
      ts.isIdentifier(prop.name) &&
      prop.name.text === name
    ) {
      return prop.initializer;
    }
  }
  return undefined;
};

const getReturnedIdentifier = (
  expr: ts.Expression | undefined
): string | undefined => {
  if (!expr || (!ts.isArrowFunction(expr) && !ts.isFunctionExpression(expr))) {
    return undefined;
  }
  if (ts.isIdentifier(expr.body)) {
    return expr.body.text;
  }
  if (ts.isBlock(expr.body)) {
    for (const stmt of expr.body.statements) {
      if (
        ts.isReturnStatement(stmt) &&
        stmt.expression &&
        ts.isIdentifier(stmt.expression)
      ) {
        return stmt.expression.text;
      }
    }
  }
  return undefined;
};

const findDynamicImportSpecifier = (
  expr: ts.Expression
): string | undefined => {
  let spec: string | undefined;
  const visit = (node: ts.Node) => {
    if (spec) {
      return;
    }
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      spec = node.arguments[0].text;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(expr);
  return spec;
};

const extractSearchParamKeys = (
  checker: ts.TypeChecker,
  expr: ts.Expression | undefined
): readonly string[] | undefined => {
  if (!expr) {
    return undefined;
  }
  const keys = new Set<string>();
  const seen = new Set<ts.Symbol>();

  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node)) {
      const sym = resolveAliasedSymbol(checker, node);
      if (sym && !seen.has(sym)) {
        seen.add(sym);
        const init = sym.getDeclarations()?.find(ts.isVariableDeclaration)?.initializer;
        if (
          init &&
          ts.isCallExpression(init) &&
          ts.isPropertyAccessExpression(init.expression) &&
          init.expression.name.text === 'object' &&
          init.arguments[0] &&
          ts.isObjectLiteralExpression(init.arguments[0])
        ) {
          for (const prop of init.arguments[0].properties) {
            if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name)) {
              keys.add(prop.name.text);
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(expr);
  return keys.size > 0 ? Array.from(keys) : undefined;
};

/**
 * Extracts TanStack `createRoute(...)` component bindings and own search-param
 * schemas from `src/` so Storybook Overview maps routes without app metadata.
 */
export function extractAppRoutesFromProgram(
  rootDir: string,
  program: ts.Program,
  checker: ts.TypeChecker,
  resolvedByContainingAndSpec: ReadonlyMap<string, string>
): RawExtractedRoute[] {
  const results: RawExtractedRoute[] = [];

  for (const sourceFile of program.getSourceFiles()) {
    const relSource = toPosixRel(rootDir, sourceFile.fileName);
    if (
      sourceFile.isDeclarationFile ||
      !relSource.startsWith('src/') ||
      !sourceFile.text.includes('createRoute')
    ) {
      continue;
    }

    const byVar = new Map<string, ParsedRoute>();
    const parsedRoutes: ParsedRoute[] = [];

    const visit = (node: ts.Node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'createRoute' &&
        node.arguments[0] &&
        ts.isObjectLiteralExpression(node.arguments[0])
      ) {
        const opts = node.arguments[0];
        const varName =
          ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name)
            ? node.parent.name.text
            : undefined;
        const componentExpr = getProp(opts, 'component');

        let componentName: string | undefined;
        let componentFilePath: string | undefined;
        let isLazy = false;

        if (componentExpr && ts.isIdentifier(componentExpr)) {
          const decl = resolveAliasedSymbol(checker, componentExpr)?.getDeclarations()?.[0];
          if (decl) {
            componentFilePath = toPosixRel(rootDir, decl.getSourceFile().fileName);
            componentName = componentExpr.text;
          }
        } else if (
          componentExpr &&
          ts.isCallExpression(componentExpr) &&
          ts.isIdentifier(componentExpr.expression) &&
          componentExpr.expression.text === 'lazyRouteComponent' &&
          componentExpr.arguments[0]
        ) {
          const spec = findDynamicImportSpecifier(componentExpr.arguments[0]);
          componentFilePath = spec
            ? resolvedByContainingAndSpec.get(`${relSource}\0${spec}`)
            : undefined;
          if (componentFilePath) {
            isLazy = true;
            const exportArg = componentExpr.arguments[1];
            componentName =
              exportArg && ts.isStringLiteralLike(exportArg)
                ? exportArg.text
                : path.posix.basename(
                    componentFilePath,
                    path.posix.extname(componentFilePath)
                  );
          }
        }

        const parsed: ParsedRoute = {
          varName,
          path: resolveStringLiteral(checker, getProp(opts, 'path')),
          parentVarName: getReturnedIdentifier(getProp(opts, 'getParentRoute')),
          componentName,
          componentFilePath,
          isLazy,
          searchParamKeys: extractSearchParamKeys(
            checker,
            getProp(opts, 'validateSearch')
          ),
        };

        if (varName) {
          byVar.set(varName, parsed);
        }
        parsedRoutes.push(parsed);
      }

      ts.forEachChild(node, visit);
    };

    ts.forEachChild(sourceFile, visit);

    for (const entry of parsedRoutes) {
      if (!entry.path) {
        continue;
      }
      const parent = entry.parentVarName ? byVar.get(entry.parentVarName) : undefined;
      const isLayoutIndex = !entry.componentFilePath && Boolean(parent?.componentFilePath);
      const effectivePath = entry.componentFilePath ?? parent?.componentFilePath;
      const effectiveName = entry.componentName ?? parent?.componentName;
      if (!effectivePath || !effectiveName) {
        continue;
      }

      const parentPath = isLayoutIndex
        ? undefined
        : parent?.path ??
          (parent?.varName &&
          parsedRoutes.some(
            (r) => r !== entry && r.parentVarName === parent.varName && r.path === '/'
          )
            ? '/'
            : undefined);

      const isModal =
        Boolean(parentPath) ||
        effectiveName.endsWith('Modal') ||
        effectiveName.endsWith('Dialog');

      results.push({
        fullPath: entry.path,
        parentPath,
        componentName: effectiveName,
        componentFile: path.posix.basename(effectivePath),
        componentFilePath: effectivePath,
        isLazy: entry.isLazy,
        presentation: isModal ? RoutePresentation.MODAL : RoutePresentation.PAGE,
        // Only the layout's index route inherits layout validateSearch params; child modal routes keep only their own
        searchParamKeys:
          entry.searchParamKeys ??
          (isLayoutIndex ? parent?.searchParamKeys : undefined),
      });
    }
  }

  return results;
}
