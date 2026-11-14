import {
  BoundaryRuleName,
  DependencyTier,
  SrcLayerCategory,
  ViolationSeverity,
} from '#storybook/overview/dependencyGraphTypes';
import {
  ClassificationRuleKind,
  type DependencyGraphConfig,
} from './dependencyGraph/types';

const srcPaths = (...folders: string[]): string[] =>
  folders.map((folder) => `^src/${folder}/`);

const SERVER_PATHS = ['^server\\.ts$', '^server/'];

const BARREL_FILE_PATTERN = '(^|/)index\\.tsx?$';
const CONTEXT_PATHS = [
  '^src/context/',
  '^src/hooks/use(?:Activities|Auth|Filters|Modal|Toast)\\.ts$',
];
const ORCHESTRATION_HOOK_PATHS = [
  '^src/hooks/(?!ui/|use(?:Activities|Auth|Filters|Modal|Toast)\\.ts$)',
];

/**
 * Project-specific scan, classification, and architectural boundary rules
 * consumed by the generic dependency graph plugin.
 */
export const DEPENDENCY_GRAPH_CONFIG: DependencyGraphConfig<
  SrcLayerCategory,
  DependencyTier
> = {
  entryRoots: ['src', 'server.ts', 'server'],
  trackedPrefixes: ['src/', 'server/'],
  trackedExactFiles: ['server.ts'],
  excludedPrefixes: ['src/stories/'],
  barrelFileRegex: /\/index\.tsx?$/,
  bootstrapExactFiles: ['src/main.tsx', 'src/index.css'],
  bootstrapFolderPrefixes: ['src/styles/'],
  unclassifiedHintPath: '.storybook/overview/dependencyCruiserConfig.ts',
  classificationRules: [
    {
      kind: ClassificationRuleKind.SINGLETON,
      exactFiles: ['server.ts'],
      folderPrefixes: ['server/'],
      nodeId: 'server:backend',
      label: 'Server: Backend',
      shortName: 'Backend Server',
      sublabel: 'server.ts + server/*',
      category: SrcLayerCategory.SERVER,
      tier: DependencyTier.CONSUMERS,
      featureSlice: 'Server',
    },
    {
      kind: ClassificationRuleKind.SINGLETON,
      exactFiles: ['src/App.tsx'],
      folderPrefixes: ['src/components/shell/'],
      nodeId: 'shell:app',
      label: 'Shell: App Shell',
      shortName: 'App Shell',
      sublabel: 'App.tsx + components/shell/*',
      category: SrcLayerCategory.SHELL,
      tier: DependencyTier.CONSUMERS,
      featureSlice: 'App Shell',
    },
    {
      kind: ClassificationRuleKind.SLICE_FOLDER,
      folderPrefix: 'src/components/features/',
      requiredSubfolder: 'widgets',
      idPrefix: 'widget',
      labelPrefix: 'Widget',
      category: SrcLayerCategory.WIDGETS,
      tier: DependencyTier.CONSUMERS,
    },
    {
      kind: ClassificationRuleKind.SLICE_FOLDER,
      folderPrefix: 'src/components/features/',
      idPrefix: 'feature',
      labelPrefix: 'Feature',
      category: SrcLayerCategory.FEATURES,
      tier: DependencyTier.CONSUMERS,
    },
    {
      kind: ClassificationRuleKind.CONTEXT_PAIR,
      folderPrefix: 'src/context/',
      hookPathPrefix: 'src/hooks/use',
      contextKeys: ['activities', 'auth', 'filter', 'modal', 'toast'],
      hookKeyAliases: { filters: 'filter' },
      idPrefix: 'context',
      labelPrefix: 'Context',
      stripSuffixes: ['ContextDef', 'Context'],
      nameSuffix: 'Context',
      sublabelSuffix: 'Provider + Def + Hook (3 files)',
      category: SrcLayerCategory.CONTEXT,
      tier: DependencyTier.ORCHESTRATION,
    },
    {
      kind: ClassificationRuleKind.SUBFOLDER_FILE,
      folderPrefix: 'src/components/ui/',
      idPrefix: 'ui',
      labelPrefix: 'UI',
      sublabelPrefix: 'ui',
      defaultSubfolder: 'ui',
      category: SrcLayerCategory.UI,
      tier: DependencyTier.BUILDING_BLOCKS,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/hooks/ui/',
      idPrefix: 'ui-hook',
      labelPrefix: 'UI Hook',
      category: SrcLayerCategory.UI_HOOKS,
      tier: DependencyTier.BUILDING_BLOCKS,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/hooks/',
      idPrefix: 'hook',
      labelPrefix: 'Hook',
      category: SrcLayerCategory.HOOKS,
      tier: DependencyTier.ORCHESTRATION,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/services/api/',
      idPrefix: 'api',
      labelPrefix: 'API',
      category: SrcLayerCategory.API,
      tier: DependencyTier.ORCHESTRATION,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/services/',
      idPrefix: 'service',
      labelPrefix: 'Service',
      category: SrcLayerCategory.SERVICES,
      tier: DependencyTier.ORCHESTRATION,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/schemas/',
      idPrefix: 'schema',
      labelPrefix: 'Schema',
      category: SrcLayerCategory.SCHEMAS,
      tier: DependencyTier.CONTRACTS_AND_DATA,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/utils/',
      idPrefix: 'util',
      labelPrefix: 'Util',
      category: SrcLayerCategory.UTILS,
      tier: DependencyTier.CONTRACTS_AND_DATA,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/data/',
      idPrefix: 'data',
      labelPrefix: 'Data',
      category: SrcLayerCategory.DATA,
      tier: DependencyTier.CONTRACTS_AND_DATA,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/types/',
      idPrefix: 'type',
      labelPrefix: 'Type',
      category: SrcLayerCategory.TYPES,
      tier: DependencyTier.CONTRACTS_AND_DATA,
    },
  ],
  categorySortOrder: {
    [SrcLayerCategory.SHELL]: 1,
    [SrcLayerCategory.FEATURES]: 2,
    [SrcLayerCategory.WIDGETS]: 3,
    [SrcLayerCategory.SERVER]: 4,
    [SrcLayerCategory.CONTEXT]: 5,
    [SrcLayerCategory.HOOKS]: 6,
    [SrcLayerCategory.SERVICES]: 7,
    [SrcLayerCategory.API]: 8,
    [SrcLayerCategory.UI]: 9,
    [SrcLayerCategory.UI_HOOKS]: 10,
    [SrcLayerCategory.SCHEMAS]: 11,
    [SrcLayerCategory.UTILS]: 12,
    [SrcLayerCategory.DATA]: 13,
    [SrcLayerCategory.TYPES]: 14,
  },
  scopeLabels: {
    allFeatures: (count) => `Used by ${count} features`,
    allUi: (count) => `Used by ${count} UI items`,
    allOrchestration: (count) => `Used by ${count} hooks/contexts`,
    orchestrationCategories: [SrcLayerCategory.HOOKS, SrcLayerCategory.CONTEXT],
  },
  cruiseOptions: {
    validate: true,
    exclude: [
      '^src/stories/',
      '\\.test\\.',
      '\\.play\\.',
      '\\.stories\\.',
      '\\.d\\.ts$',
    ],
    doNotFollow: {
      path: 'node_modules',
    },
    ruleSet: {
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
            'Column 1 sections must flow Top → Bottom (App Shell → Features → Feature Widgets): Feature Widgets must not import private Feature views or App Shell above them.',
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
        // 3. Same-Section Exception: Feature Slice Isolation
        {
          name: BoundaryRuleName.FEATURE_SLICE_ISOLATION,
          comment:
            'Same-section imports are forbidden across Feature slices: a feature slice must not import internal files from another feature slice (use Feature Widgets below instead).',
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
            'Same-section imports are forbidden across Feature Widget slices: a feature widget must not import another feature slice widget.',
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
    },
  },
};
