import {
  BoundaryRuleName,
  ConnectorRelation,
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';

export interface CategoryHeaderMeta {
  title: string;
  folderHint: string;
}

export interface TierTheme {
  columnTitle: string;
  tierBadge: string;
  columnSurface: string;
  columnDivider: string;
  columnHeader: string;
  groupTitle: string;
  groupFolder: string;
  prefixBadge: string;
  twoSubColumnsOn2xl: boolean;
}

/**
 * Developer-editable default state for the Dependency Map Explorer.
 */
export const DEPENDENCY_MAP_DEFAULTS = {
  defaultSelectedNodeId: undefined as string | undefined,
  defaultShowTypesAndData: true,
  defaultShowLoc: false,
  defaultShowRoutes: false,
  defaultHideUnconnected: false,
  defaultShowRulesModal: false,
  defaultShowTransitiveBlastRadius: false,
};

export const CATEGORY_META: Record<SrcLayerCategory, CategoryHeaderMeta> = {
  [SrcLayerCategory.FEATURES]: {
    title: 'Domain UI',
    folderHint: 'src/domains/*/ui/*',
  },
  [SrcLayerCategory.SHELL]: {
    title: 'App Shell & Root',
    folderHint: 'src/App.tsx, src/components/shell/*',
  },
  [SrcLayerCategory.SERVER]: {
    title: 'Backend Server Singleton',
    folderHint: 'server.ts, server/*',
  },
  [SrcLayerCategory.WIDGETS]: {
    title: 'Domain Widgets',
    folderHint: 'src/domains/*/widgets/*',
  },
  [SrcLayerCategory.STORE]: {
    title: 'Shared Stores',
    folderHint: 'src/store/*',
  },
  [SrcLayerCategory.STATE]: {
    title: 'Private State',
    folderHint: 'src/domains/*/state/*',
  },
  [SrcLayerCategory.HOOKS]: {
    title: 'Shared Hooks',
    folderHint: 'src/hooks/*',
  },
  [SrcLayerCategory.SERVICES]: {
    title: 'Shared Services',
    folderHint: 'src/services/*',
  },
  [SrcLayerCategory.UI_STORES]: {
    title: 'UI Stores',
    folderHint: 'src/store/ui/*',
  },
  [SrcLayerCategory.UI]: {
    title: 'Shared UI Components',
    folderHint: 'src/components/ui/*',
  },
  [SrcLayerCategory.UI_HOOKS]: {
    title: 'UI & Control Hooks',
    folderHint: 'src/hooks/ui/*',
  },
  [SrcLayerCategory.SCHEMAS]: {
    title: 'Validation Schemas',
    folderHint: 'src/schemas/*',
  },
  [SrcLayerCategory.UTILS]: {
    title: 'Utilities',
    folderHint: 'src/utils/*, src/domains/*/utils/*',
  },
  [SrcLayerCategory.DATA]: {
    title: 'Static Datasets',
    folderHint: 'src/data/*',
  },
  [SrcLayerCategory.TYPES]: {
    title: 'TypeScript Contracts',
    folderHint: 'src/types/*',
  },
};

/**
 * Developer-editable 100% Non-Overlapping Color Palette for the 4 architectural tiers:
 * - Tier 1 (Entry Points & Feature Slices): Blue
 * - Tier 2 (Client State & Services): Orange
 * - Tier 3 (Shared UI System): Fuchsia
 * - Tier 4 (Shared Foundations & Contracts): Violet
 */
export const TIER_THEMES: Record<DependencyTier, TierTheme> = {
  [DependencyTier.CONSUMERS]: {
    columnTitle: '1. Entry Points & Feature Slices',
    tierBadge: 'border-blue-500/40 bg-blue-950/50 text-blue-300',
    columnSurface: 'rounded-xl border border-blue-500/15 bg-blue-950/10 p-3.5',
    columnDivider: 'border-blue-500/20',
    columnHeader: 'text-blue-400',
    groupTitle: 'text-blue-300',
    groupFolder: 'text-blue-400/75',
    prefixBadge: 'border-blue-500/35 bg-blue-950/45 text-blue-200',
    twoSubColumnsOn2xl: false,
  },
  [DependencyTier.ORCHESTRATION]: {
    columnTitle: '2. Client State & Services',
    tierBadge: 'border-orange-500/40 bg-orange-950/50 text-orange-300',
    columnSurface:
      'rounded-xl border border-orange-500/15 bg-orange-950/10 p-3.5',
    columnDivider: 'border-orange-500/20',
    columnHeader: 'text-orange-400',
    groupTitle: 'text-orange-300',
    groupFolder: 'text-orange-400/75',
    prefixBadge: 'border-orange-500/35 bg-orange-950/45 text-orange-200',
    twoSubColumnsOn2xl: true,
  },
  [DependencyTier.BUILDING_BLOCKS]: {
    columnTitle: '3. Shared UI System',
    tierBadge: 'border-fuchsia-500/40 bg-fuchsia-950/50 text-fuchsia-300',
    columnSurface:
      'rounded-xl border border-fuchsia-500/15 bg-fuchsia-950/10 p-3.5',
    columnDivider: 'border-fuchsia-500/20',
    columnHeader: 'text-fuchsia-400',
    groupTitle: 'text-fuchsia-300',
    groupFolder: 'text-fuchsia-400/75',
    prefixBadge: 'border-fuchsia-500/35 bg-fuchsia-950/45 text-fuchsia-200',
    twoSubColumnsOn2xl: true,
  },
  [DependencyTier.CONTRACTS_AND_DATA]: {
    columnTitle: '4. Shared Foundations & Contracts',
    tierBadge: 'border-violet-500/40 bg-violet-950/50 text-violet-300',
    columnSurface:
      'rounded-xl border border-violet-500/15 bg-violet-950/10 p-3.5',
    columnDivider: 'border-violet-500/20',
    columnHeader: 'text-violet-400',
    groupTitle: 'text-violet-300',
    groupFolder: 'text-violet-400/75',
    prefixBadge: 'border-violet-500/35 bg-violet-950/45 text-violet-200',
    twoSubColumnsOn2xl: true,
  },
};

export const CONNECTOR_STROKE_STYLES: Record<
  ConnectorRelation,
  { stroke: string; strokeWidth: number; dashed: boolean; markerEnd?: string }
> = {
  [ConnectorRelation.VIOLATION_ACTIVE]: {
    stroke: '#fb7185cc',
    strokeWidth: 1.75,
    dashed: true,
  },
  [ConnectorRelation.VIOLATION_AMBIENT]: {
    stroke: '#f43f5e33',
    strokeWidth: 1,
    dashed: true,
  },
  [ConnectorRelation.USED_BY]: {
    stroke: '#34d399b3',
    strokeWidth: 1.75,
    dashed: false,
  },
  [ConnectorRelation.DEPENDS_ON]: {
    stroke: '#22d3eeb3',
    strokeWidth: 1.75,
    dashed: false,
  },
  [ConnectorRelation.AMBIENT]: {
    stroke: '#3f3f4640',
    strokeWidth: 1,
    dashed: false,
  },
  [ConnectorRelation.ROUTE_PAGE]: {
    stroke: '#38bdf8e6',
    strokeWidth: 1.75,
    dashed: false,
    markerEnd: 'url(#route-arrow-page)',
  },
  [ConnectorRelation.ROUTE_MODAL]: {
    stroke: '#e879f9e6',
    strokeWidth: 1.75,
    dashed: true,
    markerEnd: 'url(#route-arrow-modal)',
  },
};

export interface BoundaryRuleCategoryMeta {
  scope: string;
  order: number;
}

export const BOUNDARY_RULE_CATEGORY_META: Record<
  BoundaryRuleName,
  BoundaryRuleCategoryMeta
> = {
  [BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT]: {
    scope: 'Col 1 → Col 2/3 → Col 4',
    order: 1,
  },
  [BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM]: {
    scope: 'Top → Bottom per column',
    order: 2,
  },
  [BoundaryRuleName.FEATURE_SLICE_ISOLATION]: {
    scope: 'Domain Barrels & Isolation',
    order: 3,
  },
  [BoundaryRuleName.NO_CIRCULAR_DEPENDENCY]: {
    scope: 'All src/, server/ & Domain DAG',
    order: 4,
  },
  [BoundaryRuleName.SERVER_NO_CLIENT_UI_OR_HOOKS]: {
    scope: 'server.ts, server/*',
    order: 5,
  },
  [BoundaryRuleName.CLIENT_NO_SERVER_IMPORTS]: {
    scope: 'src/*',
    order: 6,
  },
};
