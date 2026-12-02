import React from 'react';
import { Layers } from 'lucide-react';
import { OverviewTable } from '#storybook/overview/overviewUi';
import type { ScrapedCssUtility, ScrapedThemeToken } from './themeTokensParser';
import { PreviewCard, TokenName, UtilityName } from './themeOverviewUi';

export function RadiusShowcaseGrid({ tokens }: { tokens: ScrapedThemeToken[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {tokens.map((token) => (
        <PreviewCard
          key={token.name}
          utility={token.tailwindHint ?? token.name}
          tokenName={token.name}
          description={token.comment}
          stage={
            <div className="flex h-20 items-center justify-center rounded-md border border-zinc-800/80 bg-zinc-950 p-4">
              <div
                className="flex h-12 w-full items-center justify-center border border-cyan-400 bg-cyan-950/30 font-mono text-xs text-cyan-200"
                style={{ borderRadius: `var(${token.name})` }}
              >
                {token.value}
              </div>
            </div>
          }
        />
      ))}
    </div>
  );
}

export function FocusRingShowcaseGrid({ utilities }: { utilities: ScrapedCssUtility[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {utilities.map((util) => (
        <PreviewCard
          key={util.name}
          utility={util.name}
          description={util.comment}
          stage={
            <div className="flex h-20 items-center justify-center rounded-md border border-zinc-800/80 bg-zinc-950 p-4">
              {util.name === 'focus-ring-active' ? (
                <div className="flex h-control w-full items-center justify-center rounded-control border border-line-focus bg-surface-secondary font-mono text-xs text-content-primary focus-ring-active">
                  Active focus state
                </div>
              ) : util.name === 'focus-ring-control' ? (
                <input
                  type="text"
                  readOnly
                  value="Click or tab to focus"
                  className="h-control w-full rounded-control border border-line-default bg-surface-secondary px-3 text-center font-mono text-xs text-content-secondary focus-ring-control"
                />
              ) : (
                <button
                  type="button"
                  className="h-control w-full cursor-pointer rounded-control border border-line-default bg-surface-secondary px-3 font-mono text-xs text-content-secondary focus-ring"
                >
                  Tab to preview focus-visible
                </button>
              )}
            </div>
          }
        />
      ))}
    </div>
  );
}

function NeonUtilityStage({ util }: { util: ScrapedCssUtility }) {
  if (util.name.startsWith('neon-text-')) {
    return (
      <div className="flex h-20 items-center justify-center rounded-md border border-zinc-800 bg-black">
        <span className={`font-display text-2xl font-bold tracking-tight text-white ${util.name}`}>tonite</span>
      </div>
    );
  }

  if (util.name === 'neon-hairline') {
    return (
      <div className="flex h-20 items-center justify-center rounded-md border border-zinc-800 bg-black px-5">
        <div className="w-full neon-hairline" />
      </div>
    );
  }

  if (util.name === 'neon-border-dual') {
    return (
      <div className="flex h-20 items-center justify-center rounded-md border border-zinc-800 bg-black p-4">
        <div className="flex h-full w-full items-center justify-center rounded-md border border-transparent neon-border-dual">
          <span className="font-mono text-xs text-zinc-200">cyan → white → pink</span>
        </div>
      </div>
    );
  }

  if (util.name === 'bg-wet-asphalt' || util.name === 'asphalt-grain') {
    return (
      <div className="relative h-20 overflow-hidden rounded-md border border-zinc-800 bg-wet-asphalt">
        <div className="pointer-events-none absolute inset-0 asphalt-grain" />
        <div className="relative flex h-full items-center justify-center font-mono text-xs text-zinc-300">
          .{util.name}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-20 items-center justify-center rounded-md border border-zinc-800 bg-black p-4">
      <div
        className={`flex h-10 w-full items-center justify-center rounded-md border border-accent-line bg-surface-secondary font-mono text-xs text-zinc-100 ${util.name}`}
      >
        .{util.name}
      </div>
    </div>
  );
}

export function NeonUtilityGrid({ utilities }: { utilities: ScrapedCssUtility[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {utilities.map((util) => (
        <PreviewCard
          key={util.name}
          utility={util.name}
          description={util.comment}
          stage={<NeonUtilityStage util={util} />}
        />
      ))}
    </div>
  );
}

export function TokenScaleTable({ tokens }: { tokens: ScrapedThemeToken[] }) {
  return (
    <OverviewTable
      columns={[
        { key: 'utility', label: 'Utility' },
        { key: 'token', label: 'Token' },
        { key: 'value', label: 'Value' },
        { key: 'description', label: 'Description' },
      ]}
    >
      {tokens.map((token) => (
        <tr key={token.name} className="hover:bg-zinc-900/60">
          <td className="px-4 py-2.5 whitespace-nowrap">
            {token.tailwindHint ? (
              <UtilityName value={token.tailwindHint} className="text-xs font-semibold" />
            ) : (
              <span className="text-zinc-600">—</span>
            )}
          </td>
          <td className="px-4 py-2.5 whitespace-nowrap">
            <TokenName value={token.name} />
          </td>
          <td className="px-4 py-2.5 font-mono text-zinc-200 whitespace-nowrap select-all">{token.value}</td>
          <td className="px-4 py-2.5 text-zinc-300">{token.comment ?? '—'}</td>
        </tr>
      ))}
    </OverviewTable>
  );
}

export function ZIndexTable({ tokens }: { tokens: ScrapedThemeToken[] }) {
  return (
    <OverviewTable
      columns={[
        { key: 'utility', label: 'Utility' },
        {
          key: 'variable',
          label: (
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Variable
            </span>
          ),
        },
        { key: 'layer', label: 'Layer' },
      ]}
    >
      {tokens.map((token) => {
        const utilityName = token.name.replace(/^--/, '');
        return (
          <tr key={token.name} className="hover:bg-zinc-900/60">
            <td className="px-4 py-2.5 whitespace-nowrap">
              <UtilityName value={utilityName} className="text-xs font-semibold" />
            </td>
            <td className="px-4 py-2.5 whitespace-nowrap">
              <TokenName value={token.name} />
            </td>
            <td className="px-4 py-2.5 font-mono font-semibold text-zinc-100 tabular-nums select-all">{token.value}</td>
          </tr>
        );
      })}
    </OverviewTable>
  );
}

export function RuntimeOffsetsTable({ tokens }: { tokens: ScrapedThemeToken[] }) {
  return (
    <OverviewTable
      columns={[
        { key: 'variable', label: 'Variable' },
        { key: 'value', label: 'Default Value' },
        { key: 'notes', label: 'Notes' },
      ]}
    >
      {tokens.map((token) => (
        <tr key={token.name} className="hover:bg-zinc-900/60">
          <td className="px-4 py-2.5 whitespace-nowrap">
            <TokenName value={token.name} />
          </td>
          <td className="px-4 py-2.5 font-mono text-zinc-200 select-all">{token.value}</td>
          <td className="px-4 py-2.5 text-zinc-300">{token.comment ?? '—'}</td>
        </tr>
      ))}
    </OverviewTable>
  );
}

export function OtherUtilitiesTable({ utilities }: { utilities: ScrapedCssUtility[] }) {
  return (
    <OverviewTable
      columns={[
        { key: 'utility', label: 'Utility' },
        { key: 'rules', label: 'Definition' },
        { key: 'notes', label: 'Description' },
      ]}
    >
      {utilities.map((util) => (
        <tr key={util.name} className="hover:bg-zinc-900/60">
          <td className="px-4 py-2.5 whitespace-nowrap">
            <UtilityName value={util.name} className="text-xs font-semibold" />
          </td>
          <td className="px-4 py-2.5">
            <TokenName value={util.body.replace(/\s+/g, ' ')} />
          </td>
          <td className="px-4 py-2.5 text-zinc-300">{util.comment ?? '—'}</td>
        </tr>
      ))}
    </OverviewTable>
  );
}
