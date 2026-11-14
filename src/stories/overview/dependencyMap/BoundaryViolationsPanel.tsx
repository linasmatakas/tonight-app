import React from 'react';
import { ShieldAlert, X } from 'lucide-react';
import {
  BoundaryRuleName,
  type BoundaryViolationItem,
  type SrcDependencyGraphPayload,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { BOUNDARY_RULES_DOC } from './dependencyMapConfig';

function getViolationRemediationHint(v: BoundaryViolationItem): React.ReactNode {
  if (
    v.ruleName === BoundaryRuleName.NO_CIRCULAR_DEPENDENCY ||
    v.ruleName.includes('circular')
  ) {
    return (
      <>
        <span className="font-semibold">Suggested Breakpoint:</span> Extract shared interfaces from{' '}
        <code className="text-amber-200">{v.toPath.split('/').pop()}</code> into{' '}
        <code className="text-violet-300">src/types/</code> to break the cycle.
      </>
    );
  }

  const fromWidget = v.fromPath.includes('/widgets/');
  const toWidget = v.toPath.includes('/widgets/');

  if (v.ruleName === BoundaryRuleName.FEATURE_SLICE_ISOLATION) {
    if (fromWidget && toWidget) {
      return (
        <>
          <span className="font-semibold">Widget Isolation Fix:</span> Feature Widgets cannot import another slice&apos;s widgets. Promote shared UI to{' '}
          <code className="text-fuchsia-300">src/components/ui/</code> (Col 3) or pure helpers/types to{' '}
          <code className="text-violet-300">src/utils/</code> / <code className="text-violet-300">src/types/</code> (Col 4).
        </>
      );
    }
    return (
      <>
        <span className="font-semibold">Cross-Feature Sharing Fix:</span> Features may only share across slices via a public{' '}
        <code className="text-blue-300">widgets/</code> folder. Move the shared module into the target feature&apos;s{' '}
        <code className="text-blue-300">widgets/</code> subfolder (or <code className="text-fuchsia-300">src/components/ui/</code> if generic).
      </>
    );
  }

  if (
    v.ruleName === BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM &&
    fromWidget
  ) {
    return (
      <>
        <span className="font-semibold">Widget Direction Fix:</span> Feature Widgets sit below Features and App Shell. Pass feature data or callbacks into this widget via props instead of importing private Feature views.
      </>
    );
  }

  return undefined;
}

export interface BoundaryViolationsPanelProps {
  showRulesModal: boolean;
  violations: BoundaryViolationItem[];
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
  sourceAudit,
  nodeById,
  actionToggleRulesModal,
  actionSelectNode,
}) => {
  return (
    <>
      {showRulesModal ? (
        <div className="rounded-xl border border-zinc-700 bg-zinc-900/95 p-4 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              <span className="text-xs font-bold text-white">
                Architectural Boundary Violations &amp; Rules (Enforced by{' '}
                <code className="text-blue-300">dependency-cruiser</code>)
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

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {BOUNDARY_RULES_DOC.map((item) => (
              <div
                key={item.rule}
                className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-[11px] font-semibold text-white">
                    {item.rule}
                  </code>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {item.scope}
                  </span>
                </div>
                <p className="m-0 mt-1 text-[11px] text-zinc-400">
                  {item.description}
                </p>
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
