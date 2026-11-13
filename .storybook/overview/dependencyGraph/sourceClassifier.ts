import path from 'node:path';
import {
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import {
  ClassificationRuleKind,
  type DependencyGraphConfig,
} from './types';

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

export function isBarrelFile(
  filePath: string,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): boolean {
  return config.barrelFileRegex.test(filePath);
}

export function isTrackedGraphSource(
  filePath: string,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): boolean {
  if (config.excludedPrefixes.some((prefix) => filePath.startsWith(prefix))) {
    return false;
  }
  return (
    config.trackedExactFiles.includes(filePath) ||
    config.trackedPrefixes.some((prefix) => filePath.startsWith(prefix))
  );
}

export function isBootstrapOrStyleFile(
  filePath: string,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): boolean {
  return (
    config.bootstrapExactFiles.includes(filePath) ||
    config.bootstrapFolderPrefixes.some((prefix) => filePath.startsWith(prefix))
  );
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Classifies a tracked file using declarative rules from `DependencyGraphConfig`.
 */
export function classifySourceFile(
  filePath: string,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): ClassifiedSourceMeta {
  const baseName = path.basename(filePath).replace(/\.(tsx|ts)$/, '');

  for (const rule of config.classificationRules) {
    if (rule.kind === ClassificationRuleKind.SINGLETON) {
      const matched =
        rule.exactFiles?.includes(filePath) ||
        rule.folderPrefixes?.some((prefix) => filePath.startsWith(prefix));
      if (matched) {
        return {
          nodeId: rule.nodeId,
          label: rule.label,
          shortName: rule.shortName,
          sublabel: rule.sublabel,
          category: rule.category,
          tier: rule.tier,
          featureSlice: rule.featureSlice,
        };
      }
      continue;
    }

    if (
      rule.kind === ClassificationRuleKind.SLICE_FOLDER &&
      filePath.startsWith(rule.folderPrefix)
    ) {
      const sliceFolder =
        filePath.slice(rule.folderPrefix.length).split('/')[0] ?? 'feature';
      const prettySlice = capitalize(sliceFolder);
      return {
        nodeId: `${rule.idPrefix}:${sliceFolder}`,
        label: `${rule.labelPrefix}: ${prettySlice}`,
        shortName: prettySlice,
        sublabel: `${rule.folderPrefix}${sliceFolder}/*`,
        category: rule.category,
        tier: rule.tier,
        featureSlice: prettySlice,
      };
    }

    if (
      rule.kind === ClassificationRuleKind.CONTEXT_PAIR &&
      filePath.startsWith(rule.folderPrefix)
    ) {
      let stripped = baseName;
      for (const suffix of rule.stripSuffixes) {
        stripped = stripped.replace(new RegExp(`${suffix}$`, 'i'), '');
      }
      const normalizedKey = stripped.toLowerCase();
      const prettyContextName = `${capitalize(normalizedKey)}${rule.nameSuffix}`;
      return {
        nodeId: `${rule.idPrefix}:${normalizedKey}`,
        label: `${rule.labelPrefix}: ${prettyContextName}`,
        shortName: prettyContextName,
        sublabel: `${rule.folderPrefix}${prettyContextName}*`,
        category: rule.category,
        tier: rule.tier,
      };
    }

    if (
      rule.kind === ClassificationRuleKind.SUBFOLDER_FILE &&
      filePath.startsWith(rule.folderPrefix)
    ) {
      const segments = filePath.slice(rule.folderPrefix.length).split('/');
      const subfolder =
        segments.length > 1 ? (segments[0] ?? rule.defaultSubfolder) : rule.defaultSubfolder;
      return {
        nodeId: `${rule.idPrefix}:${baseName}`,
        label: `${rule.labelPrefix}: ${baseName}`,
        shortName: baseName,
        sublabel: `${rule.sublabelPrefix}/${subfolder}/${baseName}`,
        category: rule.category,
        tier: rule.tier,
      };
    }

    if (
      rule.kind === ClassificationRuleKind.FILE &&
      filePath.startsWith(rule.pathPrefix)
    ) {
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
