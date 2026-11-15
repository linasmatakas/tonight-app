import {
  BoundaryRuleName,
  ViolationSeverity,
} from '#storybook/overview/dependencyGraphTypes';

export interface BoundaryRuleFromMatcher {
  readonly path?: string | readonly string[];
  readonly pathNot?: string | readonly string[];
}

export interface BoundaryRuleToMatcher {
  readonly path?: string | readonly string[];
  readonly pathNot?: string | readonly string[];
  readonly circular?: boolean;
}

export interface BoundaryForbiddenRule {
  readonly name: BoundaryRuleName;
  readonly comment: string;
  readonly severity: ViolationSeverity;
  readonly from: BoundaryRuleFromMatcher;
  readonly to: BoundaryRuleToMatcher;
}

export interface BoundaryRuleSet {
  readonly forbidden: readonly BoundaryForbiddenRule[];
}

const srcPaths = (...folders: string[]): string[] =>
  folders.map((folder) => `^src/${folder}/`);

const SERVER_PATHS = ['^server\\.ts$', '^server/'];
const BARREL_FILE_PATTERN = '(^|/)index\\.tsx?$';

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Architectural boundary ruleSet enforcing 2D flow (Left → Right
 * across Columns 1–4, Top → Bottom within each column), Feature/Widget slice
 * isolation, cycle prevention, and Node.js ↔ Browser runtime separation.
 */
export function buildDependencyBoundaryRuleSet(
  contextKeys: readonly string[]
): BoundaryRuleSet {
  const contextHookFilenames = contextKeys.map(
    (key) => `use${key.charAt(0).toUpperCase()}${key.slice(1)}.ts`
  );
  const contextHookRegexUnion = contextHookFilenames.map(escapeRegex).join('|');

  const CONTEXT_PATHS = [
    '^src/context/',
    ...contextHookFilenames.map(
      (fileName) => `^src/hooks/${escapeRegex(fileName)}$`
    ),
  ];

  const ORCHESTRATION_HOOK_PATHS = [
    contextHookRegexUnion
      ? `^src/hooks/(?!ui/|(?:${contextHookRegexUnion})$)`
      : '^src/hooks/(?!ui/)',
  ];

  return {
    forbidden: [
    {
      name: BoundaryRuleName.NO_CIRCULAR_DEPENDENCY,
      comment:
        'Circular dependencies inside src/ or server/ create tight coupling and initialization hazards.',
      severity: ViolationSeverity.ERROR,
      from: { path: ['^src/', '^server/'] },
      to: { circular: true },
    },

    // 1. Cross-Column Law: Strictly Left → Right (Col 1 → Col 2 → Col 3 → Col 4)
    {
      name: BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT,
      comment:
        'Column 2 (Client State & Services) must flow Left → Right and never import from Column 1 (Entry Points & Feature Slices).',
      severity: ViolationSeverity.ERROR,
      from: {
        path: [...srcPaths('context', 'services'), '^src/hooks/(?!ui/)'],
        pathNot: BARREL_FILE_PATTERN,
      },
      to: {
        path: [
          '^src/App\\.tsx$',
          ...srcPaths('components/shell', 'components/features'),
        ],
      },
    },
    {
      name: BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT,
      comment:
        'Column 3 (UI Design System) must flow Left → Right and never import from Column 1 or Column 2.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: srcPaths('components/ui', 'hooks/ui'),
        pathNot: BARREL_FILE_PATTERN,
      },
      to: {
        path: [
          '^src/App\\.tsx$',
          ...srcPaths(
            'components/shell',
            'components/features',
            'context',
            'services'
          ),
          '^src/hooks/(?!ui/)',
        ],
      },
    },
    {
      name: BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT,
      comment:
        'Column 4 (Shared Foundations & Contracts) must flow Left → Right and never import from Columns 1, 2, or 3.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: srcPaths('schemas', 'utils', 'data', 'types'),
        pathNot: BARREL_FILE_PATTERN,
      },
      to: {
        path: [
          '^src/App\\.tsx$',
          ...srcPaths('components', 'context', 'hooks', 'services'),
        ],
      },
    },

    // 2. Intra-Column Law: Strictly Top → Bottom within the same column
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 1 sections must flow Top → Bottom (App Shell → Features → Feature Widgets): Features must not import App Shell.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: '^src/components/features/[^/]+/(?!widgets/)',
        pathNot: BARREL_FILE_PATTERN,
      },
      to: {
        path: ['^src/App\\.tsx$', ...srcPaths('components/shell')],
      },
    },
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 1 sections must flow Top → Bottom (App Shell → Features → Feature Widgets): a Feature Widget (src/components/features/*/widgets/*) is a reusable cross-feature block and must not import private Feature views or App Shell above it.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: '^src/components/features/[^/]+/widgets/',
        pathNot: BARREL_FILE_PATTERN,
      },
      to: {
        path: [
          '^src/App\\.tsx$',
          ...srcPaths('components/shell'),
          '^src/components/features/[^/]+/(?!widgets/)',
        ],
      },
    },
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 2 sections must flow Top → Bottom (Context → Orchestration Hooks → Services): Orchestration Hooks must not import Context above them.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: ORCHESTRATION_HOOK_PATHS,
        pathNot: BARREL_FILE_PATTERN,
      },
      to: { path: CONTEXT_PATHS },
    },
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 2 sections must flow Top → Bottom (Context → Orchestration Hooks → Services): Services (Client & API) must not import Orchestration Hooks or Context above them.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: srcPaths('services'),
        pathNot: BARREL_FILE_PATTERN,
      },
      to: {
        path: [...CONTEXT_PATHS, ...ORCHESTRATION_HOOK_PATHS],
      },
    },
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 3 sections must flow Top → Bottom (Shared UI → UI Hooks): UI Hooks must not import Shared UI components above them.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: srcPaths('hooks/ui'),
        pathNot: BARREL_FILE_PATTERN,
      },
      to: { path: srcPaths('components/ui') },
    },
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 4 sections must flow Top → Bottom (Schemas → Utils → Data → Types): Shared Utilities must not import Validation Schemas above them.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: srcPaths('utils'),
        pathNot: BARREL_FILE_PATTERN,
      },
      to: { path: srcPaths('schemas') },
    },
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 4 sections must flow Top → Bottom (Schemas → Utils → Data → Types): Static Datasets must not import Validation Schemas or Shared Utilities above them.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: srcPaths('data'),
        pathNot: BARREL_FILE_PATTERN,
      },
      to: { path: srcPaths('schemas', 'utils') },
    },
    {
      name: BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
      comment:
        'Column 4 sections must flow Top → Bottom (Schemas → Utils → Data → Types): TypeScript Contracts must not import Schemas, Utils, or Static Datasets above them.',
      severity: ViolationSeverity.ERROR,
      from: {
        path: srcPaths('types'),
        pathNot: BARREL_FILE_PATTERN,
      },
      to: { path: srcPaths('schemas', 'utils', 'data') },
    },

    // 3. Same-Section Exception: Feature & Widget Slice Isolation
    {
      name: BoundaryRuleName.FEATURE_SLICE_ISOLATION,
      comment:
        'Cross-feature isolation: a Feature slice must not import internal files from another Feature slice. Only imports into a feature’s public widgets/ subfolder (src/components/features/<slice>/widgets/*) are allowed across features.',
      severity: ViolationSeverity.ERROR,
      from: { path: '^src/components/features/([^/]+)/' },
      to: {
        path: '^src/components/features/([^/]+)/',
        pathNot: [
          '^src/components/features/$1/',
          '^src/components/features/[^/]+/widgets/',
        ],
      },
    },
    {
      name: BoundaryRuleName.FEATURE_SLICE_ISOLATION,
      comment:
        'Feature Widget isolation: a Feature Widget (src/components/features/<slice>/widgets/*) must not import another Feature’s widgets/. Promote shared widget code to Column 3 (src/components/ui/) or Column 4 (src/utils/, src/types/).',
      severity: ViolationSeverity.ERROR,
      from: { path: '^src/components/features/([^/]+)/widgets/' },
      to: {
        path: '^src/components/features/([^/]+)/widgets/',
        pathNot: '^src/components/features/$1/widgets/',
      },
    },

    // 4. Node.js ↔ Browser Runtime Isolation
    {
      name: BoundaryRuleName.SERVER_NO_CLIENT_UI_OR_HOOKS,
      comment:
        'Backend server modules may only import shared contracts, schemas, data, and pure utilities from src/ — never React components, hooks, context, or client services.',
      severity: ViolationSeverity.ERROR,
      from: { path: SERVER_PATHS },
      to: {
        path: [
          '^src/App\\.tsx$',
          ...srcPaths('components', 'context', 'hooks', 'services'),
        ],
      },
    },
    {
      name: BoundaryRuleName.CLIENT_NO_SERVER_IMPORTS,
      comment:
        'Client src/ modules must never directly import backend server modules.',
      severity: ViolationSeverity.ERROR,
      from: { path: '^src/' },
      to: { path: SERVER_PATHS },
    },
    ],
  };
}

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
  modulesBySource: ReadonlyMap<
    string,
    { readonly dependencies: ReadonlyArray<{ readonly resolved: string }> }
  >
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

/**
 * Evaluates a directed dependency edge `(fromPath -> toPath)` against all
 * rules in `BoundaryRuleSet`, including `$1` capture-group substitution and
 * circular dependency detection.
 */
export function evaluateEdgeViolations(
  fromPath: string,
  toPath: string,
  ruleSet: BoundaryRuleSet | undefined,
  modulesBySource: ReadonlyMap<
    string,
    { readonly dependencies: ReadonlyArray<{ readonly resolved: string }> }
  >
): BoundaryForbiddenRule[] {
  if (!ruleSet) {
    return [];
  }
  const matched: BoundaryForbiddenRule[] = [];

  for (const rule of ruleSet.forbidden) {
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

