import type React from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BoundaryRuleName,
  DependencyTier,
  ScopeHealthStatus,
  type AppRouteSummary,
  type BoundaryViolationItem,
  type SelectedFileEntry,
  type SrcDependencyGraphPayload,
  type SrcGraphNode,
  type SvgCurveLine,
  type TransitiveCallerImpact,
} from '#storybook/overview/dependencyGraphTypes';
import { DEPENDENCY_MAP_DEFAULTS } from './dependencyMapConfig';
import {
  computeConnectorBezierLines,
  computeHopDistances,
  computeInspectorFlexWeights,
  computeRouteArrowLines,
  extractFolderPrefixAndFiles,
  groupByCategory,
  isTypesOrDataCategory,
  partitionLeftZoneGroups,
  partitionVisibleNeighbors,
} from './dependencyMapUtils';
import { projectCollapsedDomainGroups } from './domainGroupProjection';

export interface DependencyMapViewState {
  showTypesAndData: boolean;
  showLoc: boolean;
  showRoutes: boolean;
  routesByNodeId: Map<string, AppRouteSummary[]>;
  routesByDomainKey: Map<string, AppRouteSummary[]>;
  hideUnconnected: boolean;
  showTransitive: boolean;
  showRulesModal: boolean;
  inspectorHeight: number;
  expandedDomainGroups: ReadonlySet<string>;
  collapsibleDomainGroups: ReadonlySet<string>;
  allDomainGroupsExpanded: boolean;
}

export interface DependencyMapSelection {
  selectedNode: SrcGraphNode | undefined;
  selectedFileInfo: {
    folderPrefix: string;
    fileEntries: SelectedFileEntry[];
  };
  selectedNodeViolations: BoundaryViolationItem[];
  activeUsedByIds: string[];
  directCallerIds: string[];
  transitiveCallerEntries: TransitiveCallerImpact[];
  callerImpactMap: Map<string, number>;
  activeDependsOnIds: string[];
  directDependsOnIds: string[];
  transitiveDependsOnEntries: TransitiveCallerImpact[];
  dependsImpactMap: Map<string, number>;
  usedBySet: Set<string>;
  dependsOnSet: Set<string>;
  violationRuleByNeighborId: Map<string, string>;
  inspectorFlexWeights: {
    col1FlexWeight: string;
    col2FlexWeight: string;
    col3FlexWeight: string;
  };
  navigationTrail: string[];
}

export interface DependencyMapActions {
  actionSelectNode: (nodeId: string) => () => void;
  actionClearSelection: () => void;
  actionClearTrail: () => void;
  actionSetInspectorHeight: (height: number) => void;
  actionToggleShowTypesAndData: () => void;
  actionToggleShowLoc: () => void;
  actionToggleShowRoutes: () => void;
  actionToggleHideUnconnected: () => void;
  actionToggleShowTransitive: () => void;
  actionToggleRulesModal: () => void;
  actionToggleDomainGroup: (groupKey: string) => () => void;
  actionToggleAllDomainGroups: () => void;
  registerNodeRef: (nodeId: string) => (element: Parameters<React.RefCallback<HTMLButtonElement>>[0]) => void;
  registerRouteRef: (routePath: string) => (element: Parameters<React.RefCallback<HTMLElement>>[0]) => void;
}

export function useDependencyMapState(
  graphPayload: SrcDependencyGraphPayload,
  registeredRoutes: readonly AppRouteSummary[] = [],
) {
  const { nodes: rawNodes, edges: rawEdges, violations: rawViolations, rules, sourceAudit, summary } = graphPayload;

  const [expandedDomainGroups, setExpandedDomainGroups] = useState<Set<string>>(() => new Set());

  const projected = useMemo(
    () => projectCollapsedDomainGroups(rawNodes, rawEdges, rawViolations, registeredRoutes, expandedDomainGroups),
    [rawNodes, rawEdges, rawViolations, registeredRoutes, expandedDomainGroups],
  );
  const { nodes, edges, violations, routes: projectedRoutes, collapsibleGroupKeys } = projected;
  const allDomainGroupsExpanded =
    collapsibleGroupKeys.size > 0 &&
    Array.from(collapsibleGroupKeys).every((groupKey) => expandedDomainGroups.has(groupKey));

  const nodeById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const routesByNodeId = useMemo(() => {
    const map = new Map<string, AppRouteSummary[]>();
    for (const route of projectedRoutes) {
      const existing = map.get(route.targetNodeId);
      if (existing) {
        existing.push(route);
      } else {
        map.set(route.targetNodeId, [route]);
      }
    }
    return map;
  }, [projectedRoutes]);

  const routesByDomainKey = useMemo(() => {
    const map = new Map<string, AppRouteSummary[]>();
    for (const route of projectedRoutes) {
      const existing = map.get(route.domainKey);
      if (existing) {
        existing.push(route);
      } else {
        map.set(route.domainKey, [route]);
      }
    }
    return map;
  }, [projectedRoutes]);

  const [selectedNodeId, setSelectedNodeId] = useState<string | undefined>(
    DEPENDENCY_MAP_DEFAULTS.defaultSelectedNodeId,
  );
  const [showTypesAndData, setShowTypesAndData] = useState<boolean>(DEPENDENCY_MAP_DEFAULTS.defaultShowTypesAndData);
  const [showLoc, setShowLoc] = useState<boolean>(DEPENDENCY_MAP_DEFAULTS.defaultShowLoc);
  const [showRoutes, setShowRoutes] = useState<boolean>(DEPENDENCY_MAP_DEFAULTS.defaultShowRoutes);
  const [hideUnconnected, setHideUnconnected] = useState<boolean>(DEPENDENCY_MAP_DEFAULTS.defaultHideUnconnected);
  const [showTransitive, setShowTransitive] = useState<boolean>(
    DEPENDENCY_MAP_DEFAULTS.defaultShowTransitiveBlastRadius,
  );
  const [showRulesModal, setShowRulesModal] = useState<boolean>(DEPENDENCY_MAP_DEFAULTS.defaultShowRulesModal);
  const [inspectorHeight, setInspectorHeight] = useState<number>(112);
  const [navigationTrail, setNavigationTrail] = useState<string[]>([]);
  const [svgLines, setSvgLines] = useState<SvgCurveLine[]>([]);
  const [routeSvgLines, setRouteSvgLines] = useState<SvgCurveLine[]>([]);

  const scrollViewportRef = useRef<HTMLDivElement>(undefined);
  const boardRef = useRef<HTMLDivElement>(undefined);
  const nodeElementRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const routeElementRefs = useRef<Map<string, HTMLElement>>(new Map());

  const typesAndDataCount = useMemo(() => rawNodes.filter((n) => isTypesOrDataCategory(n.category)).length, [rawNodes]);

  const activeSingleCallerCount = useMemo(
    () =>
      rawNodes.filter(
        (n) =>
          (showTypesAndData || !isTypesOrDataCategory(n.category)) && n.scopeStatus === ScopeHealthStatus.SINGLE_CALLER,
      ).length,
    [rawNodes, showTypesAndData],
  );

  const selectedNode = selectedNodeId ? nodeById.get(selectedNodeId) : undefined;

  const callerImpactMap = useMemo(
    () =>
      selectedNode
        ? computeHopDistances(selectedNode.usedByIds, nodeById, (n) => n.usedByIds, selectedNode.id)
        : new Map<string, number>(),
    [selectedNode, nodeById],
  );

  const dependsImpactMap = useMemo(
    () =>
      selectedNode
        ? computeHopDistances(selectedNode.dependsOnIds, nodeById, (n) => n.dependsOnIds, selectedNode.id)
        : new Map<string, number>(),
    [selectedNode, nodeById],
  );

  const callerNeighbors = useMemo(
    () =>
      selectedNode
        ? partitionVisibleNeighbors({
            directIds: selectedNode.usedByIds,
            hopMap: callerImpactMap,
            nodeById,
            showTypesAndData,
            showTransitive,
          })
        : { direct: [], transitive: [], activeIds: [] },
    [selectedNode, callerImpactMap, nodeById, showTypesAndData, showTransitive],
  );

  const dependsNeighbors = useMemo(
    () =>
      selectedNode
        ? partitionVisibleNeighbors({
            directIds: selectedNode.dependsOnIds,
            hopMap: dependsImpactMap,
            nodeById,
            showTypesAndData,
            showTransitive,
          })
        : { direct: [], transitive: [], activeIds: [] },
    [selectedNode, dependsImpactMap, nodeById, showTypesAndData, showTransitive],
  );

  const usedBySet = useMemo(() => new Set(callerNeighbors.activeIds), [callerNeighbors.activeIds]);
  const dependsOnSet = useMemo(() => new Set(dependsNeighbors.activeIds), [dependsNeighbors.activeIds]);

  const violationRuleByNeighborId = useMemo(() => {
    const map = new Map<string, string>();
    if (!selectedNode) {
      return map;
    }
    for (const edge of edges) {
      if (!edge.isViolation) {
        continue;
      }
      if (edge.fromId === selectedNode.id) {
        map.set(edge.toId, edge.ruleName ?? BoundaryRuleName.NO_CIRCULAR_DEPENDENCY);
      } else if (edge.toId === selectedNode.id) {
        map.set(edge.fromId, edge.ruleName ?? BoundaryRuleName.NO_CIRCULAR_DEPENDENCY);
      }
    }
    return map;
  }, [edges, selectedNode]);

  const selectedNodeViolations = useMemo(() => {
    if (!selectedNode) {
      return [];
    }
    return violations.filter((v) => v.fromNodeId === selectedNode.id || v.toNodeId === selectedNode.id);
  }, [selectedNode, violations]);

  const groupsByTier = useMemo(() => {
    const isVisible = (node: SrcGraphNode): boolean => {
      if (!showTypesAndData && isTypesOrDataCategory(node.category)) {
        return false;
      }
      if (hideUnconnected && selectedNode) {
        return node.id === selectedNode.id || usedBySet.has(node.id) || dependsOnSet.has(node.id);
      }
      return true;
    };

    const visibleTier1 = nodes.filter((n) => n.tier === DependencyTier.CONSUMERS && isVisible(n));
    const visibleTier2 = nodes.filter((n) => n.tier === DependencyTier.ORCHESTRATION && isVisible(n));
    const visibleTier3 = nodes.filter((n) => n.tier === DependencyTier.BUILDING_BLOCKS && isVisible(n));
    const visibleTier4 = nodes.filter((n) => n.tier === DependencyTier.CONTRACTS_AND_DATA && isVisible(n));

    return {
      tier3: groupByCategory(visibleTier3),
      tier4: groupByCategory(visibleTier4),
      leftZone: partitionLeftZoneGroups([...visibleTier1, ...visibleTier2], nodes, edges),
    };
  }, [nodes, edges, showTypesAndData, hideUnconnected, selectedNode, usedBySet, dependsOnSet]);

  const recomputeConnectorLines = useCallback(() => {
    const container = boardRef.current;
    if (!container) {
      return;
    }
    setSvgLines(
      computeConnectorBezierLines({
        container,
        edges,
        nodeById,
        nodeElementRefs: nodeElementRefs.current,
        selectedNode,
        showTypesAndData,
      }),
    );
    setRouteSvgLines(
      computeRouteArrowLines({
        container,
        routes: projectedRoutes,
        nodeElementRefs: nodeElementRefs.current,
        routeElementRefs: routeElementRefs.current,
        showRoutes,
      }),
    );
  }, [edges, nodeById, selectedNode, showTypesAndData, projectedRoutes, showRoutes]);

  useLayoutEffect(() => {
    recomputeConnectorLines();
  }, [recomputeConnectorLines, groupsByTier, showLoc, showRoutes, showRulesModal, inspectorHeight]);

  useEffect(() => {
    window.addEventListener('resize', recomputeConnectorLines);
    return () => {
      window.removeEventListener('resize', recomputeConnectorLines);
    };
  }, [recomputeConnectorLines]);

  const actionSelectNode = useCallback(
    (nodeId: string) => () => {
      setSelectedNodeId((prev) => {
        if (prev === nodeId) {
          setNavigationTrail([]);
          return undefined;
        }
        setNavigationTrail((currTrail) => {
          if (currTrail.includes(nodeId)) {
            return currTrail.slice(0, currTrail.indexOf(nodeId) + 1);
          }
          if (prev !== undefined) {
            const isRelated =
              usedBySet.has(nodeId) ||
              dependsOnSet.has(nodeId) ||
              edges.some((e) => (e.fromId === prev && e.toId === nodeId) || (e.fromId === nodeId && e.toId === prev));
            if (isRelated) {
              return [...currTrail, nodeId];
            }
          }
          return [nodeId];
        });
        return nodeId;
      });
    },
    [usedBySet, dependsOnSet, edges],
  );

  const actionClearSelection = useCallback(() => {
    setSelectedNodeId(undefined);
    setHideUnconnected(false);
    setNavigationTrail([]);
  }, []);

  const actionClearTrail = useCallback(() => {
    setNavigationTrail(selectedNodeId ? [selectedNodeId] : []);
  }, [selectedNodeId]);

  const actionSetInspectorHeight = useCallback((height: number) => {
    setInspectorHeight(Math.max(72, Math.min(420, height)));
  }, []);

  const actionToggleShowTypesAndData = useCallback(() => {
    setShowTypesAndData((prev) => {
      const next = !prev;
      if (!next && selectedNode && isTypesOrDataCategory(selectedNode.category)) {
        setSelectedNodeId(undefined);
      }
      return next;
    });
  }, [selectedNode]);

  const actionToggleShowLoc = useCallback(() => {
    setShowLoc((prev) => !prev);
  }, []);

  const actionToggleShowRoutes = useCallback(() => {
    setShowRoutes((prev) => !prev);
  }, []);

  const actionToggleHideUnconnected = useCallback(() => {
    setHideUnconnected((prev) => !prev);
  }, []);

  const actionToggleShowTransitive = useCallback(() => {
    setShowTransitive((prev) => !prev);
  }, []);

  const actionToggleRulesModal = useCallback(() => {
    setShowRulesModal((prev) => {
      const next = !prev;
      if (next) {
        scrollViewportRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return next;
    });
  }, []);

  const syncSelectionForDomainGroups = useCallback(
    (nextExpanded: ReadonlySet<string>) => {
      const nextProjected = projectCollapsedDomainGroups(
        rawNodes,
        rawEdges,
        rawViolations,
        registeredRoutes,
        nextExpanded,
      );
      const nextNodeIds = new Set(nextProjected.nodes.map((n) => n.id));
      const remapOrDrop = (id: string): string | undefined => {
        const remapped = nextProjected.idRemap.get(id) ?? id;
        return nextNodeIds.has(remapped) ? remapped : undefined;
      };

      setSelectedNodeId((prev) => (prev ? remapOrDrop(prev) : undefined));
      setNavigationTrail((prevTrail) => {
        const deduped: string[] = [];
        for (const id of prevTrail) {
          const nextId = remapOrDrop(id);
          if (nextId && !deduped.includes(nextId)) {
            deduped.push(nextId);
          }
        }
        return deduped;
      });
    },
    [rawNodes, rawEdges, rawViolations, registeredRoutes],
  );

  const actionToggleDomainGroup = useCallback(
    (groupKey: string) => () => {
      setExpandedDomainGroups((prev) => {
        const next = new Set(prev);
        if (next.has(groupKey)) {
          next.delete(groupKey);
        } else {
          next.add(groupKey);
        }
        syncSelectionForDomainGroups(next);
        return next;
      });
    },
    [syncSelectionForDomainGroups],
  );

  const actionToggleAllDomainGroups = useCallback(() => {
    setExpandedDomainGroups((prev) => {
      const shouldExpandAll = !Array.from(collapsibleGroupKeys).every((key) => prev.has(key));
      const next = shouldExpandAll ? new Set(collapsibleGroupKeys) : new Set<string>();
      syncSelectionForDomainGroups(next);
      return next;
    });
  }, [collapsibleGroupKeys, syncSelectionForDomainGroups]);

  const registerNodeRef = useCallback(
    (nodeId: string) => (element: Parameters<React.RefCallback<HTMLButtonElement>>[0]) => {
      if (element) {
        nodeElementRefs.current.set(nodeId, element);
      } else {
        nodeElementRefs.current.delete(nodeId);
      }
    },
    [],
  );

  const registerRouteRef = useCallback(
    (routePath: string) => (element: Parameters<React.RefCallback<HTMLElement>>[0]) => {
      if (element) {
        routeElementRefs.current.set(routePath, element);
      } else {
        routeElementRefs.current.delete(routePath);
      }
    },
    [],
  );

  const selectedFileInfo = useMemo(
    () => (selectedNode ? extractFolderPrefixAndFiles(selectedNode) : { folderPrefix: '', fileEntries: [] }),
    [selectedNode],
  );

  const inspectorFlexWeights = useMemo(
    () =>
      computeInspectorFlexWeights({
        fileAndViolationWeight: selectedFileInfo.fileEntries.length + selectedNodeViolations.length * 2,
        usedByCount: callerNeighbors.activeIds.length,
        dependsOnCount: dependsNeighbors.activeIds.length,
      }),
    [
      selectedFileInfo.fileEntries.length,
      selectedNodeViolations.length,
      callerNeighbors.activeIds.length,
      dependsNeighbors.activeIds.length,
    ],
  );

  const view: DependencyMapViewState = {
    showTypesAndData,
    showLoc,
    showRoutes,
    routesByNodeId,
    routesByDomainKey,
    hideUnconnected,
    showTransitive,
    showRulesModal,
    inspectorHeight,
    expandedDomainGroups,
    collapsibleDomainGroups: collapsibleGroupKeys,
    allDomainGroupsExpanded,
  };

  const selection: DependencyMapSelection = {
    selectedNode,
    selectedFileInfo,
    selectedNodeViolations,
    activeUsedByIds: callerNeighbors.activeIds,
    directCallerIds: callerNeighbors.direct,
    transitiveCallerEntries: callerNeighbors.transitive,
    callerImpactMap,
    activeDependsOnIds: dependsNeighbors.activeIds,
    directDependsOnIds: dependsNeighbors.direct,
    transitiveDependsOnEntries: dependsNeighbors.transitive,
    dependsImpactMap,
    usedBySet,
    dependsOnSet,
    violationRuleByNeighborId,
    inspectorFlexWeights,
    navigationTrail,
  };

  const actions: DependencyMapActions = {
    actionSelectNode,
    actionClearSelection,
    actionClearTrail,
    actionSetInspectorHeight,
    actionToggleShowTypesAndData,
    actionToggleShowLoc,
    actionToggleShowRoutes,
    actionToggleHideUnconnected,
    actionToggleShowTransitive,
    actionToggleRulesModal,
    actionToggleDomainGroup,
    actionToggleAllDomainGroups,
    registerNodeRef,
    registerRouteRef,
  };

  return {
    graph: {
      nodeById,
      violations,
      rules,
      sourceAudit,
      summary,
      typesAndDataCount,
      activeSingleCallerCount,
      tier3Groups: groupsByTier.tier3,
      tier4Groups: groupsByTier.tier4,
      leftZone: groupsByTier.leftZone,
      svgLines,
      routeSvgLines,
    },
    view,
    selection,
    actions,
    scrollViewportRef,
    boardRef,
  };
}
