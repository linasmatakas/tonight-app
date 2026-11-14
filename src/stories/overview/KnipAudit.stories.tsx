import React, { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Scissors, Search, X } from 'lucide-react';
import knipReport from 'virtual:knip-report';
import {
  KnipAreaScope,
  KnipIssueCategory,
  type KnipFileGroup,
} from '#storybook/overview/knipTypes';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';
import { KnipFileInspector } from './knipAudit/KnipFileInspector';
import { KnipFileListPane } from './knipAudit/KnipFileListPane';
import {
  AREA_LABELS,
  AREA_ORDER,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  type KnipAreaFilter,
  type KnipCategoryFilter,
} from './knipAudit/knipAuditMeta';

function KnipAuditDashboard(): React.ReactElement {
  const { files, summary, generatedAt, errorMessage } = knipReport;

  const [categoryFilter, setCategoryFilter] =
    useState<KnipCategoryFilter>('all');
  const [areaFilter, setAreaFilter] = useState<KnipAreaFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilePath, setSelectedFilePath] = useState<string | undefined>(
    () => files[0]?.filePath
  );

  const filteredFiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return files
      .filter((group) => areaFilter === 'all' || group.area === areaFilter)
      .map((group): KnipFileGroup | undefined => {
        const matchingFindings = group.findings.filter((finding) => {
          if (
            categoryFilter !== 'all' &&
            finding.category !== categoryFilter
          ) {
            return false;
          }
          if (!query) {
            return true;
          }
          return (
            finding.filePath.toLowerCase().includes(query) ||
            finding.symbolName.toLowerCase().includes(query) ||
            (group.mappedNodeLabel?.toLowerCase().includes(query) ?? false)
          );
        });

        if (matchingFindings.length === 0) {
          return undefined;
        }

        const countsByCategory: Record<KnipIssueCategory, number> = {
          [KnipIssueCategory.UNUSED_FILES]: 0,
          [KnipIssueCategory.UNUSED_EXPORTS]: 0,
          [KnipIssueCategory.UNUSED_TYPES]: 0,
          [KnipIssueCategory.UNUSED_PACKAGES]: 0,
          [KnipIssueCategory.UNLISTED_OR_UNRESOLVED]: 0,
          [KnipIssueCategory.DUPLICATES]: 0,
        };
        for (const item of matchingFindings) {
          countsByCategory[item.category] += 1;
        }

        return {
          ...group,
          findings: matchingFindings,
          countsByCategory,
        };
      })
      .filter((group): group is KnipFileGroup => group !== undefined);
  }, [areaFilter, categoryFilter, files, searchQuery]);

  const groupedByArea = useMemo(() => {
    const groups: Array<[KnipAreaScope, KnipFileGroup[]]> = [];
    for (const area of AREA_ORDER) {
      const items = filteredFiles.filter((file) => file.area === area);
      if (items.length > 0) {
        groups.push([area, items]);
      }
    }
    return groups;
  }, [filteredFiles]);

  const activeFile = useMemo(
    () =>
      filteredFiles.find((file) => file.filePath === selectedFilePath) ??
      filteredFiles[0],
    [filteredFiles, selectedFilePath]
  );

  const generatedTimeLabel = useMemo(
    () =>
      new Date(generatedAt).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    [generatedAt]
  );

  const actionSelectFile = (filePath: string) => () => {
    setSelectedFilePath(filePath);
  };

  const actionSelectCategory = (category: KnipCategoryFilter) => () => {
    setCategoryFilter(category);
  };

  const actionSelectArea = (area: KnipAreaFilter) => () => {
    setAreaFilter(area);
  };

  const listenSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

  const actionClearSearch = () => {
    setSearchQuery('');
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <OverviewHeader
        icon={<Scissors className="h-4 w-4 shrink-0 text-amber-400" />}
        title="Dead Code & Unused Exports (Knip)"
        metrics={[
          <span
            key="total"
            className={`whitespace-nowrap tabular-nums ${
              summary.totalFindings === 0
                ? 'font-semibold text-emerald-400'
                : 'font-semibold text-amber-400'
            }`}
          >
            {summary.totalFindings} findings
          </span>,
          <span
            key="files-affected"
            className="whitespace-nowrap tabular-nums text-zinc-300"
          >
            {summary.affectedFileCount} files
          </span>,
          <span
            key="unused-files"
            className={`whitespace-nowrap tabular-nums ${
              summary.unusedFilesCount > 0 ? 'text-rose-400' : 'text-zinc-400'
            }`}
          >
            {summary.unusedFilesCount} unused files
          </span>,
          <span
            key="unused-exports"
            className="whitespace-nowrap tabular-nums text-zinc-300"
          >
            {summary.unusedExportsCount} exports
          </span>,
          <span
            key="unused-types"
            className="whitespace-nowrap tabular-nums text-zinc-300"
          >
            {summary.unusedTypesCount} types
          </span>,
          <span
            key="packages"
            className="whitespace-nowrap tabular-nums text-zinc-400"
          >
            {summary.unusedPackagesCount} pkg/subpaths
          </span>,
        ]}
        rightContent={
          <span className="font-mono text-[11px] tabular-nums text-zinc-400">
            Scanned {generatedTimeLabel}
          </span>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter by finding category"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-950/80 p-1 ring-1 ring-zinc-800"
            >
              <button
                type="button"
                onClick={actionSelectCategory('all')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                All ({summary.totalFindings})
              </button>
              {CATEGORY_ORDER.map((category) => {
                const count =
                  category === KnipIssueCategory.UNUSED_FILES
                    ? summary.unusedFilesCount
                    : category === KnipIssueCategory.UNUSED_EXPORTS
                      ? summary.unusedExportsCount
                      : category === KnipIssueCategory.UNUSED_TYPES
                        ? summary.unusedTypesCount
                        : category === KnipIssueCategory.UNUSED_PACKAGES
                          ? summary.unusedPackagesCount
                          : category === KnipIssueCategory.UNLISTED_OR_UNRESOLVED
                            ? summary.unlistedOrUnresolvedCount
                            : summary.duplicatesCount;

                if (count === 0) {
                  return undefined;
                }

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={actionSelectCategory(category)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                      categoryFilter === category
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {CATEGORY_LABELS[category]} ({count})
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Filter by codebase scope"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-950/80 p-1 ring-1 ring-zinc-800"
            >
              <button
                type="button"
                onClick={actionSelectArea('all')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  areaFilter === 'all'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                All Areas
              </button>
              {AREA_ORDER.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={actionSelectArea(area)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    areaFilter === area
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {AREA_LABELS[area]}
                </button>
              ))}
            </div>
          </div>

          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={listenSearchChange}
              placeholder="Filter file, symbol, or layer..."
              aria-label="Filter dead code findings"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 pr-7 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-violet-500/60 focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={actionClearSearch}
                aria-label="Clear filter"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : undefined}
          </div>
        </div>
      </OverviewHeader>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <KnipFileListPane
          groupedFiles={groupedByArea}
          selectedFilePath={activeFile?.filePath}
          actionSelectFile={actionSelectFile}
        />

        <KnipFileInspector
          selectedFile={activeFile}
          errorMessage={errorMessage}
        />
      </div>
    </div>
  );
}

const meta: Meta<typeof KnipAuditDashboard> = {
  title: 'Overview/Dead Code (Knip)',
  component: KnipAuditDashboard,
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    a11y: { disable: true },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof KnipAuditDashboard>;

export const DeadCodeKnip: Story = {
  name: 'Dead Code (Knip)',
};
