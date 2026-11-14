import React, { useMemo } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Scissors } from 'lucide-react';
import knipReport from 'virtual:knip-report';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';

function KnipAuditDashboard(): React.ReactElement {
  const { rows, generatedAt, errorMessage } = knipReport;

  const generatedTimeLabel = useMemo(
    () =>
      new Date(generatedAt).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    [generatedAt]
  );

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <OverviewHeader
        icon={<Scissors className="h-4 w-4 shrink-0 text-amber-400" />}
        title="Dead Code & Unused Exports (Knip)"
        metrics={[
          <span
            key="total"
            className={`whitespace-nowrap tabular-nums ${
              rows.length === 0
                ? 'font-semibold text-emerald-400'
                : 'font-semibold text-amber-400'
            }`}
          >
            {rows.length} findings
          </span>,
        ]}
        rightContent={
          <span className="font-mono text-[11px] tabular-nums text-zinc-400">
            Scanned {generatedTimeLabel}
          </span>
        }
      />

      <div className="min-h-0 flex-1 overflow-auto p-5">
        {errorMessage ? (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
            {errorMessage}
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-8 text-center text-xs text-zinc-400">
            No dead code findings reported by Knip.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/30">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-900/90 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">File</th>
                  <th className="px-4 py-2.5">Symbol</th>
                  <th className="px-4 py-2.5 text-right">Line</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-zinc-900/60"
                  >
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap text-amber-300">
                      {row.type}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-zinc-300">
                      {row.file}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-medium text-zinc-100">
                      {row.symbol}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-400">
                      {row.line ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
