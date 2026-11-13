import type React from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BoundaryRuleName,
  DependencyTier,
  ScopeHealthStatus,
  type SrcDependencyGraphPayload,
  type SrcGraphNode,
  type SvgCurveLine,
} from '#storybook/overview/dependencyGraphTypes';
import { DEPENDENCY_MAP_DEFAULTS } from './dependencyMapConfig';
import {
  computeConnectorBezierLines,
  computeInspectorFlexWeights,
  extractFolderPrefixAndFiles,
  groupByCategory,
} from './dependencyMapUtils';

export function useDependencyMapState(graphPayload: SrcDependencyGraphPayload) {
  const { nodes, edges, violations, sourceAudit, summary } = graphPayload;

  const nodeById = useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodes]
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | undefined>(
    DEPENDENCY_MAP_DEFAULTS.defaultSelectedNodeId
  );
  const [showTypesAndData, setShowTypesAndData] = useState<boolean>(
    DEPENDENCY_MAP_DEFAULTS.defaultShowTypesAndData
  );
  const [showLoc, setShowLoc] = useState<boolean>(
    DEPENDENCY_MAP_DEFAULTS.defaultShowLoc
  );
  const [hideUnconnected, setHideUnconnected] = useState<boolean>(
    DEPENDENCY_MAP_DEFAULTS.defaultHideUnconnected
  );
  const [showTransitive, setShowTransitive] = useState<boolean>(
    DEPENDENCY_MAP_DEFAULTS.defaultShowTransitiveBlastRadius
  );
  const [showRulesModal, setShowRulesModal] = useState<boolean>(
    DEPENDENCY_MAP_DEFAULTS.defaultShowRulesModal
  );
  const [inspectorHeight, setInspectorHeight] = useState<number>(112);
  const [navigationTrail, setNavigationTrail] = useState<string[]>([]);
  const [svgLines, setSvgLines] = useState<SvgCurveLine[]>([]);

  const scrollViewportRef = useRef<HTMLDivElement>(undefined);
  const boardRef = useRef<HTMLDivElement>(undefined);
  const nodeElementRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const tier4TotalCount = useMemo(
    () =>
      nodes.filter((n) => n.tier === DependencyTier.CONTRACTS_AND_DATA).length,
    [nodes]
  );

  const activeTierNodes = useMemo(
    () =>
      showTypesAndData
        ? nodes
        : nodes.filter((n) => n.tier !== DependencyTier.CONTRACTS_AND_DATA),
    [nodes, showTypesAndData]
  );

  const activeSingleFeatureCount = useMemo(
    () =>
      activeTierNodes.filter(
        (n) => n.scopeStatus === ScopeHealthStatus.SINGLE_CALLER
      ).length,
    [activeTierNodes]
  );

  const selectedNode = selectedNodeId
    ? nodeById.get(selectedNodeId)
    : undefined;

  // Compute upstream caller impact with shortest hop distance (1 = direct caller, 2+ = transitive cascade)
  const callerImpactMap = useMemo(() => {
    if (!selectedNode) {
      return new Map<string, number>();
    }
    const hopMap = new Map<string, number>();
    const queue: { id: string; hop: number }[] = [];

    for (const directId of selectedNode.usedByIds) {
      hopMap.set(directId, 1);
      queue.push({ id: directId, hop: 1 });
    }

    while (queue.length > 0) {
      const { id, hop } = queue.shift()!;
      const node = nodeById.get(id);
      if (node) {
        for (const callerId of node.usedByIds) {
          if (!hopMap.has(callerId) && callerId !== selectedNode.id) {
            hopMap.set(callerId, hop + 1);
            queue.push({ id: callerId, hop: hop + 1 });
          }
        }
      }
    }
    return hopMap;
  }, [selectedNode, nodeById]);

  // Compute downstream dependency impact with shortest hop distance (1 = direct import, 2+ = transitive import)
  const dependsImpactMap = useMemo(() => {
    if (!selectedNode) {
      return new Map<string, number>();
    }
    const hopMap = new Map<string, number>();
    const queue: { id: string; hop: number }[] = [];

    for (const directId of selectedNode.dependsOnIds) {
      hopMap.set(directId, 1);
      queue.push({ id: directId, hop: 1 });
    }

    while (queue.length > 0) {
      const { id, hop } = queue.shift()!;
      const node = nodeById.get(id);
      if (node) {
        for (const depId of node.dependsOnIds) {
          if (!hopMap.has(depId) && depId !== selectedNode.id) {
            hopMap.set(depId, hop + 1);
            queue.push({ id: depId, hop: hop + 1 });
          }
        }
      }
    }
    return hopMap;
  }, [selectedNode, nodeById]);

  const directCallerIds = useMemo(() => {
    if (!selectedNode) {
      return [];
    }
    return selectedNode.usedByIds.filter((id) => {
      const n = nodeById.get(id);
      return (
        n !== undefined &&
        (showTypesAndData || n.tier !== DependencyTier.CONTRACTS_AND_DATA)
      );
    });
  }, [selectedNode, nodeById, showTypesAndData]);

  const transitiveCallerEntries = useMemo(() => {
    if (!selectedNode || !showTransitive) {
      return [];
    }
    const entries: { nodeId: string; hopDistance: number }[] = [];
    for (const [id, hopDistance] of callerImpactMap.entries()) {
      if (hopDistance > 1) {
        const n = nodeById.get(id);
        if (
          n !== undefined &&
          (showTypesAndData || n.tier !== DependencyTier.CONTRACTS_AND_DATA)
        ) {
          entries.push({ nodeId: id, hopDistance });
        }
      }
    }
    return entries.sort((a, b) => a.hopDistance - b.hopDistance);
  }, [selectedNode, showTransitive, callerImpactMap, nodeById, showTypesAndData]);

  const directDependsOnIds = useMemo(() => {
    if (!selectedNode) {
      return [];
    }
    return selectedNode.dependsOnIds.filter((id) => {
      const n = nodeById.get(id);
      return (
        n !== undefined &&
        (showTypesAndData || n.tier !== DependencyTier.CONTRACTS_AND_DATA)
      );
    });
  }, [selectedNode, nodeById, showTypesAndData]);

  const transitiveDependsOnEntries = useMemo(() => {
    if (!selectedNode || !showTransitive) {
      return [];
    }
    const entries: { nodeId: string; hopDistance: number }[] = [];
    for (const [id, hopDistance] of dependsImpactMap.entries()) {
      if (hopDistance > 1) {
        const n = nodeById.get(id);
        if (
          n !== undefined &&
          (showTypesAndData || n.tier !== DependencyTier.CONTRACTS_AND_DATA)
        ) {
          entries.push({ nodeId: id, hopDistance });
        }
      }
    }
    return entries.sort((a, b) => a.hopDistance - b.hopDistance);
  }, [selectedNode, showTransitive, dependsImpactMap, nodeById, showTypesAndData]);

  const activeUsedByIds = useMemo(() => {
    if (!selectedNode) {
      return [];
    }
    if (!showTransitive) {
      return directCallerIds;
    }
    return [...directCallerIds, ...transitiveCallerEntries.map((e) => e.nodeId)];
  }, [selectedNode, showTransitive, directCallerIds, transitiveCallerEntries]);

  const activeDependsOnIds = useMemo(() => {
    if (!selectedNode) {
      return [];
    }
    if (!showTransitive) {
      return directDependsOnIds;
    }
    return [
      ...directDependsOnIds,
      ...transitiveDependsOnEntries.map((e) => e.nodeId),
    ];
  }, [selectedNode, showTransitive, directDependsOnIds, transitiveDependsOnEntries]);

  const usedBySet = useMemo(() => new Set(activeUsedByIds), [activeUsedByIds]);
  const dependsOnSet = useMemo(
    () => new Set(activeDependsOnIds),
    [activeDependsOnIds]
  );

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
        map.set(
          edge.toId,
          edge.ruleName ?? BoundaryRuleName.NO_CIRCULAR_DEPENDENCY
        );
      } else if (edge.toId === selectedNode.id) {
        map.set(
          edge.fromId,
          edge.ruleName ?? BoundaryRuleName.NO_CIRCULAR_DEPENDENCY
        );
      }
    }
    return map;
  }, [edges, selectedNode]);

  const selectedNodeViolations = useMemo(() => {
    if (!selectedNode) {
      return [];
    }
    return violations.filter(
      (v) =>
        v.fromNodeId === selectedNode.id || v.toNodeId === selectedNode.id
    );
  }, [selectedNode, violations]);

  const isNodeVisible = useCallback(
    (node: SrcGraphNode): boolean => {
      if (
        !showTypesAndData &&
        node.tier === DependencyTier.CONTRACTS_AND_DATA
      ) {
        return false;
      }
      if (hideUnconnected && selectedNode) {
        return (
          node.id === selectedNode.id ||
          usedBySet.has(node.id) ||
          dependsOnSet.has(node.id)
        );
      }
      return true;
    },
    [showTypesAndData, hideUnconnected, selectedNode, usedBySet, dependsOnSet]
  );

  const tier1Groups = useMemo(
    () =>
      groupByCategory(
        nodes.filter(
          (n) => n.tier === DependencyTier.CONSUMERS && isNodeVisible(n)
        )
      ),
    [nodes, isNodeVisible]
  );
  const tier2Groups = useMemo(
    () =>
      groupByCategory(
        nodes.filter(
          (n) => n.tier === DependencyTier.ORCHESTRATION && isNodeVisible(n)
        )
      ),
    [nodes, isNodeVisible]
  );
  const tier3Groups = useMemo(
    () =>
      groupByCategory(
        nodes.filter(
          (n) => n.tier === DependencyTier.BUILDING_BLOCKS && isNodeVisible(n)
        )
      ),
    [nodes, isNodeVisible]
  );
  const tier4Groups = useMemo(
    () =>
      groupByCategory(
        nodes.filter(
          (n) =>
            n.tier === DependencyTier.CONTRACTS_AND_DATA && isNodeVisible(n)
        )
      ),
    [nodes, isNodeVisible]
  );

  const recomputeConnectorLines = useCallback(() => {
    const container = boardRef.current;
    if (!container) {
      return;
    }
    const nextLines = computeConnectorBezierLines({
      container,
      edges,
      nodeById,
      nodeElementRefs: nodeElementRefs.current,
      selectedNode,
      showTypesAndData,
    });
    setSvgLines(nextLines);
  }, [edges, nodeById, selectedNode, showTypesAndData]);

  useLayoutEffect(() => {
    recomputeConnectorLines();
  }, [
    recomputeConnectorLines,
    tier1Groups,
    tier2Groups,
    tier3Groups,
    tier4Groups,
    showTypesAndData,
    showLoc,
    showRulesModal,
    inspectorHeight,
  ]);

  useEffect(() => {
    const listenResize = () => {
      recomputeConnectorLines();
    };
    window.addEventListener('resize', listenResize);
    return () => {
      window.removeEventListener('resize', listenResize);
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
              edges.some(
                (e) =>
                  (e.fromId === prev && e.toId === nodeId) ||
                  (e.fromId === nodeId && e.toId === prev)
              );
            if (isRelated) {
              return [...currTrail, nodeId];
            }
          }
          // Non-related node kills the exploration trail
          return [nodeId];
        });
        return nodeId;
      });
    },
    [usedBySet, dependsOnSet, edges]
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
      if (
        !next &&
        selectedNode?.tier === DependencyTier.CONTRACTS_AND_DATA
      ) {
        setSelectedNodeId(undefined);
      }
      return next;
    });
  }, [selectedNode]);

  const actionToggleShowLoc = useCallback(() => {
    setShowLoc((prev) => !prev);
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

  const registerNodeRef = useCallback(
    (nodeId: string) =>
      (element: Parameters<React.RefCallback<HTMLButtonElement>>[0]) => {
        if (element) {
          nodeElementRefs.current.set(nodeId, element);
        } else {
          nodeElementRefs.current.delete(nodeId);
        }
      },
    []
  );

  const selectedFileInfo = useMemo(
    () =>
      selectedNode
        ? extractFolderPrefixAndFiles(selectedNode)
        : { folderPrefix: '', fileEntries: [] },
    [selectedNode]
  );

  const inspectorFlexWeights = useMemo(
    () =>
      computeInspectorFlexWeights({
        fileAndViolationWeight:
          selectedFileInfo.fileEntries.length +
          selectedNodeViolations.length * 2,
        usedByCount: activeUsedByIds.length,
        dependsOnCount: activeDependsOnIds.length,
      }),
    [
      selectedFileInfo.fileEntries.length,
      selectedNodeViolations.length,
      activeUsedByIds.length,
      activeDependsOnIds.length,
    ]
  );

  return {
    nodeById,
    violations,
    sourceAudit,
    summary,
    selectedNode,
    showTypesAndData,
    showLoc,
    hideUnconnected,
    showTransitive,
    showRulesModal,
    svgLines,
    scrollViewportRef,
    boardRef,
    tier4TotalCount,
    activeSingleFeatureCount,
    activeUsedByIds,
    directCallerIds,
    transitiveCallerEntries,
    callerImpactMap,
    activeDependsOnIds,
    directDependsOnIds,
    transitiveDependsOnEntries,
    dependsImpactMap,
    usedBySet,
    dependsOnSet,
    violationRuleByNeighborId,
    selectedNodeViolations,
    selectedFileInfo,
    inspectorFlexWeights,
    tier1Groups,
    tier2Groups,
    tier3Groups,
    tier4Groups,
    inspectorHeight,
    navigationTrail,
    actionSelectNode,
    actionClearSelection,
    actionClearTrail,
    actionSetInspectorHeight,
    actionToggleShowTypesAndData,
    actionToggleShowLoc,
    actionToggleHideUnconnected,
    actionToggleShowTransitive,
    actionToggleRulesModal,
    registerNodeRef,
  };
}
