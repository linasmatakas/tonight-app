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
