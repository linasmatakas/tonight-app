import {
  ConnectorRelation,
  DependencyTier,
  RoutePresentation,
  SrcLayerCategory,
  type AppRouteSummary,
  type SelectedFileEntry,
  type SrcGraphEdge,
  type SrcGraphNode,
  type SvgCurveLine,
  type TransitiveCallerImpact,
} from '#storybook/overview/dependencyGraphTypes';
import {
  CATEGORY_META,
  type CategoryHeaderMeta,
} from './dependencyMapConfig';

export function isTypesOrDataCategory(category: SrcLayerCategory): boolean {
  return (
    category === SrcLayerCategory.TYPES || category === SrcLayerCategory.DATA
  );
}

export interface CategoryGroup {
  category: SrcLayerCategory;
  meta: CategoryHeaderMeta;
  items: SrcGraphNode[];
}

export function groupByCategory(items: SrcGraphNode[]): CategoryGroup[] {
  const map = new Map<SrcLayerCategory, SrcGraphNode[]>();
  for (const item of items) {
    const list = map.get(item.category) ?? [];
    list.push(item);
    map.set(item.category, list);
  }

  return Array.from(map.entries()).map(([category, groupItems]) => ({
    category,
    meta: CATEGORY_META[category],
    items: groupItems,
  }));
}

export interface DomainSpanGroup {
  key: string;
  label: string;
  relationHint: string;
  leftNodes: SrcGraphNode[];
  sharedNodes: SrcGraphNode[];
  privateNodes: SrcGraphNode[];
}

export interface LeftZonePartition {
  shellNodes: SrcGraphNode[];
  domainGroups: DomainSpanGroup[];
  serverNodes: SrcGraphNode[];
  sharedCol2Groups: CategoryGroup[];
}

function getDomainKey(node: SrcGraphNode): string | undefined {
  const domainFile = node.memberFiles.find((f) => f.startsWith('src/domains/'));
  if (!domainFile) {
    return undefined;
  }
  return domainFile.slice('src/domains/'.length).split('/')[0];
}

function formatDomainLabel(key: string): string {
  return `${key.charAt(0).toUpperCase()}${key.slice(1)}`;
}

interface DomainGraphStats {
  depth: number;
  dependentDomainsCount: number;
  relationHint: string;
}

function computeDomainGraphStats(
  allNodes: SrcGraphNode[],
  edges: SrcGraphEdge[]
): Map<string, DomainGraphStats> {
  const nodeById = new Map(allNodes.map((n) => [n.id, n]));
  const consumedDomainKeys = new Map<string, Set<string>>();
  const dependentDomainKeys = new Map<string, Set<string>>();
  const consumedLabelsByDomain = new Map<string, Set<string>>();
  const exportedKindsByDomain = new Map<string, Set<string>>();

  const allDomainKeys = new Set<string>();
  for (const node of allNodes) {
    const dk = getDomainKey(node);
    if (dk) {
      allDomainKeys.add(dk);
    }
  }

  for (const edge of edges) {
    const fromNode = nodeById.get(edge.fromId);
    const toNode = nodeById.get(edge.toId);
    if (!fromNode || !toNode) {
      continue;
    }
    const fromDomain = getDomainKey(fromNode);
    const toDomain = getDomainKey(toNode);
    if (!toDomain || fromDomain === toDomain) {
      continue;
    }

    if (fromDomain) {
      const consumed = consumedDomainKeys.get(fromDomain) ?? new Set<string>();
      consumed.add(toDomain);
      consumedDomainKeys.set(fromDomain, consumed);

      const dependents = dependentDomainKeys.get(toDomain) ?? new Set<string>();
      dependents.add(fromDomain);
      dependentDomainKeys.set(toDomain, dependents);

      const toLabel = formatDomainLabel(toDomain);
      const consumedLabels =
        consumedLabelsByDomain.get(fromDomain) ?? new Set<string>();
      consumedLabels.add(
        toNode.category === SrcLayerCategory.WIDGETS
          ? `${toLabel} Widgets`
          : toLabel
      );
      consumedLabelsByDomain.set(fromDomain, consumedLabels);

      if (
        toNode.category === SrcLayerCategory.STORE ||
        toNode.category === SrcLayerCategory.WIDGETS
      ) {
        const exported = exportedKindsByDomain.get(toDomain) ?? new Set<string>();
        exported.add(
          toNode.category === SrcLayerCategory.STORE ? 'Store' : 'Widgets'
        );
        exportedKindsByDomain.set(toDomain, exported);
      }
    }
  }

  // Longest downstream cross-domain dependency chain (with cycle guard)
  const depthMemo = new Map<string, number>();
  const computeDepth = (domain: string, visiting: Set<string>): number => {
    const cached = depthMemo.get(domain);
    if (cached !== undefined) {
      return cached;
    }
    if (visiting.has(domain)) {
      return 0;
    }
    visiting.add(domain);
    let maxChildDepth = -1;
    for (const target of consumedDomainKeys.get(domain) ?? []) {
      const childDepth = computeDepth(target, visiting);
      if (childDepth > maxChildDepth) {
        maxChildDepth = childDepth;
      }
    }
    visiting.delete(domain);
    const depth = maxChildDepth + 1;
    depthMemo.set(domain, depth);
    return depth;
  };

  const stats = new Map<string, DomainGraphStats>();
  for (const key of allDomainKeys) {
    const depth = computeDepth(key, new Set<string>());
    const dependentDomainsCount = dependentDomainKeys.get(key)?.size ?? 0;
    const consumed = Array.from(consumedLabelsByDomain.get(key) ?? []).sort();
    const exported = Array.from(exportedKindsByDomain.get(key) ?? []).sort();

    let relationHint: string;
    if (consumed.length === 0 && exported.length === 0) {
      relationHint = 'Standalone (0 domain deps)';
    } else if (consumed.length === 0) {
      relationHint = `Foundation (0 domain deps · Exports: ${exported.join(', ')})`;
    } else if (exported.length > 0) {
      relationHint = `Consumes: ${consumed.join(', ')} · Exports: ${exported.join(', ')}`;
    } else {
      relationHint = `Consumes: ${consumed.join(', ')}`;
    }

    stats.set(key, {
      depth,
      dependentDomainsCount,
      relationHint,
    });
  }

  return stats;
}

export function partitionLeftZoneGroups(
  visibleLeftNodes: SrcGraphNode[],
  allNodes: SrcGraphNode[],
  edges: SrcGraphEdge[]
): LeftZonePartition {
  const shellNodes: SrcGraphNode[] = [];
  const serverNodes: SrcGraphNode[] = [];
  const sharedCol2Nodes: SrcGraphNode[] = [];
  const domainMap = new Map<
    string,
    { leftNodes: SrcGraphNode[]; rightNodes: SrcGraphNode[] }
  >();

  for (const node of visibleLeftNodes) {
    if (node.category === SrcLayerCategory.SHELL) {
      shellNodes.push(node);
      continue;
    }
    if (node.category === SrcLayerCategory.SERVER) {
      serverNodes.push(node);
      continue;
    }

    const domainKey = getDomainKey(node);
    if (domainKey) {
      const entry = domainMap.get(domainKey) ?? {
        leftNodes: [],
        rightNodes: [],
      };
      if (node.tier === DependencyTier.CONSUMERS) {
        entry.leftNodes.push(node);
      } else {
        entry.rightNodes.push(node);
      }
      domainMap.set(domainKey, entry);
      continue;
    }

    if (node.tier === DependencyTier.ORCHESTRATION) {
      sharedCol2Nodes.push(node);
    }
  }

  const domainStats = computeDomainGraphStats(allNodes, edges);

  const sortedDomainKeys = Array.from(domainMap.keys()).sort((a, b) => {
    const aStats = domainStats.get(a);
    const bStats = domainStats.get(b);
    const depthDiff = (bStats?.depth ?? 0) - (aStats?.depth ?? 0);
    if (depthDiff !== 0) {
      return depthDiff;
    }
    const depDiff =
      (aStats?.dependentDomainsCount ?? 0) -
      (bStats?.dependentDomainsCount ?? 0);
    if (depDiff !== 0) {
      return depDiff;
    }
    return a.localeCompare(b);
  });

  const domainGroups: DomainSpanGroup[] = sortedDomainKeys.map((key) => {
    const entry = domainMap.get(key)!;

    const sharedNodes = entry.rightNodes.filter(
      (n) => n.category === SrcLayerCategory.STORE
    );
    const privateNodes = entry.rightNodes.filter(
      (n) => n.category !== SrcLayerCategory.STORE
    );

    return {
      key,
      label: formatDomainLabel(key),
      relationHint: domainStats.get(key)?.relationHint ?? 'Feature Domain',
      leftNodes: entry.leftNodes,
      sharedNodes,
      privateNodes,
    };
  });

  return {
    shellNodes,
    domainGroups,
    serverNodes,
    sharedCol2Groups: groupByCategory(sharedCol2Nodes),
  };
}

/**
 * Computes shortest hop distances from direct neighbor IDs via BFS.
 */
export function computeHopDistances(
  startIds: string[],
  nodeById: Map<string, SrcGraphNode>,
  getNextIds: (node: SrcGraphNode) => string[],
  excludeId: string
): Map<string, number> {
  const hopMap = new Map<string, number>();
  const queue: { id: string; hop: number }[] = [];

  for (const directId of startIds) {
    hopMap.set(directId, 1);
    queue.push({ id: directId, hop: 1 });
  }

  while (queue.length > 0) {
    const { id, hop } = queue.shift()!;
    const node = nodeById.get(id);
    if (!node) {
      continue;
    }
    for (const nextId of getNextIds(node)) {
      if (!hopMap.has(nextId) && nextId !== excludeId) {
        hopMap.set(nextId, hop + 1);
        queue.push({ id: nextId, hop: hop + 1 });
      }
    }
  }

  return hopMap;
}

/**
 * Splits visible direct and transitive neighbors from a BFS hop map.
 */
export function partitionVisibleNeighbors(params: {
  directIds: string[];
  hopMap: Map<string, number>;
  nodeById: Map<string, SrcGraphNode>;
  showTypesAndData: boolean;
  showTransitive: boolean;
}): {
  direct: string[];
  transitive: TransitiveCallerImpact[];
  activeIds: string[];
} {
  const { directIds, hopMap, nodeById, showTypesAndData, showTransitive } = params;
  const isIncluded = (id: string): boolean => {
    const node = nodeById.get(id);
    return (
      node !== undefined &&
      (showTypesAndData || !isTypesOrDataCategory(node.category))
    );
  };

  const direct = directIds.filter(isIncluded);
  const transitive: TransitiveCallerImpact[] = [];

  if (showTransitive) {
    for (const [nodeId, hopDistance] of hopMap.entries()) {
      if (hopDistance > 1 && isIncluded(nodeId)) {
        transitive.push({ nodeId, hopDistance });
      }
    }
    transitive.sort((a, b) => a.hopDistance - b.hopDistance);
  }

  return {
    direct,
    transitive,
    activeIds: showTransitive
      ? [...direct, ...transitive.map((entry) => entry.nodeId)]
      : direct,
  };
}

/**
 * Computes a clean folder prefix badge and short file names with LOC counts
 * for the 1st column of the Selected Node Inspector.
 */
export function extractFolderPrefixAndFiles(node: SrcGraphNode): {
  folderPrefix: string;
  fileEntries: SelectedFileEntry[];
} {
  const files = node.memberFiles;
  if (files.length === 0) {
    return { folderPrefix: '', fileEntries: [] };
  }

  const toEntry = (fullPath: string, shortName: string): SelectedFileEntry => ({
    fullPath,
    shortName,
    loc: node.fileLoc[fullPath] ?? 0,
    isDynamic: Boolean(node.dynamicFiles?.includes(fullPath)),
  });

  if (node.category === SrcLayerCategory.SERVER) {
    return {
      folderPrefix: 'server.ts + server/',
      fileEntries: files.map((f) =>
        toEntry(f, f.startsWith('server/') ? f.slice('server/'.length) : f)
      ),
    };
  }

  if (node.category === SrcLayerCategory.SHELL) {
    return {
      folderPrefix: 'src/App.tsx + src/components/shell/',
      fileEntries: files.map((f) =>
        toEntry(
          f,
          f.startsWith('src/components/shell/')
            ? f.slice('src/components/shell/'.length)
            : f.startsWith('src/')
              ? f.slice('src/'.length)
              : f
        )
      ),
    };
  }

  if (files.length === 1) {
    const single = files[0]!;
    const lastSlash = single.lastIndexOf('/');
    if (lastSlash === -1) {
      return { folderPrefix: './', fileEntries: [toEntry(single, single)] };
    }
    return {
      folderPrefix: single.slice(0, lastSlash + 1),
      fileEntries: [toEntry(single, single.slice(lastSlash + 1))],
    };
  }

  const splitPaths = files.map((f) => f.split('/'));
  const firstDirParts = splitPaths[0]!.slice(0, -1);
  let commonLen = firstDirParts.length;

  for (const parts of splitPaths.slice(1)) {
    const dirParts = parts.slice(0, -1);
    let i = 0;
    while (
      i < commonLen &&
      i < dirParts.length &&
      dirParts[i] === firstDirParts[i]
    ) {
      i += 1;
    }
    commonLen = i;
  }

  const prefix =
    commonLen > 0 ? `${firstDirParts.slice(0, commonLen).join('/')}/` : '';
  return {
    folderPrefix: prefix || './',
    fileEntries: files.map((f) =>
      toEntry(f, prefix && f.startsWith(prefix) ? f.slice(prefix.length) : f)
    ),
  };
}

export function computeInspectorFlexWeights(params: {
  fileAndViolationWeight: number;
  usedByCount: number;
  dependsOnCount: number;
}): {
  col1FlexWeight: string;
  col2FlexWeight: string;
  col3FlexWeight: string;
} {
  const { fileAndViolationWeight, usedByCount, dependsOnCount } = params;

  const col1FlexWeight =
    fileAndViolationWeight > 8
      ? 'lg:flex-[1.6]'
      : fileAndViolationWeight > 3
        ? 'lg:flex-[1.3]'
        : 'lg:flex-[1.1]';

  const col2FlexWeight =
    usedByCount > 8
      ? 'lg:flex-[1.8]'
      : usedByCount > 3
        ? 'lg:flex-[1.3]'
        : 'lg:flex-[0.9]';

  const col3FlexWeight =
    dependsOnCount > 10
      ? 'lg:flex-[2.2]'
      : dependsOnCount > 4
        ? 'lg:flex-[1.5]'
        : 'lg:flex-[1]';

  return { col1FlexWeight, col2FlexWeight, col3FlexWeight };
}

export function computeConnectorBezierLines(params: {
  container: HTMLDivElement;
  edges: SrcGraphEdge[];
  nodeById: Map<string, SrcGraphNode>;
  nodeElementRefs: Map<string, HTMLButtonElement>;
  selectedNode: SrcGraphNode | undefined;
  showTypesAndData: boolean;
}): SvgCurveLine[] {
  const {
    container,
    edges,
    nodeById,
    nodeElementRefs,
    selectedNode,
    showTypesAndData,
  } = params;

  const containerRect = container.getBoundingClientRect();
  const nextLines: SvgCurveLine[] = [];

  for (const edge of edges) {
    const fromNode = nodeById.get(edge.fromId);
    const toNode = nodeById.get(edge.toId);
    if (!fromNode || !toNode) {
      continue;
    }
    if (
      !showTypesAndData &&
      (isTypesOrDataCategory(fromNode.category) ||
        isTypesOrDataCategory(toNode.category))
    ) {
      continue;
    }

    const isOutgoingFromSelected =
      selectedNode !== undefined && edge.fromId === selectedNode.id;
    const isIncomingToSelected =
      selectedNode !== undefined && edge.toId === selectedNode.id;
    const isConnectedToSelected =
      isOutgoingFromSelected || isIncomingToSelected;

    if (selectedNode && !isConnectedToSelected) {
      continue;
    }

    const fromEl = nodeElementRefs.get(edge.fromId);
    const toEl = nodeElementRefs.get(edge.toId);
    if (!fromEl || !toEl) {
      continue;
    }

    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();

    const isSameColumn = Math.abs(fromRect.left - toRect.left) < 28;
    let d = '';

    if (isSameColumn) {
      const startX = fromRect.right - containerRect.left;
      const startY = fromRect.top + fromRect.height / 2 - containerRect.top;
      const endX = toRect.right - containerRect.left;
      const endY = toRect.top + toRect.height / 2 - containerRect.top;
      const arcOffset = Math.min(
        42,
        Math.max(20, Math.abs(endY - startY) * 0.22)
      );
      d = `M ${startX} ${startY} C ${startX + arcOffset} ${startY}, ${endX + arcOffset} ${endY}, ${endX} ${endY}`;
    } else {
      const fromRight = fromRect.left < toRect.left;
      const startX =
        (fromRight ? fromRect.right : fromRect.left) - containerRect.left;
      const startY = fromRect.top + fromRect.height / 2 - containerRect.top;
      const endX =
        (fromRight ? toRect.left : toRect.right) - containerRect.left;
      const endY = toRect.top + toRect.height / 2 - containerRect.top;

      const deltaX = Math.max(40, Math.abs(endX - startX) * 0.42);
      const ctrl1X = fromRight ? startX + deltaX : startX - deltaX;
      const ctrl2X = fromRight ? endX - deltaX : endX + deltaX;

      d = `M ${startX} ${startY} C ${ctrl1X} ${startY}, ${ctrl2X} ${endY}, ${endX} ${endY}`;
    }

    const relation: ConnectorRelation = edge.isViolation
      ? isConnectedToSelected
        ? ConnectorRelation.VIOLATION_ACTIVE
        : ConnectorRelation.VIOLATION_AMBIENT
      : isIncomingToSelected
        ? ConnectorRelation.USED_BY
        : isOutgoingFromSelected
          ? ConnectorRelation.DEPENDS_ON
          : ConnectorRelation.AMBIENT;

    nextLines.push({
      id: edge.id,
      d,
      relation,
    });
  }

  return nextLines;
}

/**
 * Computes left-gutter Bezier routing arrows from App Shell (Router) to top-level
 * domain routes, and from parent routes to nested modal/child routes.
 */
export function computeRouteArrowLines(params: {
  container: HTMLDivElement;
  routes: readonly AppRouteSummary[];
  nodeElementRefs: Map<string, HTMLButtonElement>;
  routeElementRefs: Map<string, HTMLButtonElement>;
  showRoutes: boolean;
}): SvgCurveLine[] {
  const { container, routes, nodeElementRefs, routeElementRefs, showRoutes } =
    params;
  if (!showRoutes || routes.length === 0) {
    return [];
  }

  const containerRect = container.getBoundingClientRect();
  const lines: SvgCurveLine[] = [];

  for (const route of routes) {
    const sourceEl = route.parentPath
      ? routeElementRefs.get(route.parentPath)
      : nodeElementRefs.get('shell:app');
    const targetEl = routeElementRefs.get(route.fullPath);
    if (!sourceEl || !targetEl) {
      continue;
    }

    const fromRect = sourceEl.getBoundingClientRect();
    const toRect = targetEl.getBoundingClientRect();

    const startX = fromRect.left - containerRect.left;
    const startY = fromRect.top + fromRect.height / 2 - containerRect.top;
    const endX = toRect.left - containerRect.left - 3;
    const endY = toRect.top + toRect.height / 2 - containerRect.top;

    const gutterPull = route.parentPath ? 14 : 22;
    const arcX = Math.max(4, Math.min(startX, endX) - gutterPull);
    const d = `M ${startX} ${startY} C ${arcX} ${startY}, ${arcX} ${endY}, ${endX} ${endY}`;

    lines.push({
      id: `route-arrow:${route.parentPath ?? 'shell:app'}->${route.fullPath}`,
      d,
      relation:
        route.presentation === RoutePresentation.MODAL
          ? ConnectorRelation.ROUTE_MODAL
          : ConnectorRelation.ROUTE_PAGE,
    });
  }

  return lines;
}
