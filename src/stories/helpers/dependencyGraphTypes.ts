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
  HOOKS = 'hooks',
  CONTEXT = 'context',
  API = 'api',
  SERVICES = 'services',
  UI = 'ui',
  SCHEMAS = 'schemas',
  UTILS = 'utils',
  DATA = 'data',
  TYPES = 'types',
}

export enum ScopeHealthStatus {
  SHARED = 'shared',
  SINGLE_CALLER = 'single-feature',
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
  SERVER_NO_CLIENT_UI_OR_HOOKS = 'server-no-client-ui-or-hooks',
  CLIENT_NO_SERVER_IMPORTS = 'client-no-server-imports',
  UI_LAYER_PURITY = 'ui-layer-purity',
  UTILS_SCHEMAS_PURITY = 'utils-schemas-purity',
  HOOKS_SERVICES_NO_FEATURE_IMPORTS = 'hooks-services-no-feature-imports',
  TYPES_LAYER_FOUNDATION = 'types-layer-foundation',
  FEATURE_SLICE_ISOLATION = 'feature-slice-isolation',
}

export enum ConnectorRelation {
  USED_BY = 'used-by',
  DEPENDS_ON = 'depends-on',
  VIOLATION_ACTIVE = 'violation-active',
  VIOLATION_AMBIENT = 'violation-ambient',
  AMBIENT = 'ambient',
}

export interface BoundaryViolationItem {
  ruleName: BoundaryRuleName | string;
  severity: ViolationSeverity;
  fromPath: string;
  toPath: string;
  fromNodeId?: string;
  toNodeId?: string;
  comment: string;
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
  scopedFeatureLabel?: string;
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
  ruleName?: BoundaryRuleName | string;
}

export interface SrcDependencyGraphPayload {
  nodes: SrcGraphNode[];
  edges: SrcGraphEdge[];
  violations: BoundaryViolationItem[];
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
    singleFeatureScopedCount: number;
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
