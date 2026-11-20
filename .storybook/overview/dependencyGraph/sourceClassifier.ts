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
      const segments = filePath.slice(rule.folderPrefix.length).split('/');
      const sliceFolder = segments[0] ?? 'feature';
      if (
        rule.requiredSubfolder &&
        segments[1] !== rule.requiredSubfolder
      ) {
        continue;
      }
      const prettySlice = capitalize(sliceFolder);
      const sublabelPath = rule.requiredSubfolder
        ? `${sliceFolder}/${rule.requiredSubfolder}/*`
        : `${sliceFolder}/*`;
      return {
        nodeId: `${rule.idPrefix}:${sliceFolder}`,
        label: `${rule.labelPrefix}: ${prettySlice}`,
        shortName: rule.requiredSubfolder
          ? `${prettySlice} ${capitalize(rule.requiredSubfolder)}`
          : prettySlice,
        sublabel: sublabelPath,
        category: rule.category,
        tier: rule.tier,
        featureSlice: prettySlice,
      };
    }

    if (
      rule.kind === ClassificationRuleKind.SLICE_FILE &&
      filePath.startsWith(rule.folderPrefix)
    ) {
      const segments = filePath.slice(rule.folderPrefix.length).split('/');
      const sliceFolder = segments[0] ?? 'feature';
      if (segments[1] !== rule.requiredSubfolder) {
        continue;
      }
      const prettySlice = capitalize(sliceFolder);
      return {
        nodeId: `${rule.idPrefix}:${sliceFolder}:${baseName}`,
        label: `${rule.labelPrefix}: ${baseName}`,
        shortName: baseName,
        sublabel: segments.slice(1).join('/'),
        category: rule.category,
        tier: rule.tier,
        featureSlice: prettySlice,
      };
    }

    if (rule.kind === ClassificationRuleKind.CONTEXT_PAIR) {
      let normalizedKey: string | undefined;

      if (filePath.startsWith(rule.folderPrefix)) {
        let stripped = baseName;
        for (const suffix of rule.stripSuffixes) {
          stripped = stripped.replace(new RegExp(`${suffix}$`, 'i'), '');
        }
        normalizedKey = stripped.toLowerCase();
      } else if (
        rule.hookPathPrefix &&
        filePath.startsWith(rule.hookPathPrefix)
      ) {
        const rawHookKey = baseName.replace(/^use/i, '').toLowerCase();
        if (!rule.contextKeys || rule.contextKeys.includes(rawHookKey)) {
          normalizedKey = rawHookKey;
        }
      }

      if (normalizedKey) {
        const prettyKey = capitalize(normalizedKey);
        const prettyContextName = `${prettyKey}${rule.nameSuffix}`;
        return {
          nodeId: `${rule.idPrefix}:${normalizedKey}`,
          label: `${rule.labelPrefix}: ${prettyContextName}`,
          shortName: prettyContextName,
          sublabel: `context/${prettyKey}* + hooks/use${prettyKey}.ts`,
          category: rule.category,
          tier: rule.tier,
        };
      }
      continue;
    }

    if (
      rule.kind === ClassificationRuleKind.SUBFOLDER_FILE &&
      filePath.startsWith(rule.folderPrefix)
    ) {
      return {
        nodeId: `${rule.idPrefix}:${baseName}`,
        label: `${rule.labelPrefix}: ${baseName}`,
        shortName: baseName,
        sublabel: filePath.slice(rule.folderPrefix.length),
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
        sublabel: filePath.slice(rule.pathPrefix.length),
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
