import type React from 'react';
import {
  Anchor,
  AppWindow,
  Component,
  Cpu,
  Database,
  FileCheck,
  FileCode2,
  Globe,
  Layers,
  Server,
  Share2,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  SrcLayerCategory,
  type SrcGraphNode,
} from '#storybook/helpers/dependencyGraphTypes';

export function getCategoryIcon(
  category: SrcLayerCategory,
  className = 'h-3.5 w-3.5 shrink-0'
): React.ReactElement {
  switch (category) {
    case SrcLayerCategory.FEATURES:
      return <Sparkles className={`${className} text-blue-400`} />;
    case SrcLayerCategory.SHELL:
      return <AppWindow className={`${className} text-blue-400`} />;
    case SrcLayerCategory.SERVER:
      return <Server className={`${className} text-purple-400`} />;
    case SrcLayerCategory.HOOKS:
      return <Anchor className={`${className} text-orange-400`} />;
    case SrcLayerCategory.CONTEXT:
      return <Share2 className={`${className} text-cyan-400`} />;
    case SrcLayerCategory.API:
      return <Globe className={`${className} text-teal-400`} />;
    case SrcLayerCategory.SERVICES:
      return <Cpu className={`${className} text-emerald-400`} />;
    case SrcLayerCategory.UI:
      return <Component className={`${className} text-fuchsia-400`} />;
    case SrcLayerCategory.TYPES:
      return <FileCode2 className={`${className} text-violet-400`} />;
    case SrcLayerCategory.SCHEMAS:
      return <FileCheck className={`${className} text-emerald-400`} />;
    case SrcLayerCategory.DATA:
      return <Database className={`${className} text-amber-400`} />;
    case SrcLayerCategory.UTILS:
      return <Wrench className={`${className} text-zinc-400`} />;
    default:
      return <Layers className={`${className} text-zinc-400`} />;
  }
}

export function getNodeIcon(
  node: Pick<SrcGraphNode, 'category'>,
  className = 'h-3.5 w-3.5 shrink-0'
): React.ReactElement {
  return getCategoryIcon(node.category, className);
}

