/**
 * Dependency Graph Builder (`graphBuilder.ts`)
 *
 * Combines `dependency-cruiser` module & boundary rule analysis with TypeScript AST
 * symbol resolution (`tsSymbolResolver.ts`) to construct the 4-tier architectural
 * dependency graph rendered in Storybook (`virtual:dependency-graph`).
 *
 * - Input (`rootDir: string`): Absolute workspace root path containing `tsconfig.json`, `src/`, and `server/`.
 * - Output (`Promise<SrcDependencyGraphPayload>`):
 *   - `nodes`: Architectural nodes grouped into 4 tiers with member files, LOC, dynamic chunk metrics, and caller scope health.
 *   - `edges`: Directed module-to-module edges (`fromId -> toId`), flagging dynamic imports and boundary violations.
 *   - `violations`: Architectural boundary rule violations mapped to their source and target graph nodes.
 *   - `sourceAudit`: Non-graphed source inventory (barrel `index.ts` files, bootstrap/style files, and any unclassified files).
 *   - `summary`: Aggregate project counts (files, LOC, nodes, edges, single-caller items, unused items, and violations).
 */
import path from 'node:path';
import ts from 'typescript';
import type {
  cruise as CruiseFn,
  ICruiseResult,
} from 'dependency-cruiser';
import {
  DependencyTier,
  NonGraphedSourceKind,
  ScopeHealthStatus,
  SrcLayerCategory,
  ViolationSeverity,
  type BoundaryViolationItem,
  type NonGraphedSourceItem,
  type SrcDependencyGraphPayload,
  type SrcGraphEdge,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import {
  CATEGORY_SORT_ORDER,
  DEPENDENCY_GRAPH_SCAN_CONFIG,
  SRC_CRUISE_OPTIONS,
} from '../dependencyCruiserConfig';
import {
  classifySourceFile,
  isBarrelFile,
  isBootstrapOrStyleFile,
  isTrackedGraphSource,
} from './sourceClassifier';
import { resolveTsSymbolDependenciesBySourceFile } from './tsSymbolResolver';

const dynamicImport = new Function('specifier', 'return import(specifier)') as <T>(
  specifier: string
) => Promise<T>;

function computeNodeScopeHealth(
  nodeMap: Map<string, SrcGraphNode>
): {
  singleFeatureScopedCount: number;
  unusedCount: number;
  unusedNodeIds: string[];
} {
  let singleFeatureScopedCount = 0;
  let unusedCount = 0;
  const unusedNodeIds: string[] = [];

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

    if (node.tier === DependencyTier.CONSUMERS) {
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
      node.scopedFeatureLabel = singleCaller.shortName;
      node.scopeBadgeLabel = `Only used by: ${singleCaller.shortName}`;
      singleFeatureScopedCount += 1;
    } else {
      node.scopeStatus = ScopeHealthStatus.SHARED;

      const allFeatures = directCallers.every(
        (c) => c.category === SrcLayerCategory.FEATURES
      );
      const allUi = directCallers.every(
        (c) => c.category === SrcLayerCategory.UI
      );
      const allHooksOrContext = directCallers.every(
        (c) =>
          c.category === SrcLayerCategory.HOOKS ||
          c.category === SrcLayerCategory.CONTEXT
      );

      if (allFeatures) {
        node.scopeBadgeLabel = `Used by ${directCallers.length} features`;
      } else if (allUi) {
        node.scopeBadgeLabel = `Used by ${directCallers.length} UI items`;
      } else if (allHooksOrContext) {
        node.scopeBadgeLabel = `Used by ${directCallers.length} hooks/contexts`;
      } else if (directFeatureCallers.length > 0) {
        const otherCount = directCallers.length - directFeatureCallers.length;
        node.scopeBadgeLabel =
          otherCount > 0
            ? `Used by ${directFeatureCallers.length} feat + ${otherCount} more`
            : `Used by ${directFeatureCallers.length} features`;
      } else {
        node.scopeBadgeLabel = `Used by ${directCallers.length} modules`;
      }
    }
  }

  return {
    singleFeatureScopedCount,
    unusedCount,
    unusedNodeIds: unusedNodeIds.sort(),
  };
}

/**
 * Scans `src/` and `server/` to build the complete dependency & scoping payload.
 *
 * @param rootDir - Absolute path to the repository root containing `tsconfig.json`.
 * @returns Complete `SrcDependencyGraphPayload` with classified nodes, edges, boundary violations, source audit, and summary metrics.
 */
export async function buildSrcDependencyGraph(
  rootDir: string
): Promise<SrcDependencyGraphPayload> {
  const { cruise } = await dynamicImport<{ cruise: typeof CruiseFn }>(
    'dependency-cruiser'
  );

  const cruiseResponse = await cruise(DEPENDENCY_GRAPH_SCAN_CONFIG.entryRoots, {
    ...SRC_CRUISE_OPTIONS,
    tsConfig: {
      fileName: path.join(rootDir, 'tsconfig.json'),
    },
  });

  const cruiseOutput: ICruiseResult =
    typeof cruiseResponse.output === 'string'
      ? (JSON.parse(cruiseResponse.output) as ICruiseResult)
      : (cruiseResponse.output as ICruiseResult);

  const modulesBySource = new Map(
    cruiseOutput.modules
      .filter((m) => isTrackedGraphSource(m.source))
      .map((m) => [m.source, m])
  );

  const tsResolvedTargetsBySource =
    resolveTsSymbolDependenciesBySourceFile(rootDir);

  const nodeMap = new Map<string, SrcGraphNode>();
  const fileToNodeId = new Map<string, string>();

  const barrelFiles: NonGraphedSourceItem[] = [];
  const bootstrapAndStyleFiles: NonGraphedSourceItem[] = [];
  const unclassifiedSrcFiles: NonGraphedSourceItem[] = [];
  let totalProjectLoc = 0;

  for (const filePath of Array.from(modulesBySource.keys()).sort()) {
    if (isBarrelFile(filePath)) {
      barrelFiles.push({
        filePath,
        kind: NonGraphedSourceKind.BARREL,
        reason: 'Re-export index file',
      });
      continue;
    }

    if (isBootstrapOrStyleFile(filePath)) {
      bootstrapAndStyleFiles.push({
        filePath,
        kind: NonGraphedSourceKind.BOOTSTRAP_STYLE,
        reason: 'Entry point or stylesheet',
      });
      continue;
    }

    const meta = classifySourceFile(filePath);
    if (meta.isUnclassifiedFallback) {
      unclassifiedSrcFiles.push({
        filePath,
        kind: NonGraphedSourceKind.UNCLASSIFIED_SRC,
        reason:
          'Located in a folder outside configured layer rules in .storybook/overview/dependencyCruiserConfig.ts.',
      });
    }

    const rawText = ts.sys.readFile(path.join(rootDir, filePath)) ?? '';
    const lineCount = rawText ? rawText.trimEnd().split(/\r?\n/).length : 0;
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

  const registerNodeEdge = (
    fromNodeId: string,
    toNodeId: string,
    isViolation: boolean,
    ruleName?: string,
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

  for (const [sourcePath, mod] of modulesBySource.entries()) {
    if (isBarrelFile(sourcePath) || isBootstrapOrStyleFile(sourcePath)) {
      continue;
    }
    const fromNodeId = fileToNodeId.get(sourcePath);
    if (!fromNodeId) {
      continue;
    }

    const tsTargets = tsResolvedTargetsBySource.get(sourcePath);
    if (tsTargets) {
      for (const targetFile of tsTargets) {
        const toNodeId = fileToNodeId.get(targetFile);
        if (toNodeId) {
          registerNodeEdge(fromNodeId, toNodeId, false);
        }
      }
    }

    for (const dep of mod.dependencies) {
      const targetPath = dep.resolved;
      if (
        !isTrackedGraphSource(targetPath) ||
        isBootstrapOrStyleFile(targetPath)
      ) {
        continue;
      }

      const isViolation = !dep.valid;
      const ruleName = dep.rules?.[0]?.name;
      const isDynamic = Boolean(dep.dynamic);

      if (isDynamic) {
        const toNodeId = fileToNodeId.get(targetPath);
        if (toNodeId) {
          const toNode = nodeMap.get(toNodeId);
          if (toNode) {
            toNode.isDynamicImport = true;
            if (!toNode.dynamicFiles) {
              toNode.dynamicFiles = [];
            }
            if (!toNode.dynamicFiles.includes(targetPath)) {
              toNode.dynamicFiles.push(targetPath);
            }
          }
        }
      }

      if (!isBarrelFile(targetPath)) {
        const toNodeId = fileToNodeId.get(targetPath);
        if (toNodeId) {
          registerNodeEdge(fromNodeId, toNodeId, isViolation, ruleName, isDynamic);
        }
      } else if (isViolation) {
        const barrelMod = modulesBySource.get(targetPath);
        for (const barrelDep of barrelMod?.dependencies ?? []) {
          if (tsTargets?.has(barrelDep.resolved)) {
            const toNodeId = fileToNodeId.get(barrelDep.resolved);
            if (toNodeId) {
              registerNodeEdge(fromNodeId, toNodeId, true, ruleName, isDynamic);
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

  // Calculate dynamic import lines of code (LOC)
  for (const node of nodeMap.values()) {
    if (node.dynamicFiles && node.dynamicFiles.length > 0) {
      node.dynamicLoc = node.dynamicFiles.reduce(
        (sum, filePath) => sum + (node.fileLoc[filePath] ?? 0),
        0
      );
    }
  }

  const { singleFeatureScopedCount, unusedCount, unusedNodeIds } =
    computeNodeScopeHealth(nodeMap);

  const resolveViolationNodeId = (
    rawPath: string,
    companionFromPath?: string
  ): string | undefined => {
    const direct = fileToNodeId.get(rawPath);
    if (direct) {
      return direct;
    }
    if (isBarrelFile(rawPath) && companionFromPath) {
      const tsTargets = tsResolvedTargetsBySource.get(companionFromPath);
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

  const violations: BoundaryViolationItem[] = (
    cruiseOutput.summary.violations ?? []
  )
    .filter((v) => isTrackedGraphSource(v.from))
    .map((v) => ({
      ruleName: v.rule.name,
      severity:
        v.rule.severity === ViolationSeverity.ERROR
          ? ViolationSeverity.ERROR
          : ViolationSeverity.WARN,
      fromPath: v.from,
      toPath: v.to,
      fromNodeId: resolveViolationNodeId(v.from),
      toNodeId: resolveViolationNodeId(v.to, v.from),
      comment: v.comment ?? v.rule.name,
    }));

  const nodes = Array.from(nodeMap.values()).sort((a, b) => {
    if (a.tier !== b.tier) {
      return a.tier - b.tier;
    }
    if (CATEGORY_SORT_ORDER[a.category] !== CATEGORY_SORT_ORDER[b.category]) {
      return CATEGORY_SORT_ORDER[a.category] - CATEGORY_SORT_ORDER[b.category];
    }
    return a.label.localeCompare(b.label);
  });

  return {
    nodes,
    edges: Array.from(edgeMap.values()),
    violations,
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
      singleFeatureScopedCount,
      unusedCount,
      violationCount: violations.length,
    },
  };
}
