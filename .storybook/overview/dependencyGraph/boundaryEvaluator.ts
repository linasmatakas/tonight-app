/**
 * Generic Architectural Boundary Rule Evaluator (`boundaryEvaluator.ts`)
 *
 * Evaluates directed dependency edges against a declarative `BoundaryRuleSet`,
 * precompiling static regexes once per ruleset and supporting capture
 * substitution (`$1`), file-level cycles, and slice-level DAG cycles.
 */
import type { BoundaryForbiddenRule, BoundaryRuleSet } from './types';

interface DependencyEdge {
  readonly resolved: string;
}

type ModuleDependencyMap = ReadonlyMap<
  string,
  { readonly dependencies: ReadonlyArray<DependencyEdge> }
>;

type CompiledTargetPattern =
  | { readonly regex: RegExp }
  | { readonly template: string; readonly cache: Map<string, RegExp> };

interface CompiledRule {
  readonly rule: BoundaryForbiddenRule;
  readonly fromPath: readonly RegExp[];
  readonly fromPathNot: readonly RegExp[];
  readonly sliceCircular?: { readonly pattern: string; readonly regex: RegExp };
  readonly toPath: readonly CompiledTargetPattern[];
  readonly toPathNot: readonly CompiledTargetPattern[];
}

const CAPTURE_REF_REGEX = /\$\d+/;
const compiledRuleSetCache = new WeakMap<
  BoundaryRuleSet,
  readonly CompiledRule[]
>();
const sliceGraphCache = new WeakMap<
  ModuleDependencyMap,
  Map<string, Map<string, Set<string>>>
>();

function toPatternArray(
  value?: string | readonly string[]
): readonly string[] {
  if (!value) {
    return [];
  }
  return typeof value === 'string' ? [value] : value;
}

function compileTargetPatterns(
  value?: string | readonly string[]
): readonly CompiledTargetPattern[] {
  return toPatternArray(value).map((pattern) =>
    CAPTURE_REF_REGEX.test(pattern)
      ? { template: pattern, cache: new Map<string, RegExp>() }
      : { regex: new RegExp(pattern) }
  );
}

function getCompiledRules(ruleSet: BoundaryRuleSet): readonly CompiledRule[] {
  const cached = compiledRuleSetCache.get(ruleSet);
  if (cached) {
    return cached;
  }

  const compiled: CompiledRule[] = ruleSet.forbidden.map((rule) => ({
    rule,
    fromPath: toPatternArray(rule.from.path).map((p) => new RegExp(p)),
    fromPathNot: toPatternArray(rule.from.pathNot).map((p) => new RegExp(p)),
    sliceCircular: rule.to.sliceCircular
      ? {
          pattern: rule.to.sliceCircular,
          regex: new RegExp(rule.to.sliceCircular),
        }
      : undefined,
    toPath: compileTargetPatterns(rule.to.path),
    toPathNot: compileTargetPatterns(rule.to.pathNot),
  }));

  compiledRuleSetCache.set(ruleSet, compiled);
  return compiled;
}

function matchCompiledFrom(
  fromPath: string,
  compiled: CompiledRule
): readonly (string | undefined)[] | undefined {
  if (compiled.fromPathNot.some((re) => re.test(fromPath))) {
    return undefined;
  }
  if (compiled.fromPath.length === 0) {
    return [];
  }
  for (const re of compiled.fromPath) {
    const match = re.exec(fromPath);
    if (match) {
      return match;
    }
  }
  return undefined;
}

function matchesTargetPattern(
  entry: CompiledTargetPattern,
  fromMatch: readonly (string | undefined)[],
  toPath: string
): boolean {
  if ('regex' in entry) {
    return entry.regex.test(toPath);
  }
  const substituted = entry.template.replace(
    /\$(\d+)/g,
    (_, groupIndex: string) => fromMatch[Number(groupIndex)] ?? ''
  );
  let regex = entry.cache.get(substituted);
  if (!regex) {
    regex = new RegExp(substituted);
    entry.cache.set(substituted, regex);
  }
  return regex.test(toPath);
}

function canReach<TEdge>(
  start: string,
  goal: string,
  getEdges: (node: string) => Iterable<TEdge>,
  getTarget: (edge: TEdge) => string
): boolean {
  const visited = new Set<string>();
  const stack: string[] = [start];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === goal) {
      return true;
    }
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);
    for (const edge of getEdges(current)) {
      const next = getTarget(edge);
      if (!visited.has(next)) {
        stack.push(next);
      }
    }
  }
  return false;
}

function getSliceAdjacencyGraph(
  modulesBySource: ModuleDependencyMap,
  slicePattern: string,
  sliceRegex: RegExp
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

const getDepTarget = (dep: DependencyEdge): string => dep.resolved;
const identityTarget = (slice: string): string => slice;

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
  for (const compiled of getCompiledRules(ruleSet)) {
    const { rule } = compiled;
    if (rule.directImportOnly && !isDirectImport) {
      continue;
    }
    const fromMatch = matchCompiledFrom(fromPath, compiled);
    if (!fromMatch) {
      continue;
    }

    if (rule.to.circular) {
      if (
        canReach(
          toPath,
          fromPath,
          (p) => modulesBySource.get(p)?.dependencies ?? [],
          getDepTarget
        )
      ) {
        matched.push(rule);
      }
      continue;
    }

    if (compiled.sliceCircular) {
      const { pattern, regex } = compiled.sliceCircular;
      const fromSlice = regex.exec(fromPath)?.[1];
      const toSlice = regex.exec(toPath)?.[1];
      if (fromSlice && toSlice && fromSlice !== toSlice) {
        const sliceAdj = getSliceAdjacencyGraph(
          modulesBySource,
          pattern,
          regex
        );
        if (
          canReach(
            toSlice,
            fromSlice,
            (s) => sliceAdj.get(s) ?? [],
            identityTarget
          )
        ) {
          matched.push(rule);
        }
      }
      continue;
    }

    if (
      compiled.toPathNot.some((entry) =>
        matchesTargetPattern(entry, fromMatch, toPath)
      )
    ) {
      continue;
    }
    if (
      compiled.toPath.some((entry) =>
        matchesTargetPattern(entry, fromMatch, toPath)
      )
    ) {
      matched.push(rule);
    }
  }

  return matched;
}
