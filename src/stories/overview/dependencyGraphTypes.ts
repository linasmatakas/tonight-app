export enum DependencyTier {
  CONSUMERS = 1,
  ORCHESTRATION = 2,
  BUILDING_BLOCKS = 3,
  CONTRACTS_AND_DATA = 4,
}

export enum SrcLayerCategory {
  FEATURES = 'features',
  SHELL = 'shell',
  SERVER = 'server',
  WIDGETS = 'widgets',
  STORE = 'store',
  STATE = 'state',
  HOOKS = 'hooks',
  SERVICES = 'services',
  UI_STORES = 'ui-stores',
  UI = 'ui',
  UI_HOOKS = 'ui-hooks',
  SCHEMAS = 'schemas',
  UTILS = 'utils',
  DATA = 'data',
  TYPES = 'types',
}

export enum ScopeHealthStatus {
  SHARED = 'shared',
  SINGLE_CALLER = 'single-caller',
  UNUSED = 'unused',
  CONSUMER = 'consumer',
}

export enum NonGraphedSourceKind {
  BARREL = 'barrel',
  BOOTSTRAP_STYLE = 'bootstrap-style',
  UNCLASSIFIED_SRC = 'unclassified-src',
}

export enum ViolationSeverity {
  ERROR = 'error',
  WARN = 'warn',
}

export enum BoundaryRuleName {
  NO_CIRCULAR_DEPENDENCY = 'no-circular-dependency',
  TIER_FLOW_LEFT_TO_RIGHT = 'tier-flow-left-to-right',
  SECTION_FLOW_TOP_TO_BOTTOM = 'section-flow-top-to-bottom',
  FEATURE_SLICE_ISOLATION = 'feature-slice-isolation',
  SERVER_NO_CLIENT_UI_OR_HOOKS = 'server-no-client-ui-or-hooks',
  CLIENT_NO_SERVER_IMPORTS = 'client-no-server-imports',
}

export enum ConnectorRelation {
  USED_BY = 'used-by',
  DEPENDS_ON = 'depends-on',
  VIOLATION_ACTIVE = 'violation-active',
  VIOLATION_AMBIENT = 'violation-ambient',
  AMBIENT = 'ambient',
  ROUTE_PAGE = 'route-page',
  ROUTE_MODAL = 'route-modal',
}

export interface BoundaryViolationItem {
  ruleName: BoundaryRuleName;
  severity: ViolationSeverity;
  fromPath: string;
  toPath: string;
  fromNodeId?: string;
  toNodeId?: string;
  comment: string;
  hint?: string;
}

export interface NonGraphedSourceItem {
  filePath: string;
  kind: NonGraphedSourceKind;
  reason: string;
}

export interface SrcGraphNode {
  id: string;
  label: string;
  shortName: string;
  sublabel: string;
  category: SrcLayerCategory;
  tier: DependencyTier;
  featureSlice?: string;
  memberFiles: string[];
  fileLoc: Record<string, number>;
  totalLoc: number;
  dependsOnIds: string[];
  usedByIds: string[];
  usedByFeatureLabels: string[];
  scopeStatus: ScopeHealthStatus;
  scopeBadgeLabel: string;
  scopedCallerLabel?: string;
  violationCount: number;
  isDynamicImport?: boolean;
  dynamicFiles?: string[];
  dynamicLoc?: number;
}

export interface TransitiveCallerImpact {
  nodeId: string;
  hopDistance: number;
}

export interface SrcGraphEdge {
  id: string;
  fromId: string;
  toId: string;
  isViolation: boolean;
  isDynamic?: boolean;
  ruleName?: BoundaryRuleName;
}

export interface BoundaryRuleSummaryItem {
  ruleName: BoundaryRuleName;
  severity: ViolationSeverity;
  comment: string;
}

export enum RoutePresentation {
  PAGE = 'page',
  MODAL = 'modal',
}

export interface SrcExtractedRouteItem {
  readonly fullPath: string;
  readonly parentPath?: string;
  readonly componentName: string;
  readonly componentFile: string;
  readonly componentFilePath: string;
  readonly targetNodeId: string;
  readonly domainKey: string;
  readonly isLazy: boolean;
  readonly presentation: RoutePresentation;
  readonly searchParamKeys?: readonly string[];
}

export interface AppRouteSummary {
  readonly id: string;
  readonly fullPath: string;
  readonly parentPath?: string;
  readonly title: string;
  readonly presentation: RoutePresentation;
  readonly targetNodeId: string;
  readonly domainKey: string;
  readonly componentName: string;
  readonly componentFile: string;
  readonly isLazy?: boolean;
  readonly description: string;
  readonly searchParamKeys?: readonly string[];
}

export interface SrcDependencyGraphPayload {
  nodes: SrcGraphNode[];
  edges: SrcGraphEdge[];
  routes?: SrcExtractedRouteItem[];
  violations: BoundaryViolationItem[];
  rules: BoundaryRuleSummaryItem[];
  sourceAudit: {
    unusedNodeIds: string[];
    unclassifiedSrcFiles: NonGraphedSourceItem[];
    barrelFiles: NonGraphedSourceItem[];
    bootstrapAndStyleFiles: NonGraphedSourceItem[];
  };
  summary: {
    totalSrcFiles: number;
    totalLoc: number;
    totalNodes: number;
    totalEdges: number;
    singleCallerCount: number;
    unusedCount: number;
    violationCount: number;
  };
}

export interface SvgCurveLine {
  id: string;
  d: string;
  relation: ConnectorRelation;
}

export interface SelectedFileEntry {
  fullPath: string;
  shortName: string;
  loc: number;
  isDynamic?: boolean;
}
