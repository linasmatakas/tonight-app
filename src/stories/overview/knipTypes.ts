export enum KnipIssueCategory {
  UNUSED_FILES = 'unused-files',
  UNUSED_EXPORTS = 'unused-exports',
  UNUSED_TYPES = 'unused-types',
  UNUSED_PACKAGES = 'unused-packages',
  UNLISTED_OR_UNRESOLVED = 'unlisted-or-unresolved',
  DUPLICATES = 'duplicates',
}

export enum KnipFindingSubkind {
  FILE = 'file',
  EXPORT = 'export',
  TYPE = 'type',
  DEPENDENCY = 'dependency',
  DEV_DEPENDENCY = 'devDependency',
  OPTIONAL_PEER = 'optionalPeerDependency',
  SUBPATH = 'subpath',
  UNLISTED = 'unlisted',
  UNRESOLVED = 'unresolved',
  BINARY = 'binary',
  DUPLICATE_EXPORT = 'duplicateExport',
  ENUM_MEMBER = 'enumMember',
  NAMESPACE_MEMBER = 'namespaceMember',
}

export enum KnipAreaScope {
  CLIENT_SRC = 'client-src',
  SERVER = 'server',
  STORYBOOK = 'storybook',
  PACKAGE_AND_CONFIG = 'package-and-config',
}

export interface KnipFindingItem {
  id: string;
  filePath: string;
  symbolName: string;
  category: KnipIssueCategory;
  subkind: KnipFindingSubkind;
  area: KnipAreaScope;
  line?: number;
  col?: number;
  detail?: string;
}

export interface KnipFileGroup {
  filePath: string;
  area: KnipAreaScope;
  isWholeFileUnused: boolean;
  mappedNodeLabel?: string;
  mappedNodeCategory?: string;
  findings: KnipFindingItem[];
  countsByCategory: Record<KnipIssueCategory, number>;
}

export interface KnipAuditSummary {
  totalFindings: number;
  affectedFileCount: number;
  unusedFilesCount: number;
  unusedExportsCount: number;
  unusedTypesCount: number;
  unusedPackagesCount: number;
  unlistedOrUnresolvedCount: number;
  duplicatesCount: number;
}

export interface KnipAuditPayload {
  generatedAt: string;
  files: KnipFileGroup[];
  summary: KnipAuditSummary;
  errorMessage?: string;
}
