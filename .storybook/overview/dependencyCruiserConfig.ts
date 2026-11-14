import {
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import { buildDependencyBoundaryRuleSet } from './dependencyBoundaryRules';
import {
  ClassificationRuleKind,
  type DependencyGraphConfig,
} from './dependencyGraph/types';

/**
 * Context keys following strict 1:1 naming (`<Key>Context.tsx` / `<key>ContextDef.ts` / `use<Key>.ts`).
 */
const CONTEXT_KEYS = ['activities', 'auth', 'filters', 'modal', 'toast'] as const;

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
      contextKeys: CONTEXT_KEYS,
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
    ruleSet: buildDependencyBoundaryRuleSet(CONTEXT_KEYS),
  },
};
