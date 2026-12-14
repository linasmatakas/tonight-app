import {
  DependencyTier,
  ScopeHealthStatus,
  SrcLayerCategory,
  type AppRouteSummary,
  type BoundaryViolationItem,
  type SrcGraphEdge,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { formatDomainLabel, getDomainKey } from './dependencyMapUtils';

export enum DomainGroupKind {
  UI = 'ui',
  WIDGETS = 'widgets',
  PRIVATE = 'private',
}

export function buildDomainGroupKey(kind: DomainGroupKind, domainKey: string): string {
  return `${kind}:${domainKey}`;
}

export interface ProjectedDependencyGraph {
  nodes: SrcGraphNode[];
  edges: SrcGraphEdge[];
  violations: BoundaryViolationItem[];
  routes: AppRouteSummary[];
  idRemap: Map<string, string>;
  collapsibleGroupKeys: Set<string>;
}

function resolveNodeGroup(node: SrcGraphNode): { kind: DomainGroupKind; domainKey: string } | undefined {
  const domainKey = getDomainKey(node);
  if (!domainKey) {
    return undefined;
  }
  if (node.category === SrcLayerCategory.FEATURES) {
    return { kind: DomainGroupKind.UI, domainKey };
  }
  if (node.category === SrcLayerCategory.WIDGETS) {
    return { kind: DomainGroupKind.WIDGETS, domainKey };
  }
  if (node.tier === DependencyTier.ORCHESTRATION && node.category !== SrcLayerCategory.STORE) {
    return { kind: DomainGroupKind.PRIVATE, domainKey };
  }
  return undefined;
}

function formatGroupSublabel(kind: DomainGroupKind, children: readonly SrcGraphNode[], fileCount: number): string {
  if (kind === DomainGroupKind.UI) {
    return `ui/* · ${fileCount} files`;
  }
  if (kind === DomainGroupKind.WIDGETS) {
    return `widgets/* · ${fileCount} files`;
  }
  const folders = (['state', 'services', 'utils'] as const).filter((dir) =>
    children.some((n) => n.memberFiles.some((f) => f.includes(`/${dir}/`))),
  );
  const folderHint = folders.length > 1 ? `{${folders.join(',')}}/*` : `${folders[0] ?? 'private'}/*`;
  return `${folderHint} · ${fileCount} files`;
}

function remapEdgesAndNeighbors(rawEdges: readonly SrcGraphEdge[], remapId: (id: string) => string) {
  const edgeMap = new Map<string, SrcGraphEdge>();
  const dependsOnById = new Map<string, Set<string>>();
  const usedById = new Map<string, Set<string>>();

  for (const edge of rawEdges) {
    const fromId = remapId(edge.fromId);
    const toId = remapId(edge.toId);
    if (fromId === toId) {
      continue;
    }

    const key = `${fromId}->${toId}`;
    const prev = edgeMap.get(key);
    edgeMap.set(key, {
      id: key,
      fromId,
      toId,
      isViolation: Boolean(prev?.isViolation || edge.isViolation),
      isDynamic: prev ? Boolean(prev.isDynamic && edge.isDynamic) : edge.isDynamic,
      ruleName: prev?.ruleName ?? edge.ruleName,
    });

    (dependsOnById.get(fromId) ?? dependsOnById.set(fromId, new Set()).get(fromId)!).add(toId);
    (usedById.get(toId) ?? usedById.set(toId, new Set()).get(toId)!).add(fromId);
  }

  return { edges: Array.from(edgeMap.values()), dependsOnById, usedById };
}

function mergeDomainGroupNode(
  kind: DomainGroupKind,
  domainKey: string,
  id: string,
  children: readonly SrcGraphNode[],
  dependsOnIds: string[],
  usedByIds: string[],
): SrcGraphNode {
  const domainLabel = formatDomainLabel(domainKey);
  const memberFiles = children.flatMap((c) => c.memberFiles).sort();
  const fileLoc = Object.assign({}, ...children.map((c) => c.fileLoc)) as Record<string, number>;
  const dynamicFiles = children.flatMap((c) => c.dynamicFiles ?? []);
  const dynamicLoc = children.reduce((sum, c) => sum + (c.dynamicLoc ?? 0), 0);

  const kindMeta: Record<
    DomainGroupKind,
    { labelPrefix: string; shortSuffix: string; category: SrcLayerCategory; tier: DependencyTier }
  > = {
    [DomainGroupKind.UI]: {
      labelPrefix: 'UI',
      shortSuffix: 'UI',
      category: SrcLayerCategory.FEATURES,
      tier: DependencyTier.CONSUMERS,
    },
    [DomainGroupKind.WIDGETS]: {
      labelPrefix: 'Widget',
      shortSuffix: 'Widgets',
      category: SrcLayerCategory.WIDGETS,
      tier: DependencyTier.CONSUMERS,
    },
    [DomainGroupKind.PRIVATE]: {
      labelPrefix: 'Private',
      shortSuffix: 'Private',
      category: SrcLayerCategory.STATE,
      tier: DependencyTier.ORCHESTRATION,
    },
  };

  const meta = kindMeta[kind];
  let scopeStatus = ScopeHealthStatus.SHARED;
  if (kind === DomainGroupKind.UI) {
    scopeStatus = ScopeHealthStatus.CONSUMER;
  } else if (usedByIds.length === 0) {
    scopeStatus = ScopeHealthStatus.UNUSED;
  } else if (usedByIds.length === 1) {
    scopeStatus = ScopeHealthStatus.SINGLE_CALLER;
  }

  return {
    id,
    label: `${meta.labelPrefix}: ${domainLabel} ${meta.shortSuffix}`,
    shortName: `${domainLabel} ${meta.shortSuffix}`,
    sublabel: formatGroupSublabel(kind, children, memberFiles.length),
    category: meta.category,
    tier: meta.tier,
    featureSlice: domainLabel,
    memberFiles,
    fileLoc,
    totalLoc: children.reduce((sum, c) => sum + c.totalLoc, 0),
    dependsOnIds,
    usedByIds,
    usedByFeatureLabels: Array.from(new Set(children.flatMap((c) => c.usedByFeatureLabels))),
    scopeStatus,
    scopeBadgeLabel: `${children.length} modules`,
    violationCount: children.reduce((sum, c) => sum + c.violationCount, 0),
    isDynamicImport: children.some((c) => c.isDynamicImport),
    dynamicFiles: dynamicFiles.length > 0 ? dynamicFiles : undefined,
    dynamicLoc: dynamicLoc > 0 ? dynamicLoc : undefined,
  };
}

/**
 * View-layer projection collapsing each domain's multi-file `UI`, `Widgets`,
 * and `Private` (`state/`, `services/`, `utils/`) groups into single cards
 * unless expanded, remapping edges, neighbors, violations, and route targets.
 */
export function projectCollapsedDomainGroups(
  rawNodes: readonly SrcGraphNode[],
  rawEdges: readonly SrcGraphEdge[],
  rawViolations: readonly BoundaryViolationItem[],
  rawRoutes: readonly AppRouteSummary[],
  expandedGroups: ReadonlySet<string>,
): ProjectedDependencyGraph {
  const nodesByGroup = new Map<string, { kind: DomainGroupKind; domainKey: string; children: SrcGraphNode[] }>();

  for (const node of rawNodes) {
    const group = resolveNodeGroup(node);
    if (!group) {
      continue;
    }
    const groupKey = buildDomainGroupKey(group.kind, group.domainKey);
    const entry = nodesByGroup.get(groupKey) ?? { ...group, children: [] };
    entry.children.push(node);
    nodesByGroup.set(groupKey, entry);
  }

  const collapsibleGroupKeys = new Set<string>();
  const collapsedByGroup = new Map<string, { kind: DomainGroupKind; domainKey: string; children: SrcGraphNode[] }>();
  const idRemap = new Map<string, string>();

  for (const [groupKey, entry] of nodesByGroup.entries()) {
    if (entry.children.length <= 1) {
      continue;
    }
    collapsibleGroupKeys.add(groupKey);
    if (!expandedGroups.has(groupKey)) {
      collapsedByGroup.set(groupKey, entry);
      entry.children.forEach((child) => idRemap.set(child.id, groupKey));
    }
  }

  if (collapsedByGroup.size === 0) {
    return {
      nodes: [...rawNodes],
      edges: [...rawEdges],
      violations: [...rawViolations],
      routes: [...rawRoutes],
      idRemap,
      collapsibleGroupKeys,
    };
  }

  const remapId = (id: string) => idRemap.get(id) ?? id;
  const { edges, dependsOnById, usedById } = remapEdgesAndNeighbors(rawEdges, remapId);
  const emittedGroups = new Set<string>();
  const nodes: SrcGraphNode[] = [];

  for (const node of rawNodes) {
    const mappedId = idRemap.get(node.id);
    if (!mappedId) {
      nodes.push({
        ...node,
        dependsOnIds: Array.from(dependsOnById.get(node.id) ?? []),
        usedByIds: Array.from(usedById.get(node.id) ?? []),
      });
      continue;
    }
    if (emittedGroups.has(mappedId)) {
      continue;
    }
    emittedGroups.add(mappedId);
    const entry = collapsedByGroup.get(mappedId)!;
    nodes.push(
      mergeDomainGroupNode(
        entry.kind,
        entry.domainKey,
        mappedId,
        entry.children,
        Array.from(dependsOnById.get(mappedId) ?? []),
        Array.from(usedById.get(mappedId) ?? []),
      ),
    );
  }

  const violations = rawViolations.map((v) => ({
    ...v,
    fromNodeId: v.fromNodeId ? remapId(v.fromNodeId) : undefined,
    toNodeId: v.toNodeId ? remapId(v.toNodeId) : undefined,
  }));

  const routes = rawRoutes.map((route) => ({
    ...route,
    targetNodeId: remapId(route.targetNodeId),
  }));

  return { nodes, edges, violations, routes, idRemap, collapsibleGroupKeys };
}
