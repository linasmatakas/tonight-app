import {
  KnipAreaScope,
  KnipFindingSubkind,
  KnipIssueCategory,
  type KnipFindingItem,
} from '#storybook/overview/knipTypes';

export type KnipCategoryFilter = 'all' | KnipIssueCategory;
export type KnipAreaFilter = 'all' | KnipAreaScope;

export const CATEGORY_LABELS: Record<KnipIssueCategory, string> = {
  [KnipIssueCategory.UNUSED_FILES]: 'Unused Files',
  [KnipIssueCategory.UNUSED_EXPORTS]: 'Unused Exports',
  [KnipIssueCategory.UNUSED_TYPES]: 'Unused Types',
  [KnipIssueCategory.UNUSED_PACKAGES]: 'Packages & Subpaths',
  [KnipIssueCategory.UNLISTED_OR_UNRESOLVED]: 'Unlisted & Unresolved',
  [KnipIssueCategory.DUPLICATES]: 'Duplicate Exports',
};

export const CATEGORY_SHORT_LABELS: Record<KnipIssueCategory, string> = {
  [KnipIssueCategory.UNUSED_FILES]: 'Files',
  [KnipIssueCategory.UNUSED_EXPORTS]: 'Exports',
  [KnipIssueCategory.UNUSED_TYPES]: 'Types',
  [KnipIssueCategory.UNUSED_PACKAGES]: 'Packages & Subpaths',
  [KnipIssueCategory.UNLISTED_OR_UNRESOLVED]: 'Unlisted',
  [KnipIssueCategory.DUPLICATES]: 'Duplicates',
};

export const CATEGORY_ACCENT_TEXT: Record<KnipIssueCategory, string> = {
  [KnipIssueCategory.UNUSED_FILES]: 'text-rose-400',
  [KnipIssueCategory.UNUSED_EXPORTS]: 'text-amber-400',
  [KnipIssueCategory.UNUSED_TYPES]: 'text-sky-400',
  [KnipIssueCategory.UNUSED_PACKAGES]: 'text-violet-400',
  [KnipIssueCategory.UNLISTED_OR_UNRESOLVED]: 'text-orange-400',
  [KnipIssueCategory.DUPLICATES]: 'text-teal-400',
};

export const AREA_LABELS: Record<KnipAreaScope, string> = {
  [KnipAreaScope.CLIENT_SRC]: 'Client (src/)',
  [KnipAreaScope.SERVER]: 'Server (server/)',
  [KnipAreaScope.PACKAGE_AND_CONFIG]: 'Package & Tooling',
  [KnipAreaScope.STORYBOOK]: 'Storybook & Overview',
};

export const SUBKIND_LABELS: Record<KnipFindingSubkind, string> = {
  [KnipFindingSubkind.FILE]: 'Unused File',
  [KnipFindingSubkind.EXPORT]: 'Export',
  [KnipFindingSubkind.TYPE]: 'Type / Interface',
  [KnipFindingSubkind.DEPENDENCY]: 'dependency',
  [KnipFindingSubkind.DEV_DEPENDENCY]: 'devDependency',
  [KnipFindingSubkind.OPTIONAL_PEER]: 'optionalPeerDependency',
  [KnipFindingSubkind.SUBPATH]: '#imports subpath',
  [KnipFindingSubkind.UNLISTED]: 'Unlisted import',
  [KnipFindingSubkind.UNRESOLVED]: 'Unresolved import',
  [KnipFindingSubkind.BINARY]: 'Unlisted binary',
  [KnipFindingSubkind.DUPLICATE_EXPORT]: 'Duplicate alias',
  [KnipFindingSubkind.ENUM_MEMBER]: 'Enum member',
  [KnipFindingSubkind.NAMESPACE_MEMBER]: 'Namespace member',
};

export const CATEGORY_ORDER: readonly KnipIssueCategory[] = [
  KnipIssueCategory.UNUSED_FILES,
  KnipIssueCategory.UNUSED_EXPORTS,
  KnipIssueCategory.UNUSED_TYPES,
  KnipIssueCategory.UNUSED_PACKAGES,
  KnipIssueCategory.UNLISTED_OR_UNRESOLVED,
  KnipIssueCategory.DUPLICATES,
];

export const AREA_ORDER: readonly KnipAreaScope[] = [
  KnipAreaScope.CLIENT_SRC,
  KnipAreaScope.SERVER,
  KnipAreaScope.PACKAGE_AND_CONFIG,
  KnipAreaScope.STORYBOOK,
];

export function formatFindingLocation(finding: KnipFindingItem): string {
  if (finding.line !== undefined && finding.col !== undefined) {
    return `L${finding.line}:${finding.col}`;
  }
  if (finding.line !== undefined) {
    return `L${finding.line}`;
  }
  return '—';
}

export function getRemediationHint(finding: KnipFindingItem): string {
  if (finding.detail) {
    return finding.detail;
  }

  switch (finding.subkind) {
    case KnipFindingSubkind.FILE:
      return 'No module imports this file from any configured entry point; delete if obsolete or add to knip.json if invoked dynamically.';
    case KnipFindingSubkind.EXPORT:
      return 'Nothing external imports this symbol; remove the export keyword if internal-only, or delete if unused.';
    case KnipFindingSubkind.TYPE:
      return 'Nothing external imports this type; drop export if local-only, or delete if unused.';
    case KnipFindingSubkind.DEPENDENCY:
      return 'Declared in dependencies but never imported; remove from package.json if unneeded.';
    case KnipFindingSubkind.DEV_DEPENDENCY:
      return 'Declared in devDependencies without direct import/config reference (note: verify implicit @types/* or Vite/CLI usage before removing).';
    case KnipFindingSubkind.OPTIONAL_PEER:
      return 'Declared in optionalPeerDependencies without usage.';
    case KnipFindingSubkind.SUBPATH:
      return 'Defined in package.json "imports" map but never imported anywhere.';
    case KnipFindingSubkind.UNLISTED:
      return 'Imported in source without a matching entry in package.json dependencies/devDependencies.';
    case KnipFindingSubkind.UNRESOLVED:
      return 'Import specifier could not be resolved by Knip.';
    case KnipFindingSubkind.BINARY:
      return 'Script references a CLI binary not provided by package.json dependencies.';
    case KnipFindingSubkind.DUPLICATE_EXPORT:
      return 'Multiple exports point to the same underlying value; consolidate to one canonical name.';
    case KnipFindingSubkind.ENUM_MEMBER:
      return 'Enum member is never referenced across tracked entry points.';
    case KnipFindingSubkind.NAMESPACE_MEMBER:
      return 'Namespace member is never referenced externally.';
  }
}
