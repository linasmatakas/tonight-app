import type { ICruiseOptions } from 'dependency-cruiser';
import {
  BoundaryRuleName,
  DependencyTier,
  SrcLayerCategory,
  ViolationSeverity,
} from '#storybook/overview/dependencyGraphTypes';

export interface DependencyGraphScanConfig {
  entryRoots: string[];
  barrelFileRegex: RegExp;
  serverExactFiles: string[];
  serverFolderPrefixes: string[];
  shellExactFiles: string[];
  shellFolderPrefixes: string[];
  bootstrapExactFiles: string[];
  bootstrapFolderPrefixes: string[];
  featureSlicesRoot: string;
  contextRoot: string;
  uiRoot: string;
}

export interface LayerClassificationRule {
  pathPrefix: string;
  category: SrcLayerCategory;
  tier: DependencyTier;
  idPrefix: string;
  labelPrefix: string;
}

/**
 * Builds anchored regex path patterns for `src/` subdirectories (`^src/<folder>/`).
 */
const srcPaths = (...folders: string[]): string[] =>
  folders.map((folder) => `^src/${folder}/`);

const SERVER_PATHS = ['^server\\.ts$', '^server/'];

/**
 * Developer-editable scan & classification configuration for the Dependency Map plugin.
 * Add or adjust folder prefixes here when introducing new top-level `src/` directories.
 */
export const DEPENDENCY_GRAPH_SCAN_CONFIG: DependencyGraphScanConfig = {
  entryRoots: ['src', 'server.ts', 'server'],
  barrelFileRegex: /\/index\.tsx?$/,
  serverExactFiles: ['server.ts'],
  serverFolderPrefixes: ['server/'],
  shellExactFiles: ['src/App.tsx'],
  shellFolderPrefixes: ['src/components/shell/'],
  bootstrapExactFiles: ['src/main.tsx', 'src/index.css'],
  bootstrapFolderPrefixes: ['src/styles/'],
  featureSlicesRoot: 'src/components/features/',
  contextRoot: 'src/context/',
  uiRoot: 'src/components/ui/',
};

/**
 * Declarative folder-to-layer rules for standard 1-file-per-unit directories.
 * Evaluated in order after special composite layers (Server, Shell, Feature slices, Context, UI).
 */
export const LAYER_CLASSIFICATION_RULES: LayerClassificationRule[] = [
  {
    pathPrefix: 'src/hooks/',
    category: SrcLayerCategory.HOOKS,
    tier: DependencyTier.ORCHESTRATION,
    idPrefix: 'hook',
    labelPrefix: 'Hook',
  },
  {
    pathPrefix: 'src/services/api/',
    category: SrcLayerCategory.API,
    tier: DependencyTier.ORCHESTRATION,
    idPrefix: 'api',
    labelPrefix: 'API',
  },
  {
    pathPrefix: 'src/services/',
    category: SrcLayerCategory.SERVICES,
    tier: DependencyTier.ORCHESTRATION,
    idPrefix: 'service',
    labelPrefix: 'Service',
  },
  {
    pathPrefix: 'src/schemas/',
    category: SrcLayerCategory.SCHEMAS,
    tier: DependencyTier.BUILDING_BLOCKS,
    idPrefix: 'schema',
    labelPrefix: 'Schema',
  },
  {
    pathPrefix: 'src/utils/',
    category: SrcLayerCategory.UTILS,
    tier: DependencyTier.BUILDING_BLOCKS,
    idPrefix: 'util',
    labelPrefix: 'Util',
  },
  {
    pathPrefix: 'src/data/',
    category: SrcLayerCategory.DATA,
    tier: DependencyTier.CONTRACTS_AND_DATA,
    idPrefix: 'data',
    labelPrefix: 'Data',
  },
  {
    pathPrefix: 'src/types/',
    category: SrcLayerCategory.TYPES,
    tier: DependencyTier.CONTRACTS_AND_DATA,
    idPrefix: 'type',
    labelPrefix: 'Type',
  },
];

export const CATEGORY_SORT_ORDER: Record<SrcLayerCategory, number> = {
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
};

/**
 * Developer-editable architectural boundary rules enforced by `dependency-cruiser`.
 */
export const SRC_CRUISE_OPTIONS: ICruiseOptions = {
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
};

