import path from 'node:path';
import {
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import {
  DEPENDENCY_GRAPH_SCAN_CONFIG,
  LAYER_CLASSIFICATION_RULES,
} from '../dependencyCruiserConfig';

export interface ClassifiedSourceMeta {
  nodeId: string;
  label: string;
  shortName: string;
  sublabel: string;
  category: SrcLayerCategory;
  tier: DependencyTier;
  featureSlice?: string;
  isUnclassifiedFallback?: boolean;
}

export function isBarrelFile(filePath: string): boolean {
  return DEPENDENCY_GRAPH_SCAN_CONFIG.barrelFileRegex.test(filePath);
}

export function isServerFile(filePath: string): boolean {
  return (
    DEPENDENCY_GRAPH_SCAN_CONFIG.serverExactFiles.includes(filePath) ||
    DEPENDENCY_GRAPH_SCAN_CONFIG.serverFolderPrefixes.some((prefix) =>
      filePath.startsWith(prefix)
    )
  );
}

export function isTrackedGraphSource(filePath: string): boolean {
  return filePath.startsWith('src/') || isServerFile(filePath);
}

export function isBootstrapOrStyleFile(filePath: string): boolean {
  return (
    DEPENDENCY_GRAPH_SCAN_CONFIG.bootstrapExactFiles.includes(filePath) ||
    DEPENDENCY_GRAPH_SCAN_CONFIG.bootstrapFolderPrefixes.some((prefix) =>
      filePath.startsWith(prefix)
    )
  );
}

/**
 * Classifies a tracked `src/` or `server/` file into its architectural node
 * using the declarative rules in `.storybook/overview/dependencyCruiserConfig.ts`.
 */
export function classifySourceFile(filePath: string): ClassifiedSourceMeta {
  const baseName = path.basename(filePath).replace(/\.(tsx|ts)$/, '');

  if (isServerFile(filePath)) {
    return {
      nodeId: 'server:backend',
      label: 'Server: Backend',
      shortName: 'Backend Server',
      sublabel: 'server.ts + server/*',
      category: SrcLayerCategory.SERVER,
      tier: DependencyTier.CONSUMERS,
      featureSlice: 'Server',
    };
  }

  if (
    DEPENDENCY_GRAPH_SCAN_CONFIG.shellExactFiles.includes(filePath) ||
    DEPENDENCY_GRAPH_SCAN_CONFIG.shellFolderPrefixes.some((prefix) =>
      filePath.startsWith(prefix)
    )
  ) {
    return {
      nodeId: 'shell:app',
      label: 'Shell: App Shell',
      shortName: 'App Shell',
      sublabel: 'src/App.tsx + src/components/shell/*',
      category: SrcLayerCategory.SHELL,
      tier: DependencyTier.CONSUMERS,
      featureSlice: 'App Shell',
    };
  }

  if (filePath.startsWith(DEPENDENCY_GRAPH_SCAN_CONFIG.featureSlicesRoot)) {
    const rel = filePath.slice(
      DEPENDENCY_GRAPH_SCAN_CONFIG.featureSlicesRoot.length
    );
    const segments = rel.split('/');
    const sliceFolder = segments[0] ?? 'feature';
    const prettySlice =
      sliceFolder.charAt(0).toUpperCase() + sliceFolder.slice(1);
    return {
      nodeId: `feature:${sliceFolder}`,
      label: `Feature: ${prettySlice}`,
      shortName: prettySlice,
      sublabel: `${DEPENDENCY_GRAPH_SCAN_CONFIG.featureSlicesRoot}${sliceFolder}/*`,
      category: SrcLayerCategory.FEATURES,
      tier: DependencyTier.CONSUMERS,
      featureSlice: prettySlice,
    };
  }

  if (filePath.startsWith(DEPENDENCY_GRAPH_SCAN_CONFIG.contextRoot)) {
    const normalizedKey = baseName
      .replace(/ContextDef$/i, '')
      .replace(/Context$/i, '')
      .toLowerCase();
    const prettyContextName =
      normalizedKey.charAt(0).toUpperCase() +
      normalizedKey.slice(1) +
      'Context';
    return {
      nodeId: `context:${normalizedKey}`,
      label: `Context: ${prettyContextName}`,
      shortName: prettyContextName,
      sublabel: `${DEPENDENCY_GRAPH_SCAN_CONFIG.contextRoot}${prettyContextName}*`,
      category: SrcLayerCategory.CONTEXT,
      tier: DependencyTier.ORCHESTRATION,
    };
  }

  if (filePath.startsWith(DEPENDENCY_GRAPH_SCAN_CONFIG.uiRoot)) {
    const rel = filePath.slice(DEPENDENCY_GRAPH_SCAN_CONFIG.uiRoot.length);
    const segments = rel.split('/');
    const uiSubfolder = segments.length > 1 ? segments[0] ?? 'ui' : 'ui';
    return {
      nodeId: `ui:${baseName}`,
      label: `UI: ${baseName}`,
      shortName: baseName,
      sublabel: `ui/${uiSubfolder}/${baseName}`,
      category: SrcLayerCategory.UI,
      tier: DependencyTier.BUILDING_BLOCKS,
    };
  }

  for (const rule of LAYER_CLASSIFICATION_RULES) {
    if (filePath.startsWith(rule.pathPrefix)) {
      return {
        nodeId: `${rule.idPrefix}:${baseName}`,
        label: `${rule.labelPrefix}: ${baseName}`,
        shortName: baseName,
        sublabel: filePath,
        category: rule.category,
        tier: rule.tier,
      };
    }
  }

  return {
    nodeId: `unclassified:${filePath}`,
    label: `Other: ${baseName}`,
    shortName: baseName,
    sublabel: filePath,
    category: SrcLayerCategory.UTILS,
    tier: DependencyTier.BUILDING_BLOCKS,
    isUnclassifiedFallback: true,
  };
}
