import type React from 'react';
import {
  Anchor,
  AppWindow,
  Boxes,
  Component,
  Cpu,
  Database,
  FileCheck,
  FileCode2,
  Layers,
  Server,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  DependencyTier,
  SrcLayerCategory,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';

export function getCategoryIcon(
  category: SrcLayerCategory,
  className = 'h-3.5 w-3.5 shrink-0'
): React.ReactElement {
  switch (category) {
    // Column 1 (Consumers): text-blue-300 (except Server: text-lime-400)
    case SrcLayerCategory.SHELL:
      return <AppWindow className={`${className} text-blue-300`} />;
    case SrcLayerCategory.FEATURES:
      return <Sparkles className={`${className} text-blue-300`} />;
    case SrcLayerCategory.WIDGETS:
      return <Layers className={`${className} text-blue-300`} />;
    case SrcLayerCategory.SERVER:
      return <Server className={`${className} text-lime-400`} />;

    // Column 2 (Orchestration): text-orange-300
    case SrcLayerCategory.STORE:
      return <Boxes className={`${className} text-orange-300`} />;
    case SrcLayerCategory.CONTEXT:
      return <Share2 className={`${className} text-orange-300`} />;
    case SrcLayerCategory.STATE:
      return <SlidersHorizontal className={`${className} text-orange-300`} />;
    case SrcLayerCategory.HOOKS:
      return <Anchor className={`${className} text-orange-300`} />;
    case SrcLayerCategory.SERVICES:
      return <Cpu className={`${className} text-orange-300`} />;

    // Column 3 (UI Design System): text-fuchsia-300
    case SrcLayerCategory.UI:
      return <Component className={`${className} text-fuchsia-300`} />;
    case SrcLayerCategory.UI_HOOKS:
      return <Anchor className={`${className} text-fuchsia-300`} />;

    // Column 4 (Shared Foundations & Contracts): text-violet-300
    case SrcLayerCategory.SCHEMAS:
      return <FileCheck className={`${className} text-violet-300`} />;
    case SrcLayerCategory.UTILS:
      return <Wrench className={`${className} text-violet-300`} />;
    case SrcLayerCategory.DATA:
      return <Database className={`${className} text-violet-300`} />;
    case SrcLayerCategory.TYPES:
      return <FileCode2 className={`${className} text-violet-300`} />;
    default:
      return <Layers className={`${className} text-zinc-400`} />;
  }
}

export function getNodeIcon(
  node: Pick<SrcGraphNode, 'category' | 'tier'>,
  className = 'h-3.5 w-3.5 shrink-0'
): React.ReactElement {
  if (
    node.tier === DependencyTier.ORCHESTRATION &&
    node.category === SrcLayerCategory.UTILS
  ) {
    return <Wrench className={`${className} text-orange-300`} />;
  }
  return getCategoryIcon(node.category, className);
}

