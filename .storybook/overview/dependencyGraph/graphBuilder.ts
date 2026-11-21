/**
 * Dependency Graph Builder (`graphBuilder.ts`)
 *
 * Config-driven engine combining TypeScript AST module & symbol resolution
 * (`tsSymbolResolver.ts`) with generic architectural boundary rule evaluation
 * (`boundaryEvaluator.ts`).
 */
import path from 'node:path';
import ts from 'typescript';
import {
  BoundaryRuleName,
  DependencyTier,
  NonGraphedSourceKind,
  ScopeHealthStatus,
  SrcLayerCategory,
  type BoundaryViolationItem,
  type NonGraphedSourceItem,
  type SrcDependencyGraphPayload,
  type SrcExtractedRouteItem,
  type SrcGraphEdge,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { evaluateEdgeViolations } from './boundaryEvaluator';
import {
  classifySourceFile,
  isBarrelFile,
  isBootstrapOrStyleFile,
  isTrackedGraphSource,
} from './sourceClassifier';
import { buildTsGraphContext } from './tsSymbolResolver';
import type { BoundaryForbiddenRule, DependencyGraphConfig } from './types';

function computeNodeScopeHealth(
  nodeMap: Map<string, SrcGraphNode>,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): {
  singleCallerCount: number;
  unusedCount: number;
  unusedNodeIds: string[];
} {
  let singleCallerCount = 0;
  let unusedCount = 0;
  const unusedNodeIds: string[] = [];
  const { scopeLabels } = config;

  for (const node of nodeMap.values()) {
    node.dependsOnIds.sort();
    node.usedByIds.sort();
    node.memberFiles.sort();

    const directCallers = node.usedByIds
      .map((id) => nodeMap.get(id))
      .filter((n): n is SrcGraphNode => n !== undefined);

    const directFeatureCallers = directCallers.filter(
      (c) => c.category === SrcLayerCategory.FEATURES
    );
    node.usedByFeatureLabels = directFeatureCallers
      .map((c) => c.shortName)
      .sort();

    if (
      node.tier === DependencyTier.CONSUMERS &&
      node.category !== SrcLayerCategory.WIDGETS
    ) {
      node.scopeStatus = ScopeHealthStatus.CONSUMER;
      node.scopeBadgeLabel = 'Consumer';
      continue;
    }

    if (directCallers.length === 0) {
      node.scopeStatus = ScopeHealthStatus.UNUSED;
      node.scopeBadgeLabel = 'Unused (0 callers)';
      unusedCount += 1;
      unusedNodeIds.push(node.id);
    } else if (directCallers.length === 1) {
      const singleCaller = directCallers[0]!;
      node.scopeStatus = ScopeHealthStatus.SINGLE_CALLER;
      node.scopedCallerLabel = singleCaller.shortName;
      node.scopeBadgeLabel = `Only used by: ${singleCaller.shortName}`;
      singleCallerCount += 1;
    } else {
      node.scopeStatus = ScopeHealthStatus.SHARED;

      const allFeatures = directCallers.every(
        (c) => c.category === SrcLayerCategory.FEATURES
      );
      const allUi = directCallers.every(
        (c) => c.category === SrcLayerCategory.UI
      );
      const allOrchestration = directCallers.every((c) =>
        scopeLabels.orchestrationCategories.includes(c.category)
      );

      if (allFeatures) {
        node.scopeBadgeLabel = scopeLabels.allFeatures(directCallers.length);
      } else if (allUi) {
        node.scopeBadgeLabel = scopeLabels.allUi(directCallers.length);
      } else if (allOrchestration) {
        node.scopeBadgeLabel = scopeLabels.allOrchestration(
          directCallers.length
        );
      } else if (directFeatureCallers.length > 0) {
        const otherCount = directCallers.length - directFeatureCallers.length;
        node.scopeBadgeLabel =
          otherCount > 0
            ? `Used by ${directFeatureCallers.length} feat + ${otherCount} more`
            : scopeLabels.allFeatures(directFeatureCallers.length);
      } else {
        node.scopeBadgeLabel = `Used by ${directCallers.length} modules`;
      }
    }
  }

  return {
    singleCallerCount,
    unusedCount,
    unusedNodeIds: unusedNodeIds.sort(),
  };
}

/**
 * Scans configured source roots using `DependencyGraphConfig` to build the dependency & scoping payload.
 */
export async function buildSrcDependencyGraph(
  rootDir: string,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): Promise<SrcDependencyGraphPayload> {
  const {
    modulesBySource,
    resolvedTargetsBySource,
    sourceLinesByFile,
    extractedRoutes,
  } = buildTsGraphContext(rootDir, config);

  const nodeMap = new Map<string, SrcGraphNode>();
  const fileToNodeId = new Map<string, string>();
  const barrelFiles: NonGraphedSourceItem[] = [];
  const bootstrapAndStyleFiles: NonGraphedSourceItem[] = [];
  const unclassifiedSrcFiles: NonGraphedSourceItem[] = [];
  let totalProjectLoc = 0;

  for (const filePath of Array.from(modulesBySource.keys()).sort()) {
    if (isBarrelFile(filePath, config)) {
      barrelFiles.push({
        filePath,
        kind: NonGraphedSourceKind.BARREL,
        reason: 'Re-export index file',
      });
      continue;
    }

    if (isBootstrapOrStyleFile(filePath, config)) {
      bootstrapAndStyleFiles.push({
        filePath,
        kind: NonGraphedSourceKind.BOOTSTRAP_STYLE,
        reason: 'Entry point or stylesheet',
      });
      continue;
    }

    const meta = classifySourceFile(filePath, config);
    if (meta.isUnclassifiedFallback) {
      unclassifiedSrcFiles.push({
        filePath,
        kind: NonGraphedSourceKind.UNCLASSIFIED_SRC,
        reason: `Located in a folder outside configured layer rules in ${config.unclassifiedHintPath}.`,
      });
    }

    let lineCount = sourceLinesByFile.get(filePath);
    if (lineCount === undefined) {
      const rawText = ts.sys.readFile(path.join(rootDir, filePath)) ?? '';
      lineCount = rawText ? rawText.trimEnd().split(/\r?\n/).length : 0;
    }
    totalProjectLoc += lineCount;

    fileToNodeId.set(filePath, meta.nodeId);

    const existing = nodeMap.get(meta.nodeId);
    if (existing) {
      if (!existing.memberFiles.includes(filePath)) {
        existing.memberFiles.push(filePath);
        existing.fileLoc[filePath] = lineCount;
        existing.totalLoc += lineCount;
      }
    } else {
      nodeMap.set(meta.nodeId, {
        id: meta.nodeId,
        label: meta.label,
        shortName: meta.shortName,
        sublabel: meta.sublabel,
        category: meta.category,
        tier: meta.tier,
        featureSlice: meta.featureSlice,
        memberFiles: [filePath],
        fileLoc: { [filePath]: lineCount },
        totalLoc: lineCount,
        dependsOnIds: [],
        usedByIds: [],
        usedByFeatureLabels: [],
        scopeStatus:
          meta.tier === DependencyTier.CONSUMERS
            ? ScopeHealthStatus.CONSUMER
            : ScopeHealthStatus.UNUSED,
        scopeBadgeLabel:
          meta.tier === DependencyTier.CONSUMERS
            ? 'Consumer'
            : 'Unused (0 callers)',
        violationCount: 0,
        isDynamicImport: false,
      });
    }
  }

  const edgeMap = new Map<string, SrcGraphEdge>();
  const rawViolations: Array<{
    rule: BoundaryForbiddenRule;
    from: string;
    to: string;
  }> = [];
  const recordedViolationKeys = new Set<string>();

  const recordViolation = (
    rule: BoundaryForbiddenRule,
    from: string,
    to: string
  ) => {
    const key = `${rule.name}:${from}->${to}`;
    if (!recordedViolationKeys.has(key)) {
      recordedViolationKeys.add(key);
      rawViolations.push({ rule, from, to });
    }
  };

  const registerNodeEdge = (
    fromNodeId: string,
    toNodeId: string,
    isViolation: boolean,
    ruleName?: BoundaryRuleName,
    isDynamic?: boolean
  ) => {
    if (fromNodeId === toNodeId) {
      return;
    }
    const key = `${fromNodeId}->${toNodeId}`;
    const existing = edgeMap.get(key);
    if (existing) {
      if (isViolation) {
        existing.isViolation = true;
        existing.ruleName = ruleName ?? existing.ruleName;
      }
      if (isDynamic) {
        existing.isDynamic = true;
      }
      return;
    }
    edgeMap.set(key, {
      id: key,
      fromId: fromNodeId,
      toId: toNodeId,
      isViolation,
      isDynamic: Boolean(isDynamic),
      ruleName,
    });
  };

  const ruleSet = config.cruiseOptions.ruleSet;

  for (const [sourcePath, mod] of modulesBySource.entries()) {
    const isNonGraphedSource =
      isBarrelFile(sourcePath, config) ||
      isBootstrapOrStyleFile(sourcePath, config);
    const fromNodeId = isNonGraphedSource
      ? undefined
      : fileToNodeId.get(sourcePath);

    if (!fromNodeId) {
      for (const dep of mod.dependencies) {
        for (const rule of evaluateEdgeViolations(
          sourcePath,
          dep.resolved,
          ruleSet,
          modulesBySource,
          true
        )) {
          recordViolation(rule, sourcePath, dep.resolved);
        }
      }
      continue;
    }

    const tsTargets = resolvedTargetsBySource.get(sourcePath);
    if (tsTargets) {
      for (const targetFile of tsTargets) {
        const toNodeId = fileToNodeId.get(targetFile);
        if (toNodeId) {
          const targetViolations = evaluateEdgeViolations(
            sourcePath,
            targetFile,
            ruleSet,
            modulesBySource,
            false
          );
          for (const rule of targetViolations) {
            recordViolation(rule, sourcePath, targetFile);
          }
          registerNodeEdge(
            fromNodeId,
            toNodeId,
            targetViolations.length > 0,
            targetViolations[0]?.name
          );
        }
      }
    }

    for (const dep of mod.dependencies) {
      const targetPath = dep.resolved;
      const violatedRules = evaluateEdgeViolations(
        sourcePath,
        targetPath,
        ruleSet,
        modulesBySource,
        true
      );
      for (const rule of violatedRules) {
        recordViolation(rule, sourcePath, targetPath);
      }

      if (
        !isTrackedGraphSource(targetPath, config) ||
        isBootstrapOrStyleFile(targetPath, config)
      ) {
        continue;
      }

      const isViolation = violatedRules.length > 0;
      const ruleName = violatedRules[0]?.name;
      const isDynamic = Boolean(dep.dynamic);

      if (isDynamic) {
        const toNodeId = fileToNodeId.get(targetPath);
        const toNode = toNodeId ? nodeMap.get(toNodeId) : undefined;
        if (toNode) {
          toNode.isDynamicImport = true;
          toNode.dynamicFiles ??= [];
          if (!toNode.dynamicFiles.includes(targetPath)) {
            toNode.dynamicFiles.push(targetPath);
          }
        }
      }

      if (!isBarrelFile(targetPath, config)) {
        const toNodeId = fileToNodeId.get(targetPath);
        if (toNodeId) {
          registerNodeEdge(
            fromNodeId,
            toNodeId,
            isViolation,
            ruleName,
            isDynamic
          );
        }
      } else if (isViolation) {
        const barrelMod = modulesBySource.get(targetPath);
        for (const barrelDep of barrelMod?.dependencies ?? []) {
          if (tsTargets?.has(barrelDep.resolved)) {
            const toNodeId = fileToNodeId.get(barrelDep.resolved);
            if (toNodeId) {
              registerNodeEdge(
                fromNodeId,
                toNodeId,
                true,
                ruleName,
                isDynamic
              );
            }
          }
        }
      }
    }
  }

  for (const edge of edgeMap.values()) {
    const fromNode = nodeMap.get(edge.fromId);
    const toNode = nodeMap.get(edge.toId);
    if (!fromNode || !toNode) {
      continue;
    }
    if (!fromNode.dependsOnIds.includes(edge.toId)) {
      fromNode.dependsOnIds.push(edge.toId);
    }
    if (!toNode.usedByIds.includes(edge.fromId)) {
      toNode.usedByIds.push(edge.fromId);
    }
    if (edge.isViolation) {
      fromNode.violationCount += 1;
    }
    if (edge.isDynamic) {
      toNode.isDynamicImport = true;
    }
  }

  for (const node of nodeMap.values()) {
    if (node.dynamicFiles && node.dynamicFiles.length > 0) {
      node.dynamicLoc = node.dynamicFiles.reduce(
        (sum, filePath) => sum + (node.fileLoc[filePath] ?? 0),
        0
      );
    }
  }

  const { singleCallerCount, unusedCount, unusedNodeIds } =
    computeNodeScopeHealth(nodeMap, config);

  const resolveViolationNodeId = (
    rawPath: string,
    companionFromPath?: string
  ): string | undefined => {
    const direct = fileToNodeId.get(rawPath);
    if (direct) {
      return direct;
    }
    if (isBarrelFile(rawPath, config) && companionFromPath) {
      const tsTargets = resolvedTargetsBySource.get(companionFromPath);
      const barrelMod = modulesBySource.get(rawPath);
      for (const dep of barrelMod?.dependencies ?? []) {
        if (tsTargets?.has(dep.resolved)) {
          const matched = fileToNodeId.get(dep.resolved);
          if (matched) {
            return matched;
          }
        }
      }
    }
    return undefined;
  };

  const violations: BoundaryViolationItem[] = rawViolations
    .filter((v) => isTrackedGraphSource(v.from, config))
    .map((v) => ({
      ruleName: v.rule.name,
      severity: v.rule.severity,
      fromPath: v.from,
      toPath: v.to,
      fromNodeId: resolveViolationNodeId(v.from),
      toNodeId: resolveViolationNodeId(v.to, v.from),
      comment: v.rule.comment,
      hint: v.rule.hint,
    }));

  const nodes = Array.from(nodeMap.values()).sort((a, b) => {
    if (a.tier !== b.tier) {
      return a.tier - b.tier;
    }
    if (
      config.categorySortOrder[a.category] !==
      config.categorySortOrder[b.category]
    ) {
      return (
        config.categorySortOrder[a.category] -
        config.categorySortOrder[b.category]
      );
    }
    return a.label.localeCompare(b.label);
  });

  const rules = (ruleSet?.forbidden ?? []).map((rule) => ({
    ruleName: rule.name,
    severity: rule.severity,
    comment: rule.comment,
  }));

  const routes: SrcExtractedRouteItem[] = extractedRoutes
    .map((route) => {
      const targetNodeId = fileToNodeId.get(route.componentFilePath);
      if (!targetNodeId) {
        return undefined;
      }
      const domainMatch = /^src\/domains\/([^/]+)\//.exec(
        route.componentFilePath
      );
      const domainKey = domainMatch?.[1] ?? 'shell';
      return {
        ...route,
        targetNodeId,
        domainKey,
      };
    })
    .filter((r): r is SrcExtractedRouteItem => r !== undefined);

  return {
    nodes,
    edges: Array.from(edgeMap.values()),
    routes,
    violations,
    rules,
    sourceAudit: {
      unusedNodeIds,
      unclassifiedSrcFiles,
      barrelFiles,
      bootstrapAndStyleFiles,
    },
    summary: {
      totalSrcFiles: fileToNodeId.size,
      totalLoc: totalProjectLoc,
      totalNodes: nodes.length,
      totalEdges: edgeMap.size,
      singleCallerCount,
      unusedCount,
      violationCount: violations.length,
    },
  };
}
