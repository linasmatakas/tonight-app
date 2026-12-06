import {
  DependencyTier,
  ScopeHealthStatus,
  SrcLayerCategory,
  type BoundaryViolationItem,
  type SrcGraphEdge,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { formatDomainLabel, getDomainKey } from './dependencyMapUtils';

export interface ProjectedDependencyGraph {
  nodes: SrcGraphNode[];
  edges: SrcGraphEdge[];
  violations: BoundaryViolationItem[];
  idRemap: Map<string, string>;
  collapsibleDomainKeys: Set<string>;
}

function isDomainPrivateNode(node: SrcGraphNode): boolean {
  return (
    node.tier === DependencyTier.ORCHESTRATION &&
    node.category !== SrcLayerCategory.STORE &&
    getDomainKey(node) !== undefined
  );
}

function formatPrivateSubfolders(nodes: readonly SrcGraphNode[]): string {
  const folders = (['state', 'services', 'utils'] as const).filter((dir) =>
    nodes.some((n) => n.memberFiles.some((f) => f.includes(`/${dir}/`))),
  );
  return folders.length > 1 ? `{${folders.join(',')}}/*` : `${folders[0] ?? 'private'}/*`;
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

function mergePrivateDomainNode(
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
  const scopeStatus = children.some((c) => c.scopeStatus === ScopeHealthStatus.UNUSED)
    ? ScopeHealthStatus.UNUSED
    : children.every((c) => c.scopeStatus === ScopeHealthStatus.SINGLE_CALLER)
      ? ScopeHealthStatus.SINGLE_CALLER
      : ScopeHealthStatus.SHARED;

  return {
    id,
    label: `Private: ${domainLabel} Private`,
    shortName: `${domainLabel} Private`,
    sublabel: `${formatPrivateSubfolders(children)} · ${memberFiles.length} files`,
    category: SrcLayerCategory.STATE,
    tier: DependencyTier.ORCHESTRATION,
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
 * View-layer projection collapsing each domain's multi-file Private logic
 * (`state/`, `services/`, `utils/`) into one `<Domain> Private` card unless expanded.
 */
export function projectCollapsedPrivateDomains(
  rawNodes: readonly SrcGraphNode[],
  rawEdges: readonly SrcGraphEdge[],
  rawViolations: readonly BoundaryViolationItem[],
  expandedPrivateDomains: ReadonlySet<string>,
): ProjectedDependencyGraph {
  const privateByDomain = new Map<string, SrcGraphNode[]>();
  for (const node of rawNodes) {
    if (isDomainPrivateNode(node)) {
      const key = getDomainKey(node)!;
      (privateByDomain.get(key) ?? privateByDomain.set(key, []).get(key)!).push(node);
    }
  }

  const collapsibleDomainKeys = new Set<string>();
  const collapsedByDomain = new Map<string, SrcGraphNode[]>();
  const idRemap = new Map<string, string>();

  for (const [domainKey, domainNodes] of privateByDomain.entries()) {
    if (domainNodes.length <= 1) {
      continue;
    }
    collapsibleDomainKeys.add(domainKey);
    if (!expandedPrivateDomains.has(domainKey)) {
      const mergedId = `private:${domainKey}`;
      collapsedByDomain.set(domainKey, domainNodes);
      domainNodes.forEach((child) => idRemap.set(child.id, mergedId));
    }
  }

  if (collapsedByDomain.size === 0) {
    return {
      nodes: [...rawNodes],
      edges: [...rawEdges],
      violations: [...rawViolations],
      idRemap,
      collapsibleDomainKeys,
    };
  }

  const remapId = (id: string) => idRemap.get(id) ?? id;
  const { edges, dependsOnById, usedById } = remapEdgesAndNeighbors(rawEdges, remapId);
  const emittedDomains = new Set<string>();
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
    const domainKey = getDomainKey(node)!;
    if (emittedDomains.has(domainKey)) {
      continue;
    }
    emittedDomains.add(domainKey);
    nodes.push(
      mergePrivateDomainNode(
        domainKey,
        mappedId,
        collapsedByDomain.get(domainKey)!,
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

  return { nodes, edges, violations, idRemap, collapsibleDomainKeys };
}
