import React from 'react';
import { CheckCircle2, FileCode2, Layers } from 'lucide-react';
import {
  KnipIssueCategory,
  type KnipFileGroup,
  type KnipFindingItem,
} from '#storybook/overview/knipTypes';
import {
  AREA_LABELS,
  CATEGORY_ACCENT_TEXT,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  SUBKIND_LABELS,
  formatFindingLocation,
  getRemediationHint,
} from './knipAuditMeta';

export interface KnipFileInspectorProps {
  selectedFile?: KnipFileGroup;
  errorMessage?: string;
}

export const KnipFileInspector: React.FC<KnipFileInspectorProps> = ({
  selectedFile,
  errorMessage,
}) => {
  if (errorMessage) {
    return (
      <div className="flex min-h-0 items-center justify-center overflow-y-auto p-8 lg:col-span-7">
        <div className="max-w-lg rounded-lg border border-rose-500/30 bg-zinc-900/70 p-6">
          <h2 className="m-0 text-sm font-semibold text-rose-300">
            Knip Audit Failed to Execute
          </h2>
          <p className="mt-2 font-mono text-xs text-zinc-300">{errorMessage}</p>
        </div>
      </div>
    );
  }

  if (!selectedFile) {
    return (
      <div className="flex min-h-0 flex-col items-center justify-center gap-2 overflow-y-auto p-8 text-center lg:col-span-7">
        <CheckCircle2 className="h-8 w-8 text-emerald-400" />
        <h2 className="m-0 text-sm font-semibold text-zinc-100">
          No Dead Code Findings Selected
        </h2>
        <p className="m-0 max-w-md text-xs text-zinc-400">
          Select a file from the left list or adjust the active category and scope
          filters to inspect unused exports, types, or packages.
        </p>
      </div>
    );
  }

  const findingsByCategory = new Map<KnipIssueCategory, KnipFindingItem[]>();
  for (const cat of CATEGORY_ORDER) {
    const matching = selectedFile.findings.filter((f) => f.category === cat);
    if (matching.length > 0) {
      findingsByCategory.set(cat, matching);
    }
  }

  return (
    <div className="min-h-0 overflow-y-auto p-6 lg:col-span-7">
      <div className="space-y-6">
        <div className="border-b border-zinc-800 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 shrink-0 text-amber-400" />
                <h2 className="m-0 truncate font-mono text-sm font-bold text-white">
                  {selectedFile.filePath}
                </h2>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span>{AREA_LABELS[selectedFile.area]}</span>
                {selectedFile.mappedNodeLabel ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-zinc-300">
                      <Layers className="h-3.5 w-3.5 text-zinc-400" />
                      <span>{selectedFile.mappedNodeLabel}</span>
                    </span>
                  </>
                ) : undefined}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {selectedFile.findings.length}{' '}
                  {selectedFile.findings.length === 1 ? 'finding' : 'findings'}
                </span>
              </div>
            </div>
          </div>

          {selectedFile.isWholeFileUnused ? (
            <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-xs text-rose-200">
              This entire module is unreachable from configured Knip entry
              points (`server.ts`, `src/main.tsx`, Storybook stories, and Vitest
              suites). Confirm it is not loaded only by convention before deleting
              or adding it to `knip.json`.
            </div>
          ) : undefined}
        </div>

        <div className="space-y-6">
          {Array.from(findingsByCategory.entries()).map(
            ([category, items]) => (
              <section
                key={category}
                className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/40"
              >
                <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/70 px-4 py-2.5">
                  <h3
                    className={`m-0 text-xs font-semibold ${CATEGORY_ACCENT_TEXT[category]}`}
                  >
                    {CATEGORY_LABELS[category]}
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-zinc-400">
                    {items.length}
                  </span>
                </div>

                <div className="divide-y divide-zinc-800/70">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-1 px-4 py-3 text-xs hover:bg-zinc-900/60"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div className="flex min-w-0 flex-wrap items-baseline gap-2.5">
                          <code className="font-mono text-xs font-semibold text-zinc-100">
                            {item.symbolName}
                          </code>
                          <span className="text-[11px] text-zinc-400">
                            {SUBKIND_LABELS[item.subkind]}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-400">
                          {formatFindingLocation(item)}
                        </span>
                      </div>
                      <p className="m-0 text-[11px] leading-relaxed text-zinc-400">
                        {getRemediationHint(item)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )
          )}
        </div>
      </div>
    </div>
  );
};
