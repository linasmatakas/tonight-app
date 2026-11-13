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
      sublabel: 'src/App.tsx + src/components/shell/*',
      category: SrcLayerCategory.SHELL,
      tier: DependencyTier.CONSUMERS,
      featureSlice: 'App Shell',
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
      idPrefix: 'context',
      labelPrefix: 'Context',
      stripSuffixes: ['ContextDef', 'Context'],
      nameSuffix: 'Context',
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
      tier: DependencyTier.BUILDING_BLOCKS,
    },
    {
      kind: ClassificationRuleKind.FILE,
      pathPrefix: 'src/utils/',
      idPrefix: 'util',
      labelPrefix: 'Util',
      category: SrcLayerCategory.UTILS,
      tier: DependencyTier.BUILDING_BLOCKS,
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
    [SrcLayerCategory.FEATURES]: 1,
    [SrcLayerCategory.SHELL]: 2,
    [SrcLayerCategory.SERVER]: 3,
    [SrcLayerCategory.HOOKS]: 4,
    [SrcLayerCategory.CONTEXT]: 5,
    [SrcLayerCategory.API]: 6,
    [SrcLayerCategory.SERVICES]: 7,
    [SrcLayerCategory.UI]: 8,
    [SrcLayerCategory.SCHEMAS]: 9,
    [SrcLayerCategory.UTILS]: 10,
    [SrcLayerCategory.DATA]: 11,
    [SrcLayerCategory.TYPES]: 12,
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
        {
          name: BoundaryRuleName.SERVER_NO_CLIENT_UI_OR_HOOKS,
          comment:
            'Backend server modules may only import shared contracts, schemas, data, and pure utilities from src/ — never React components, hooks, context, or client services.',
          severity: ViolationSeverity.ERROR,
          from: { path: SERVER_PATHS },
          to: { path: srcPaths('components', 'context', 'hooks', 'services') },
        },
        {
          name: BoundaryRuleName.CLIENT_NO_SERVER_IMPORTS,
          comment:
            'Client src/ modules must never directly import backend server modules.',
          severity: ViolationSeverity.ERROR,
          from: { path: '^src/' },
          to: { path: SERVER_PATHS },
        },
        {
          name: BoundaryRuleName.UI_LAYER_PURITY,
          comment:
            'Shared UI components (src/components/ui) must never import upward from features, shell, context, hooks, or services.',
          severity: ViolationSeverity.ERROR,
          from: { path: srcPaths('components/ui') },
          to: {
            path: srcPaths(
              'components/features',
              'components/shell',
              'context',
              'hooks',
              'services'
            ),
          },
        },
        {
          name: BoundaryRuleName.UTILS_SCHEMAS_PURITY,
          comment:
            'Shared utils, schemas, and static data must remain pure foundations and never import upward from features, shell, context, hooks, services, or UI.',
          severity: ViolationSeverity.ERROR,
          from: { path: srcPaths('utils', 'schemas', 'data') },
          to: { path: srcPaths('components', 'context', 'hooks', 'services') },
        },
        {
          name: BoundaryRuleName.HOOKS_SERVICES_NO_FEATURE_IMPORTS,
          comment:
            'Shared hooks and services must not import upward from feature slices or app shell.',
          severity: ViolationSeverity.ERROR,
          from: { path: srcPaths('hooks', 'services', 'context') },
          to: { path: srcPaths('components/features', 'components/shell') },
        },
        {
          name: BoundaryRuleName.TYPES_LAYER_FOUNDATION,
          comment:
            'TypeScript contracts (src/types) must not depend on runtime modules.',
          severity: ViolationSeverity.ERROR,
          from: { path: srcPaths('types') },
          to: {
            path: srcPaths(
              'components',
              'context',
              'hooks',
              'services',
              'utils',
              'schemas',
              'data'
            ),
          },
        },
        {
          name: BoundaryRuleName.FEATURE_SLICE_ISOLATION,
          comment:
            'Feature slices must not directly import internal files from another feature slice.',
          severity: ViolationSeverity.ERROR,
          from: { path: '^src/components/features/([^/]+)/' },
          to: {
            path: '^src/components/features/([^/]+)/',
            pathNot: '^src/components/features/$1/',
          },
        },
      ],
    },
  },
};
