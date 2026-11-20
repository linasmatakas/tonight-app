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

const DOMAIN_BARREL_REGEX = /^src\/domains\/[^/]+\/index\.tsx?$/;

function getViolationRemediationHint(v: BoundaryViolationItem): React.ReactNode {
  if (
    v.ruleName === BoundaryRuleName.NO_CIRCULAR_DEPENDENCY ||
    v.ruleName.includes('circular')
  ) {
    if (v.comment.includes('Cross-domain')) {
      return (
        <>
          <span className="font-semibold">Domain DAG Fix:</span> Domains must form a one-way hierarchy. Move shared state/types down to{' '}
          <code className="text-violet-300">src/types/</code> or a shared lower-level domain so neither domain depends back on the other.
        </>
      );
    }
    return (
      <>
        <span className="font-semibold">Suggested Breakpoint:</span> Extract shared interfaces from{' '}
        <code className="text-amber-200">{v.toPath.split('/').pop()}</code> into{' '}
        <code className="text-violet-300">src/types/</code> to break the cycle.
      </>
    );
  }

  const fromWidget = v.fromPath.includes('/widgets/');

  if (v.ruleName === BoundaryRuleName.FEATURE_SLICE_ISOLATION) {
    if (fromWidget) {
      return (
        <>
          <span className="font-semibold">Widget Isolation Fix:</span> Domain Widgets cannot import anything from another domain (widgets, store, or internals). Promote shared UI to{' '}
          <code className="text-fuchsia-300">src/components/ui/</code> (Col 3) or pure helpers/types to{' '}
          <code className="text-violet-300">src/utils/</code> / <code className="text-violet-300">src/types/</code> (Col 4).
        </>
      );
    }
    if (DOMAIN_BARREL_REGEX.test(v.fromPath)) {
      return (
        <>
          <span className="font-semibold">Barrel Purity Fix:</span> A domain&apos;s{' '}
          <code className="text-orange-300">index.ts</code> may only re-export its own{' '}
          <code className="text-orange-300">store/</code> and{' '}
          <code className="text-blue-300">widgets/</code>. Mount{' '}
          <code className="text-zinc-300">ui/*</code> directly from App Shell instead.
        </>
      );
    }
    if (v.toPath.includes('/store/') || v.toPath.includes('/widgets/')) {
      return (
        <>
          <span className="font-semibold">Public Barrel Fix:</span> Import this domain&apos;s shared{' '}
          <code className="text-orange-300">store/</code> or{' '}
          <code className="text-blue-300">widgets/</code> via{' '}
          <code className="text-orange-300">#domains/&lt;domain&gt;</code> instead of reaching into subfolders directly.
        </>
      );
    }
    return (
      <>
        <span className="font-semibold">Domain Encapsulation Fix:</span> Keep{' '}
        <code className="text-zinc-300">ui/</code> (App Shell only),{' '}
        <code className="text-zinc-300">state/</code>,{' '}
        <code className="text-zinc-300">services/</code>, and{' '}
        <code className="text-zinc-300">utils/</code> private to their domain, or promote reusable logic to Col 3/4.
      </>
    );
  }

  if (v.ruleName === BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT) {
    return (
      <>
        <span className="font-semibold">Layer Flow Fix:</span> Dependencies must flow Left → Right (Col 1 → Col 2 → Col 4; Col 1 → Col 3 → Col 4). State/services in Col 2 must not import Col 1 views or Col 3 UI components.
      </>
    );
  }

  if (v.ruleName === BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM) {
    if (fromWidget) {
      return (
        <>
          <span className="font-semibold">Widget Direction Fix:</span> Domain Widgets sit below Domain UI and App Shell. Pass data or callbacks into this widget via props instead of importing Domain UI views.
        </>
      );
    }
    return (
      <>
        <span className="font-semibold">Section Order Fix:</span> Keep imports flowing Top → Bottom within the column by moving shared helpers to a lower layer or passing callbacks from callers above.
      </>
    );
  }

  if (
    v.ruleName === BoundaryRuleName.SERVER_NO_CLIENT_UI_OR_HOOKS ||
    v.ruleName === BoundaryRuleName.CLIENT_NO_SERVER_IMPORTS
  ) {
    return (
      <>
        <span className="font-semibold">Runtime Isolation Fix:</span> Share code between browser and server strictly through Col 4 (<code className="text-violet-300">src/schemas/</code>, <code className="text-violet-300">src/types/</code>, <code className="text-violet-300">src/data/</code>, <code className="text-violet-300">src/utils/</code>).
      </>
    );
  }

  return undefined;
}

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
                    v.ruleName === BoundaryRuleName.NO_CIRCULAR_DEPENDENCY ||
                    v.ruleName.includes('circular');
                  const remediationHint = getViolationRemediationHint(v);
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
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.2 text-[10px] font-bold text-rose-300">
                            🔄 Cycle Loop
                          </span>
                        ) : undefined}
                      </div>

                      <div className="text-zinc-200">
                        {v.fromPath} <span className="text-rose-400">→</span> {v.toPath}
                      </div>

                      {v.comment && v.comment !== v.ruleName ? (
                        <p className="m-0 font-sans text-[11px] leading-snug text-rose-200/85">
                          {v.comment}
                        </p>
                      ) : undefined}

                      {remediationHint ? (
                        <div className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-1 font-sans text-[10px] leading-snug text-amber-300">
                          {remediationHint}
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
