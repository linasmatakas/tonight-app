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

declare module 'virtual:ui-argtypes-meta' {
  export interface UiComponentArgTypesMeta {
    isFormControl: boolean;
    enumProps: Record<string, string>;
    booleanProps: string[];
    textProps: string[];
  }

  const payload: Record<string, UiComponentArgTypesMeta>;
  export default payload;
}

declare module 'virtual:theme-tokens' {
  import type { ScrapedThemeData } from './themeOverview/themeTokensTypes';

  const payload: ScrapedThemeData;
  export default payload;
}

declare module 'virtual:db-lineage' {
  import type { DbLineagePayload } from './dbLineageTypes';

  const payload: DbLineagePayload;
  export default payload;
}
