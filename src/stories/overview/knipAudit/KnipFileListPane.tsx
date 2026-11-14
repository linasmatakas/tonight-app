import React from 'react';
import {
  KnipAreaScope,
  KnipIssueCategory,
  type KnipFileGroup,
} from '#storybook/overview/knipTypes';
import {
  AREA_LABELS,
  CATEGORY_ACCENT_TEXT,
  CATEGORY_SHORT_LABELS,
} from './knipAuditMeta';

export interface KnipFileListPaneProps {
  groupedFiles: Array<[KnipAreaScope, KnipFileGroup[]]>;
  selectedFilePath?: string;
  actionSelectFile: (filePath: string) => () => void;
}

export const KnipFileListPane: React.FC<KnipFileListPaneProps> = ({
  groupedFiles,
  selectedFilePath,
  actionSelectFile,
}) => (
  <div className="min-h-0 overflow-y-auto border-b border-zinc-800/80 lg:col-span-5 lg:border-r lg:border-b-0">
    {groupedFiles.length === 0 ? (
      <div className="flex h-64 items-center justify-center px-6 text-center text-sm text-zinc-400">
        No files match the current filter criteria.
      </div>
    ) : (
      <div className="divide-y divide-zinc-900/80">
        {groupedFiles.map(([area, areaFiles]) => (
          <section key={area} className="py-3">
            <div className="flex items-center justify-between px-5 pb-2">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-400">
                {AREA_LABELS[area]}
              </h2>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                {areaFiles.length}{' '}
                {areaFiles.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            <div className="space-y-0.5 px-3">
              {areaFiles.map((group) => {
                const isSelected = selectedFilePath === group.filePath;
                const activeCategories = Object.entries(group.countsByCategory)
                  .filter(([, count]) => count > 0)
                  .map(([cat, count]) => ({
                    category: cat as KnipIssueCategory,
                    count,
                  }));

                return (
                  <button
                    key={group.filePath}
                    type="button"
                    onClick={actionSelectFile(group.filePath)}
                    className={`flex w-full flex-col gap-1 rounded-lg px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                      isSelected
                        ? 'bg-zinc-900 ring-1 ring-violet-500/50'
                        : 'hover:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-medium text-zinc-100">
                        {group.filePath}
                      </span>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-zinc-300">
                        {group.findings.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400">
                      {group.mappedNodeLabel ? (
                        <>
                          <span className="text-zinc-300">
                            {group.mappedNodeLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      ) : undefined}

                      {activeCategories.map((entry, index) => (
                        <React.Fragment key={entry.category}>
                          {index > 0 ? (
                            <span aria-hidden="true">·</span>
                          ) : undefined}
                          <span className={CATEGORY_ACCENT_TEXT[entry.category]}>
                            {entry.count} {CATEGORY_SHORT_LABELS[entry.category]}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    )}
  </div>
);
