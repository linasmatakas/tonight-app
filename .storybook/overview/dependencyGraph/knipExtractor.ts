import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import type {
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import {
  KnipAreaScope,
  KnipFindingSubkind,
  KnipIssueCategory,
  type KnipAuditPayload,
  type KnipAuditSummary,
  type KnipFileGroup,
} from '#storybook/overview/knipTypes';
import {
  classifySourceFile,
  isBarrelFile,
  isBootstrapOrStyleFile,
  isTrackedGraphSource,
} from './sourceClassifier';
import type { DependencyGraphConfig } from './types';

const execFileAsync = promisify(execFile);

interface RawKnipSymbol {
  name: string;
  line?: number;
  col?: number;
  pos?: number;
}

interface RawKnipIssueRecord {
  file: string;
  files?: RawKnipSymbol[];
  exports?: RawKnipSymbol[];
  types?: RawKnipSymbol[];
  dependencies?: RawKnipSymbol[];
  devDependencies?: RawKnipSymbol[];
  optionalPeerDependencies?: RawKnipSymbol[];
  subpaths?: RawKnipSymbol[];
  unlisted?: RawKnipSymbol[];
  unresolved?: RawKnipSymbol[];
  binaries?: RawKnipSymbol[];
  duplicates?: RawKnipSymbol[][];
  enumMembers?: RawKnipSymbol[] | Record<string, RawKnipSymbol[]>;
  namespaceMembers?: RawKnipSymbol[] | Record<string, RawKnipSymbol[]>;
}

interface RawKnipJsonOutput {
  issues?: RawKnipIssueRecord[];
}

const AREA_SORT_ORDER: Record<KnipAreaScope, number> = {
  [KnipAreaScope.CLIENT_SRC]: 1,
  [KnipAreaScope.SERVER]: 2,
  [KnipAreaScope.PACKAGE_AND_CONFIG]: 3,
  [KnipAreaScope.STORYBOOK]: 4,
};

function classifyFileArea(filePath: string): KnipAreaScope {
  const normalized = filePath.replace(/\\/g, '/');
  if (
    normalized.startsWith('src/stories/') ||
    normalized.startsWith('.storybook/')
  ) {
    return KnipAreaScope.STORYBOOK;
  }
  if (normalized.startsWith('src/')) {
    return KnipAreaScope.CLIENT_SRC;
  }
  if (normalized === 'server.ts' || normalized.startsWith('server/')) {
    return KnipAreaScope.SERVER;
  }
  return KnipAreaScope.PACKAGE_AND_CONFIG;
}

function resolveMappedNodeMeta(
  filePath: string,
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): { label?: string; category?: string } {
  const normalized = filePath.replace(/\\/g, '/');
  if (!isTrackedGraphSource(normalized, config)) {
    if (normalized.startsWith('src/stories/')) {
      return { label: 'Storybook Overview / Docs', category: 'storybook' };
    }
    if (normalized.startsWith('.storybook/')) {
      return { label: 'Storybook Tooling', category: 'storybook' };
    }
    return {};
  }
  if (isBarrelFile(normalized, config)) {
    return { label: 'Barrel re-export (index.ts)', category: 'barrel' };
  }
  if (isBootstrapOrStyleFile(normalized, config)) {
    return { label: 'Bootstrap / Stylesheet', category: 'bootstrap' };
  }
  const classified = classifySourceFile(normalized, config);
  if (classified.isUnclassifiedFallback) {
    return {};
  }
  return {
    label: classified.label,
    category: classified.category,
  };
}

function createEmptyCategoryCounts(): Record<KnipIssueCategory, number> {
  return {
    [KnipIssueCategory.UNUSED_FILES]: 0,
    [KnipIssueCategory.UNUSED_EXPORTS]: 0,
    [KnipIssueCategory.UNUSED_TYPES]: 0,
    [KnipIssueCategory.UNUSED_PACKAGES]: 0,
    [KnipIssueCategory.UNLISTED_OR_UNRESOLVED]: 0,
    [KnipIssueCategory.DUPLICATES]: 0,
  };
}

function flattenMemberCollection(
  collection: RawKnipSymbol[] | Record<string, RawKnipSymbol[]> | undefined
): Array<{ parent?: string; symbol: RawKnipSymbol }> {
  if (!collection) {
    return [];
  }
  if (Array.isArray(collection)) {
    return collection.map((symbol) => ({ symbol }));
  }
  const flattened: Array<{ parent?: string; symbol: RawKnipSymbol }> = [];
  for (const [parent, symbols] of Object.entries(collection)) {
    if (Array.isArray(symbols)) {
      for (const symbol of symbols) {
        flattened.push({ parent, symbol });
      }
    }
  }
  return flattened;
}

function buildEmptySummary(): KnipAuditSummary {
  return {
    totalFindings: 0,
    affectedFileCount: 0,
    unusedFilesCount: 0,
    unusedExportsCount: 0,
    unusedTypesCount: 0,
    unusedPackagesCount: 0,
    unlistedOrUnresolvedCount: 0,
    duplicatesCount: 0,
  };
}

function parseRawKnipIssues(
  rawIssues: RawKnipIssueRecord[],
  config: DependencyGraphConfig<SrcLayerCategory, DependencyTier>
): { files: KnipFileGroup[]; summary: KnipAuditSummary } {
  const fileGroupMap = new Map<string, KnipFileGroup>();
  const summary = buildEmptySummary();

  const ensureGroup = (rawPath: string): KnipFileGroup => {
    const filePath = rawPath.replace(/\\/g, '/');
    const existing = fileGroupMap.get(filePath);
    if (existing) {
      return existing;
    }
    const mapped = resolveMappedNodeMeta(filePath, config);
    const created: KnipFileGroup = {
      filePath,
      area: classifyFileArea(filePath),
      isWholeFileUnused: false,
      mappedNodeLabel: mapped.label,
      mappedNodeCategory: mapped.category,
      findings: [],
      countsByCategory: createEmptyCategoryCounts(),
    };
    fileGroupMap.set(filePath, created);
    return created;
  };

  const addFinding = (
    group: KnipFileGroup,
    category: KnipIssueCategory,
    subkind: KnipFindingSubkind,
    symbolName: string,
    line?: number,
    col?: number,
    detail?: string
  ) => {
    const id = `${group.filePath}:${subkind}:${symbolName}:${line ?? 0}:${col ?? 0}`;
    group.findings.push({
      id,
      filePath: group.filePath,
      symbolName,
      category,
      subkind,
      area: group.area,
      line,
      col,
      detail,
    });
    group.countsByCategory[category] += 1;
    summary.totalFindings += 1;
    if (category === KnipIssueCategory.UNUSED_FILES) {
      summary.unusedFilesCount += 1;
    } else if (category === KnipIssueCategory.UNUSED_EXPORTS) {
      summary.unusedExportsCount += 1;
    } else if (category === KnipIssueCategory.UNUSED_TYPES) {
      summary.unusedTypesCount += 1;
    } else if (category === KnipIssueCategory.UNUSED_PACKAGES) {
      summary.unusedPackagesCount += 1;
    } else if (category === KnipIssueCategory.UNLISTED_OR_UNRESOLVED) {
      summary.unlistedOrUnresolvedCount += 1;
    } else if (category === KnipIssueCategory.DUPLICATES) {
      summary.duplicatesCount += 1;
    }
  };

  for (const record of rawIssues) {
    const group = ensureGroup(record.file);

    for (const sym of record.files ?? []) {
      group.isWholeFileUnused = true;
      addFinding(
        group,
        KnipIssueCategory.UNUSED_FILES,
        KnipFindingSubkind.FILE,
        path.basename(sym.name || record.file),
        sym.line,
        sym.col,
        'Unreachable module from configured entry points'
      );
    }

    for (const sym of record.exports ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_EXPORTS,
        KnipFindingSubkind.EXPORT,
        sym.name,
        sym.line,
        sym.col
      );
    }

    for (const sym of record.types ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_TYPES,
        KnipFindingSubkind.TYPE,
        sym.name,
        sym.line,
        sym.col
      );
    }

    for (const sym of record.dependencies ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_PACKAGES,
        KnipFindingSubkind.DEPENDENCY,
        sym.name,
        sym.line,
        sym.col
      );
    }

    for (const sym of record.devDependencies ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_PACKAGES,
        KnipFindingSubkind.DEV_DEPENDENCY,
        sym.name,
        sym.line,
        sym.col
      );
    }

    for (const sym of record.optionalPeerDependencies ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_PACKAGES,
        KnipFindingSubkind.OPTIONAL_PEER,
        sym.name,
        sym.line,
        sym.col
      );
    }

    for (const sym of record.subpaths ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_PACKAGES,
        KnipFindingSubkind.SUBPATH,
        sym.name,
        sym.line,
        sym.col,
        'Unused package.json #imports subpath alias'
      );
    }

    for (const sym of record.unlisted ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNLISTED_OR_UNRESOLVED,
        KnipFindingSubkind.UNLISTED,
        sym.name,
        sym.line,
        sym.col,
        'Imported without being declared in package.json'
      );
    }

    for (const sym of record.unresolved ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNLISTED_OR_UNRESOLVED,
        KnipFindingSubkind.UNRESOLVED,
        sym.name,
        sym.line,
        sym.col
      );
    }

    for (const sym of record.binaries ?? []) {
      addFinding(
        group,
        KnipIssueCategory.UNLISTED_OR_UNRESOLVED,
        KnipFindingSubkind.BINARY,
        sym.name,
        sym.line,
        sym.col
      );
    }

    for (const dupGroup of record.duplicates ?? []) {
      if (dupGroup.length === 0) {
        continue;
      }
      const primary = dupGroup[0]!;
      const joinedNames = dupGroup.map((item) => item.name).join(' / ');
      addFinding(
        group,
        KnipIssueCategory.DUPLICATES,
        KnipFindingSubkind.DUPLICATE_EXPORT,
        joinedNames,
        primary.line,
        primary.col,
        `Multiple exports point to the same symbol (${dupGroup.length} aliases)`
      );
    }

    for (const { parent, symbol } of flattenMemberCollection(
      record.enumMembers
    )) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_EXPORTS,
        KnipFindingSubkind.ENUM_MEMBER,
        parent ? `${parent}.${symbol.name}` : symbol.name,
        symbol.line,
        symbol.col
      );
    }

    for (const { parent, symbol } of flattenMemberCollection(
      record.namespaceMembers
    )) {
      addFinding(
        group,
        KnipIssueCategory.UNUSED_EXPORTS,
        KnipFindingSubkind.NAMESPACE_MEMBER,
        parent ? `${parent}.${symbol.name}` : symbol.name,
        symbol.line,
        symbol.col
      );
    }
  }

  const files = Array.from(fileGroupMap.values())
    .filter((group) => group.findings.length > 0)
    .map((group) => ({
      ...group,
      findings: [...group.findings].sort((a, b) => {
        if ((a.line ?? 0) !== (b.line ?? 0)) {
          return (a.line ?? 0) - (b.line ?? 0);
        }
        return a.symbolName.localeCompare(b.symbolName);
      }),
    }))
    .sort((a, b) => {
      const areaDiff = AREA_SORT_ORDER[a.area] - AREA_SORT_ORDER[b.area];
      if (areaDiff !== 0) {
        return areaDiff;
      }
      if (a.isWholeFileUnused !== b.isWholeFileUnused) {
        return a.isWholeFileUnused ? -1 : 1;
      }
      if (a.findings.length !== b.findings.length) {
        return b.findings.length - a.findings.length;
      }
      return a.filePath.localeCompare(b.filePath);
    });

  summary.affectedFileCount = files.length;
  return { files, summary };
}

/**
 * Runs Knip against the workspace and transforms its JSON output into a typed
 * architectural audit payload for the Storybook Overview dashboard.
 */
export async function buildKnipAuditPayload(
  rootDir: string,
  dependencyGraphConfig: DependencyGraphConfig<
    SrcLayerCategory,
    DependencyTier
  >
): Promise<KnipAuditPayload> {
  const generatedAt = new Date().toISOString();
  const knipBin = path.join(rootDir, 'node_modules/.bin/knip');

  try {
    const { stdout } = await execFileAsync(
      knipBin,
      ['--reporter', 'json', '--no-exit-code'],
      {
        cwd: rootDir,
        maxBuffer: 10 * 1024 * 1024,
      }
    );

    const parsed = JSON.parse(stdout) as RawKnipJsonOutput;
    const { files, summary } = parseRawKnipIssues(
      parsed.issues ?? [],
      dependencyGraphConfig
    );

    return {
      generatedAt,
      files,
      summary,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error running Knip';
    return {
      generatedAt,
      files: [],
      summary: buildEmptySummary(),
      errorMessage: message,
    };
  }
}
