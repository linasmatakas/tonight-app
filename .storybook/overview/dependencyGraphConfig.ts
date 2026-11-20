import fs from 'node:fs';
import path from 'node:path';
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
 * Dynamically discovers context keys from `src/context/*Context.tsx` / `*ContextDef.ts`
 * following strict 1:1 naming (`<Key>Context.tsx` / `<key>ContextDef.ts` / `use<Key>.ts`).
 */
function discoverContextKeys(): readonly string[] {
  const contextDir = path.resolve(process.cwd(), 'src/context');
  if (!fs.existsSync(contextDir)) {
    return [];
  }
  const keys = new Set<string>();
  for (const entry of fs.readdirSync(contextDir)) {
    const match = /^(.+?)(?:ContextDef|Context)\.(?:tsx|ts)$/.exec(entry);
    if (match?.[1]) {
      keys.add(match[1].toLowerCase());
    }
  }
  return Array.from(keys).sort();
}

const CONTEXT_KEYS = discoverContextKeys();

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
  unclassifiedHintPath: '.storybook/overview/dependencyGraphConfig.ts',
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
      folderPrefix: 'src/domains/',
      requiredSubfolder: 'widgets',
      idPrefix: 'widget',
      labelPrefix: 'Widget',
      category: SrcLayerCategory.WIDGETS,
      tier: DependencyTier.CONSUMERS,
    },
    {
      kind: ClassificationRuleKind.SLICE_FOLDER,
      folderPrefix: 'src/domains/',
      requiredSubfolder: 'ui',
      idPrefix: 'feature',
      labelPrefix: 'UI',
      category: SrcLayerCategory.FEATURES,
      tier: DependencyTier.CONSUMERS,
    },
    {
      kind: ClassificationRuleKind.SLICE_FILE,
      folderPrefix: 'src/domains/',
      requiredSubfolder: 'store',
      idPrefix: 'domain-store',
      labelPrefix: 'Store',
      category: SrcLayerCategory.STORE,
      tier: DependencyTier.ORCHESTRATION,
    },
    {
      kind: ClassificationRuleKind.SLICE_FILE,
      folderPrefix: 'src/domains/',
      requiredSubfolder: 'state',
      idPrefix: 'domain-state',
      labelPrefix: 'State',
      category: SrcLayerCategory.STATE,
      tier: DependencyTier.ORCHESTRATION,
    },
    {
      kind: ClassificationRuleKind.SLICE_FILE,
      folderPrefix: 'src/domains/',
      requiredSubfolder: 'services',
      idPrefix: 'domain-service',
      labelPrefix: 'Service',
      category: SrcLayerCategory.SERVICES,
      tier: DependencyTier.ORCHESTRATION,
    },
    {
      kind: ClassificationRuleKind.SLICE_FILE,
      folderPrefix: 'src/domains/',
      requiredSubfolder: 'utils',
      idPrefix: 'domain-util',
      labelPrefix: 'Util',
      category: SrcLayerCategory.UTILS,
      tier: DependencyTier.ORCHESTRATION,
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
    [SrcLayerCategory.STORE]: 5,
    [SrcLayerCategory.CONTEXT]: 6,
    [SrcLayerCategory.STATE]: 7,
    [SrcLayerCategory.HOOKS]: 8,
    [SrcLayerCategory.SERVICES]: 9,
    [SrcLayerCategory.UI]: 10,
    [SrcLayerCategory.UI_HOOKS]: 11,
    [SrcLayerCategory.SCHEMAS]: 12,
    [SrcLayerCategory.UTILS]: 13,
    [SrcLayerCategory.DATA]: 14,
    [SrcLayerCategory.TYPES]: 15,
  },
  scopeLabels: {
    allFeatures: (count) => `Used by ${count} features`,
    allUi: (count) => `Used by ${count} UI items`,
    allOrchestration: (count) => `Used by ${count} hooks/stores`,
    orchestrationCategories: [
      SrcLayerCategory.STORE,
      SrcLayerCategory.CONTEXT,
      SrcLayerCategory.STATE,
      SrcLayerCategory.HOOKS,
    ],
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
