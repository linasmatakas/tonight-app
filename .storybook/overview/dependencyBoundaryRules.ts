import {
  BoundaryRuleName,
  ViolationSeverity,
} from '#storybook/overview/dependencyGraphTypes';
import type {
  BoundaryForbiddenRule,
  BoundaryRuleFromMatcher,
  BoundaryRuleSet,
  BoundaryRuleToMatcher,
} from './dependencyGraph/types';

const srcPaths = (...folders: string[]): string[] =>
  folders.map((folder) => `^src/${folder}/`);

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const APP_SHELL_PATHS = ['^src/App\\.tsx$', ...srcPaths('components/shell')];
const SERVER_PATHS = ['^server\\.ts$', '^server/'];
const BARREL_FILE_PATTERN = '(^|/)index\\.tsx?$';
const DOMAIN_SLICE_PATTERN = '^src/domains/([^/]+)/';

const HINT_LAYER_FLOW =
  'Dependencies must flow Left → Right (Col 1 → Col 2 → Col 4; Col 1 → Col 3 → Col 4). Move shared logic down to Col 4 or pass data/callbacks from Col 1.';
const HINT_SECTION_ORDER =
  'Keep imports flowing Top → Bottom within the column by moving shared helpers to a lower layer or passing callbacks from callers above.';
const HINT_PUBLIC_BARREL =
  'Import this domain’s shared store/ or widgets/ via #domains/<domain> instead of reaching into subfolders directly.';
const HINT_RUNTIME_ISOLATION =
  'Share code between browser and server strictly through Col 4 (src/schemas/, src/types/, src/data/, src/utils/).';

interface RuleOptions {
  readonly hint?: string;
  readonly directImportOnly?: boolean;
  readonly includeBarrels?: boolean;
}

function forbiddenRule(
  name: BoundaryRuleName,
  comment: string,
  from: BoundaryRuleFromMatcher,
  to: BoundaryRuleToMatcher,
  options?: RuleOptions
): BoundaryForbiddenRule {
  const resolvedFrom: BoundaryRuleFromMatcher = options?.includeBarrels
    ? from
    : {
        ...from,
        pathNot: from.pathNot
          ? [
              ...(typeof from.pathNot === 'string'
                ? [from.pathNot]
                : from.pathNot),
              BARREL_FILE_PATTERN,
            ]
          : BARREL_FILE_PATTERN,
      };

  return {
    name,
    comment,
    hint: options?.hint,
    severity: ViolationSeverity.ERROR,
    directImportOnly: options?.directImportOnly,
    from: resolvedFrom,
    to,
  };
}

/**
 * Project-specific architectural boundary ruleset enforcing 2D flow
 * (Left → Right across Columns 1–4, Top → Bottom within each column),
 * domain barrel encapsulation, cycle prevention, and Node.js ↔ Browser isolation.
 */
export function buildDependencyBoundaryRuleSet(
  contextKeys: readonly string[]
): BoundaryRuleSet {
  const contextHookFilenames = contextKeys.map(
    (key) => `use${key.charAt(0).toUpperCase()}${key.slice(1)}.ts`
  );
  const contextHookUnion = contextHookFilenames.map(escapeRegex).join('|');

  const CONTEXT_PATHS = [
    '^src/context/',
    ...contextHookFilenames.map((file) => `^src/hooks/${escapeRegex(file)}$`),
  ];

  const ORCHESTRATION_HOOK_PATHS = [
    contextHookUnion
      ? `^src/hooks/(?!ui/|(?:${contextHookUnion})$)`
      : '^src/hooks/(?!ui/)',
  ];

  return {
    forbidden: [
      // 0. Cycle Prevention (File-level & Domain-level DAG)
      forbiddenRule(
        BoundaryRuleName.NO_CIRCULAR_DEPENDENCY,
        'Circular dependencies inside src/ or server/ create tight coupling and initialization hazards.',
        { path: ['^src/', '^server/'] },
        { circular: true },
        {
          includeBarrels: true,
          hint: 'Extract shared interfaces into src/types/ (Col 4) to break the import cycle.',
        }
      ),
      forbiddenRule(
        BoundaryRuleName.NO_CIRCULAR_DEPENDENCY,
        'Cross-domain circular dependency: Domain slices must form an acyclic DAG (Domain A → Domain B → Domain A is forbidden even without a file-level cycle).',
        { path: '^src/domains/[^/]+/' },
        { sliceCircular: DOMAIN_SLICE_PATTERN },
        {
          includeBarrels: true,
          hint: 'Domains must form a one-way hierarchy. Move shared state or types down to src/types/ or a lower-level domain so neither domain depends back on the other.',
        }
      ),

      // 1. Cross-Column Law: Strictly Left → Right (Col 1 → Col 2 → Col 4; Col 1 → Col 3 → Col 4)
      forbiddenRule(
        BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT,
        'Shared Column 2 (Context, Orchestration Hooks & Shared Services) must never import Column 1, any Domain slice, or Column 3 UI components/hooks.',
        { path: [...srcPaths('context', 'services'), '^src/hooks/(?!ui/)'] },
        {
          path: [
            ...APP_SHELL_PATHS,
            ...srcPaths('domains', 'components/ui', 'hooks/ui'),
          ],
        },
        { hint: HINT_LAYER_FLOW }
      ),
      forbiddenRule(
        BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT,
        'Domain Column 2 (Store, State, Services & Utils) must never import Column 1 (App Shell, Domain UI, Widgets) or Column 3 UI components/hooks.',
        { path: '^src/domains/[^/]+/(store|state|services|utils)/' },
        {
          path: [
            ...APP_SHELL_PATHS,
            '^src/domains/[^/]+/(ui|widgets)/',
            ...srcPaths('components/ui', 'hooks/ui'),
          ],
        },
        { hint: HINT_LAYER_FLOW }
      ),
      forbiddenRule(
        BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT,
        'Column 3 (Shared UI & UI Hooks) must never import Column 1 or Column 2.',
        { path: srcPaths('components/ui', 'hooks/ui') },
        {
          path: [
            ...APP_SHELL_PATHS,
            ...srcPaths('domains', 'context', 'services'),
            '^src/hooks/(?!ui/)',
          ],
        },
        { hint: HINT_LAYER_FLOW }
      ),
      forbiddenRule(
        BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT,
        'Column 4 (Schemas, Utils, Data & Types) must never import Columns 1, 2, or 3.',
        { path: srcPaths('schemas', 'utils', 'data', 'types') },
        {
          path: [
            '^src/App\\.tsx$',
            ...srcPaths('components', 'domains', 'context', 'hooks', 'services'),
          ],
        },
        { hint: HINT_LAYER_FLOW }
      ),

      // 2. Intra-Column Law: Strictly Top → Bottom within each column
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 1 (App Shell → Domain UI → Domain Widgets): Domain UI must not import App Shell.',
        { path: '^src/domains/[^/]+/ui/' },
        { path: APP_SHELL_PATHS },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 1 (App Shell → Domain UI → Domain Widgets): Domain Widgets must not import Domain UI or App Shell.',
        { path: '^src/domains/[^/]+/widgets/' },
        { path: [...APP_SHELL_PATHS, '^src/domains/[^/]+/ui/'] },
        {
          hint: 'Domain Widgets sit below Domain UI and App Shell. Pass data or callbacks into this widget via props instead of importing Domain UI views.',
        }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 2: Domain Shared Stores must stay headless and must not import Shared UI Contexts (Modal, Toast, etc.).',
        { path: '^src/domains/[^/]+/store/' },
        { path: CONTEXT_PATHS },
        {
          hint: 'Keep domain stores headless and free of UI context side effects. Handle toasts, modals, and UI navigation inside domain ui/ controllers instead.',
        }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 2 (Store / Context → Private State → Orchestration Hooks → Services → Domain Utils): Orchestration Hooks must not import Shared Context.',
        { path: ORCHESTRATION_HOOK_PATHS },
        { path: CONTEXT_PATHS },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 2: Private Domain State must not import Domain Shared Store or Shared Context.',
        { path: '^src/domains/[^/]+/state/' },
        { path: ['^src/domains/[^/]+/store/', ...CONTEXT_PATHS] },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 2: Domain Services must not import Store, Private State, Context, or Orchestration Hooks.',
        { path: '^src/domains/[^/]+/services/' },
        {
          path: [
            '^src/domains/[^/]+/(store|state)/',
            ...CONTEXT_PATHS,
            ...ORCHESTRATION_HOOK_PATHS,
          ],
        },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 2: Private Domain Utils are pure helpers and must not import Store, State, Services, Context, or Hooks.',
        { path: '^src/domains/[^/]+/utils/' },
        {
          path: [
            '^src/domains/[^/]+/(store|state|services)/',
            ...CONTEXT_PATHS,
            ...ORCHESTRATION_HOOK_PATHS,
            ...srcPaths('services'),
          ],
        },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 2: Shared Client Services (src/services/*) must not import Context or Orchestration Hooks.',
        { path: srcPaths('services') },
        { path: [...CONTEXT_PATHS, ...ORCHESTRATION_HOOK_PATHS] },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 3 (Shared UI → UI Hooks): UI Hooks must not import Shared UI components.',
        { path: srcPaths('hooks/ui') },
        { path: srcPaths('components/ui') },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 4 (Schemas → Utils → Data → Types): Shared Utilities must not import Validation Schemas.',
        { path: srcPaths('utils') },
        { path: srcPaths('schemas') },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 4 (Schemas → Utils → Data → Types): Static Datasets must not import Schemas or Utilities.',
        { path: srcPaths('data') },
        { path: srcPaths('schemas', 'utils') },
        { hint: HINT_SECTION_ORDER }
      ),
      forbiddenRule(
        BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM,
        'Column 4 (Schemas → Utils → Data → Types): TypeScript Contracts must not import Schemas, Utilities, or Datasets.',
        { path: srcPaths('types') },
        { path: srcPaths('schemas', 'utils', 'data') },
        { hint: HINT_SECTION_ORDER }
      ),

      // 3. Domain Barrel & Encapsulation Isolation
      forbiddenRule(
        BoundaryRuleName.FEATURE_SLICE_ISOLATION,
        'App Shell encapsulation: App Shell mounts domain ui/* directly and consumes store/widgets via #domains/<domain>, never importing private state/, services/, or utils/.',
        { path: APP_SHELL_PATHS },
        { path: '^src/domains/[^/]+/(state|services|utils)/' },
        {
          hint: 'Keep state/, services/, and utils/ private to their domain; mount ui/* directly from App Shell and consume store/ or widgets/ via #domains/<domain>.',
        }
      ),
      forbiddenRule(
        BoundaryRuleName.FEATURE_SLICE_ISOLATION,
        'App Shell barrel enforcement: App Shell must consume domain store/ and widgets/ via the domain barrel (#domains/<domain>) rather than subfolder paths.',
        { path: APP_SHELL_PATHS },
        { path: '^src/domains/[^/]+/(store|widgets)/' },
        { directImportOnly: true, hint: HINT_PUBLIC_BARREL }
      ),
      forbiddenRule(
        BoundaryRuleName.FEATURE_SLICE_ISOLATION,
        'Domain barrel purity: src/domains/<slice>/index.ts may only re-export that domain’s own store/ and widgets/ — never ui/, state/, services/, utils/, or other domains.',
        { path: '^src/domains/([^/]+)/index\\.tsx?$' },
        {
          path: '^src/',
          pathNot: '^src/domains/$1/(store|widgets)/',
        },
        {
          directImportOnly: true,
          includeBarrels: true,
          hint: 'A domain index.ts may only re-export its own store/ and widgets/. Mount ui/* directly from App Shell instead.',
        }
      ),
      forbiddenRule(
        BoundaryRuleName.FEATURE_SLICE_ISOLATION,
        'Cross-domain internal isolation: Domains cannot import another domain’s ui/, state/, services/, or utils/. Only another domain’s public store/ or widgets/ (via #domains/<domain>) are allowed.',
        { path: DOMAIN_SLICE_PATTERN },
        {
          path: '^src/domains/([^/]+)/(ui|state|services|utils)/',
          pathNot: '^src/domains/$1/',
        },
        {
          includeBarrels: true,
          hint: 'Keep ui/, state/, services/, and utils/ private to their domain, or promote reusable logic to Col 3 (src/components/ui/) or Col 4 (src/utils/, src/types/).',
        }
      ),
      forbiddenRule(
        BoundaryRuleName.FEATURE_SLICE_ISOLATION,
        'Cross-domain barrel enforcement: Cross-domain imports of store/ or widgets/ must go through #domains/<domain> rather than importing subfolder files directly.',
        { path: DOMAIN_SLICE_PATTERN },
        {
          path: '^src/domains/([^/]+)/(store|widgets)/',
          pathNot: '^src/domains/$1/',
        },
        {
          directImportOnly: true,
          includeBarrels: true,
          hint: HINT_PUBLIC_BARREL,
        }
      ),
      forbiddenRule(
        BoundaryRuleName.FEATURE_SLICE_ISOLATION,
        'Domain Widget isolation: Domain Widgets (src/domains/<slice>/widgets/*) cannot import anything from another domain. Promote shared code to Col 3 (src/components/ui/) or Col 4 (src/utils/, src/types/).',
        { path: '^src/domains/([^/]+)/widgets/' },
        {
          path: '^src/domains/([^/]+)/',
          pathNot: '^src/domains/$1/',
        },
        {
          includeBarrels: true,
          hint: 'Domain Widgets cannot import anything from another domain. Promote shared UI to src/components/ui/ (Col 3) or pure helpers/types to src/utils/ / src/types/ (Col 4).',
        }
      ),

      // 4. Node.js ↔ Browser Runtime Isolation
      forbiddenRule(
        BoundaryRuleName.SERVER_NO_CLIENT_UI_OR_HOOKS,
        'Backend server modules may only import shared contracts, schemas, data, and pure utilities from src/ — never React components, domains, hooks, context, or client services.',
        { path: SERVER_PATHS },
        {
          path: [
            '^src/App\\.tsx$',
            ...srcPaths('components', 'domains', 'context', 'hooks', 'services'),
          ],
        },
        { includeBarrels: true, hint: HINT_RUNTIME_ISOLATION }
      ),
      forbiddenRule(
        BoundaryRuleName.CLIENT_NO_SERVER_IMPORTS,
        'Client src/ modules must never directly import backend server modules.',
        { path: '^src/' },
        { path: SERVER_PATHS },
        { includeBarrels: true, hint: HINT_RUNTIME_ISOLATION }
      ),
    ],
  };
}
