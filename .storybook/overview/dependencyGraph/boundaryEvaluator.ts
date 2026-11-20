/**
 * Generic Architectural Boundary Rule Evaluator (`boundaryEvaluator.ts`)
 *
 * Evaluates directed dependency edges against a declarative `BoundaryRuleSet`,
 * supporting regex capture substitution (`$1`), file-level cycle detection,
 * and configurable slice-level DAG cycle detection.
 */
import type { BoundaryForbiddenRule, BoundaryRuleSet } from './types';

interface DependencyEdge {
  readonly resolved: string;
}

type ModuleDependencyMap = ReadonlyMap<
  string,
  { readonly dependencies: ReadonlyArray<DependencyEdge> }
>;

function toPatternArray(
  value?: string | readonly string[]
): readonly string[] {
  if (!value) {
    return [];
  }
  return typeof value === 'string' ? [value] : value;
}

function substituteCaptures(
  pattern: string,
  fromMatch: RegExpExecArray
): string {
  return pattern.replace(
    /\$(\d+)/g,
    (_, groupIndex: string) => fromMatch[Number(groupIndex)] ?? ''
  );
}

function matchRuleFrom(
  fromPath: string,
  rule: BoundaryForbiddenRule
): RegExpExecArray | undefined {
  if (
    toPatternArray(rule.from.pathNot).some((p) => new RegExp(p).test(fromPath))
  ) {
    return undefined;
  }
  const pathList = toPatternArray(rule.from.path);
  if (pathList.length === 0) {
    return /.*/.exec(fromPath) ?? undefined;
  }
  for (const pattern of pathList) {
    const match = new RegExp(pattern).exec(fromPath);
    if (match) {
      return match;
    }
  }
  return undefined;
}

function canReachModule(
  startPath: string,
  goalPath: string,
  modulesBySource: ModuleDependencyMap
): boolean {
  const visited = new Set<string>();
  const stack: string[] = [startPath];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === goalPath) {
      return true;
    }
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);
    for (const dep of modulesBySource.get(current)?.dependencies ?? []) {
      if (!visited.has(dep.resolved)) {
        stack.push(dep.resolved);
      }
    }
  }
  return false;
}

const sliceGraphCache = new WeakMap<
  ModuleDependencyMap,
  Map<string, Map<string, Set<string>>>
>();

function getSliceAdjacencyGraph(
  modulesBySource: ModuleDependencyMap,
  slicePattern: string
): Map<string, Set<string>> {
  let byPattern = sliceGraphCache.get(modulesBySource);
  if (!byPattern) {
    byPattern = new Map();
    sliceGraphCache.set(modulesBySource, byPattern);
  }

  const cached = byPattern.get(slicePattern);
  if (cached) {
    return cached;
  }

  const sliceRegex = new RegExp(slicePattern);
  const adj = new Map<string, Set<string>>();

  for (const [sourcePath, mod] of modulesBySource.entries()) {
    const fromSlice = sliceRegex.exec(sourcePath)?.[1];
    if (!fromSlice) {
      continue;
    }
    for (const dep of mod.dependencies) {
      const toSlice = sliceRegex.exec(dep.resolved)?.[1];
      if (toSlice && toSlice !== fromSlice) {
        let targets = adj.get(fromSlice);
        if (!targets) {
          targets = new Set();
          adj.set(fromSlice, targets);
        }
        targets.add(toSlice);
      }
    }
  }

  byPattern.set(slicePattern, adj);
  return adj;
}

function canReachSlice(
  startSlice: string,
  goalSlice: string,
  sliceAdj: Map<string, Set<string>>
): boolean {
  const visited = new Set<string>();
  const stack: string[] = [startSlice];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === goalSlice) {
      return true;
    }
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);
    for (const next of sliceAdj.get(current) ?? []) {
      if (!visited.has(next)) {
        stack.push(next);
      }
    }
  }
  return false;
}

/**
 * Evaluates a directed dependency edge `(fromPath -> toPath)` against all
 * rules in `BoundaryRuleSet`.
 */
export function evaluateEdgeViolations(
  fromPath: string,
  toPath: string,
  ruleSet: BoundaryRuleSet | undefined,
  modulesBySource: ModuleDependencyMap,
  isDirectImport = true
): BoundaryForbiddenRule[] {
  if (!ruleSet) {
    return [];
  }
  const matched: BoundaryForbiddenRule[] = [];

  for (const rule of ruleSet.forbidden) {
    if (rule.directImportOnly && !isDirectImport) {
      continue;
    }
    const fromMatch = matchRuleFrom(fromPath, rule);
    if (!fromMatch) {
      continue;
    }
    if (rule.to.circular) {
      if (canReachModule(toPath, fromPath, modulesBySource)) {
        matched.push(rule);
      }
      continue;
    }
    if (rule.to.sliceCircular) {
      const sliceRegex = new RegExp(rule.to.sliceCircular);
      const fromSlice = sliceRegex.exec(fromPath)?.[1];
      const toSlice = sliceRegex.exec(toPath)?.[1];
      if (fromSlice && toSlice && fromSlice !== toSlice) {
        const sliceAdj = getSliceAdjacencyGraph(
          modulesBySource,
          rule.to.sliceCircular
        );
        if (canReachSlice(toSlice, fromSlice, sliceAdj)) {
          matched.push(rule);
        }
      }
      continue;
    }

    const matchesPattern = (pattern: string): boolean =>
      new RegExp(substituteCaptures(pattern, fromMatch)).test(toPath);

    if (toPatternArray(rule.to.pathNot).some(matchesPattern)) {
      continue;
    }
    if (toPatternArray(rule.to.path).some(matchesPattern)) {
      matched.push(rule);
    }
  }

  return matched;
}
