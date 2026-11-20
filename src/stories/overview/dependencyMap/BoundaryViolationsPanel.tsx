import React, { useMemo } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import {
  BoundaryRuleName,
  type BoundaryRuleSummaryItem,
  type BoundaryViolationItem,
  type SrcDependencyGraphPayload,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { BOUNDARY_RULE_CATEGORY_META } from './dependencyMapConfig';

export interface BoundaryViolationsPanelProps {
  showRulesModal: boolean;
  violations: BoundaryViolationItem[];
  rules: BoundaryRuleSummaryItem[];
  sourceAudit: SrcDependencyGraphPayload['sourceAudit'];
  nodeById: Map<string, SrcGraphNode>;
  actionToggleRulesModal: () => void;
  actionSelectNode: (nodeId: string) => () => void;
}

export const BoundaryViolationsPanel: React.FC<
  BoundaryViolationsPanelProps
> = ({
  showRulesModal,
  violations,
  rules,
  sourceAudit,
  nodeById,
  actionToggleRulesModal,
  actionSelectNode,
}) => {
  const groupedRules = useMemo(() => {
    const byCategory = new Map<BoundaryRuleName, BoundaryRuleSummaryItem[]>();
    for (const rule of rules) {
      const existing = byCategory.get(rule.ruleName);
      if (existing) {
        existing.push(rule);
      } else {
        byCategory.set(rule.ruleName, [rule]);
      }
    }

    return Array.from(byCategory.entries())
      .sort(([a], [b]) => {
        const orderA = BOUNDARY_RULE_CATEGORY_META[a]?.order ?? 99;
        const orderB = BOUNDARY_RULE_CATEGORY_META[b]?.order ?? 99;
        return orderA - orderB;
      })
      .map(([ruleName, items]) => ({
        ruleName,
        scope: BOUNDARY_RULE_CATEGORY_META[ruleName]?.scope ?? ruleName,
        items,
      }));
  }, [rules]);

  return (
    <>
      {showRulesModal ? (
        <div className="rounded-xl border border-zinc-700 bg-zinc-900/95 p-4 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              <span className="text-xs font-bold text-white">
                Architectural Boundary Violations &amp; Rules
              </span>
              <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                {rules.length} live rules · {groupedRules.length} categories
              </span>
            </div>
            <button
              type="button"
              onClick={actionToggleRulesModal}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
              aria-label="Close Boundary Rules Dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {violations.length > 0 ? (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-rose-400">
                Detected Violations in Codebase ({violations.length}):
              </div>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {violations.map((v, idx) => {
                  const isCircular =
                    v.ruleName === BoundaryRuleName.NO_CIRCULAR_DEPENDENCY;
                  return (
                    <div
                      key={`${v.ruleName}-${idx}`}
                      className="rounded border border-rose-500/35 bg-rose-950/25 p-2.5 font-mono text-[11px] text-rose-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-rose-400">
                          [{v.ruleName}]
                        </span>
                        {isCircular ? (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                            🔄 Cycle Loop
                          </span>
                        ) : undefined}
                      </div>

                      <div className="text-zinc-200">
                        {v.fromPath} <span className="text-rose-400">→</span>{' '}
                        {v.toPath}
                      </div>

                      {v.comment ? (
                        <p className="m-0 font-sans text-[11px] leading-snug text-rose-200/85">
                          {v.comment}
                        </p>
                      ) : undefined}

                      {v.hint ? (
                        <div className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-1 font-sans text-[10px] leading-snug text-amber-300">
                          <span className="font-semibold">Fix:</span> {v.hint}
                        </div>
                      ) : undefined}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : undefined}

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {groupedRules.map((group) => (
              <div
                key={group.ruleName}
                className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-1.5">
                  <code className="font-mono text-[11px] font-semibold text-white">
                    {group.ruleName}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[10px] text-zinc-400">
                      {group.scope}
                    </span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                      {group.items.length}
                    </span>
                  </div>
                </div>
                <ul className="m-0 list-disc space-y-1 pl-4 text-[11px] leading-snug text-zinc-400">
                  {group.items.map((item, idx) => (
                    <li key={`${group.ruleName}-${idx}`}>{item.comment}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ) : undefined}

      {sourceAudit.unusedNodeIds.length > 0 ||
      sourceAudit.unclassifiedSrcFiles.length > 0 ? (
        <div className="rounded-xl border border-yellow-500/40 bg-yellow-950/20 p-3 space-y-1.5">
          {sourceAudit.unusedNodeIds.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-rose-200">
              <span className="font-semibold text-rose-400">
                Unused Modules in src/ (0 callers):
              </span>
              {sourceAudit.unusedNodeIds.map((id) => {
                const unusedNode = nodeById.get(id);
                if (!unusedNode) {
                  return undefined;
                }
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={actionSelectNode(id)}
                    className="rounded border border-rose-500/40 bg-rose-950/40 px-2 py-0.5 font-mono text-[11px] text-rose-200 hover:border-rose-400 cursor-pointer"
                  >
                    {unusedNode.label} ({unusedNode.sublabel})
                  </button>
                );
              })}
            </div>
          ) : undefined}

          {sourceAudit.unclassifiedSrcFiles.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-yellow-200">
              <span className="font-semibold text-yellow-300">
                Unclassified src/ Folders:
              </span>
              {sourceAudit.unclassifiedSrcFiles.map((item) => (
                <code
                  key={item.filePath}
                  className="rounded bg-yellow-950/50 px-2 py-0.5 font-mono text-[11px] text-yellow-200"
                >
                  {item.filePath}
                </code>
              ))}
            </div>
          ) : undefined}
        </div>
      ) : undefined}
    </>
  );
};
