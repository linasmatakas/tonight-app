declare module 'virtual:dependency-graph' {
  import type {
    BoundaryRuleName,
    BoundaryViolationItem,
    DependencyTier,
    NonGraphedSourceItem,
    NonGraphedSourceKind,
    ScopeHealthStatus,
    SrcDependencyGraphPayload,
    SrcGraphEdge,
    SrcGraphNode,
    SrcLayerCategory,
    ViolationSeverity,
  } from './dependencyGraphTypes';

  export type {
    BoundaryRuleName,
    BoundaryViolationItem,
    DependencyTier,
    NonGraphedSourceItem,
    NonGraphedSourceKind,
    ScopeHealthStatus,
    SrcDependencyGraphPayload,
    SrcGraphEdge,
    SrcGraphNode,
    SrcLayerCategory,
    ViolationSeverity,
  };

  const payload: SrcDependencyGraphPayload;
  export default payload;
}

declare module 'virtual:api-contracts' {
  import type { ApiContractsPayload } from './apiContractsTypes';

  const payload: ApiContractsPayload;
  export default payload;
}

declare module 'virtual:knip-report' {
  import type { KnipAuditPayload } from './knipTypes';

  const payload: KnipAuditPayload;
  export default payload;
}
