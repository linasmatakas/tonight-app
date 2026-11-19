import React, { useEffect, useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Timer } from 'lucide-react';
import appHistory from '@/build-metrics/app.json';
import storybookHistory from '@/build-metrics/storybook.json';
import type {
  AppMetricEntry,
  ByteStats,
  StorybookMetricEntry,
} from '@/build-metrics/types';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';

type BuildRow =
  | { kind: 'app'; key: string; tag: string; entry: AppMetricEntry }
  | { kind: 'storybook'; key: string; tag: string; entry: StorybookMetricEntry };

const TAG_ACCENTS = [
  { text: 'text-amber-300', border: 'border-l-amber-400/70' },
  { text: 'text-emerald-300', border: 'border-l-emerald-400/70' },
  { text: 'text-sky-300', border: 'border-l-sky-400/70' },
  { text: 'text-violet-300', border: 'border-l-violet-400/70' },
  { text: 'text-cyan-300', border: 'border-l-cyan-400/70' },
  { text: 'text-rose-300', border: 'border-l-rose-400/70' },
] as const;

function tagAccent(tag: string): (typeof TAG_ACCENTS)[number] {
  let hash = 0;
  for (let i = 0; i < tag.length; i += 1) {
    hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
  }
  return TAG_ACCENTS[hash % TAG_ACCENTS.length]!;
}

const fmtMs = (ms: number | undefined): string =>
  ms === undefined ? '—' : ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;

const fmtBytes = (bytes: number | undefined): string => {
  if (bytes === undefined) {
    return '—';
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
};

const fmtGzip = (stat: ByteStats | undefined): string =>
  stat ? `${fmtBytes(stat.bytes)} (${fmtBytes(stat.gzipBytes)} gz)` : '—';

async function fetchJsonArray<T>(url: string, signal: AbortSignal): Promise<T[] | undefined> {
  try {
    const res = await fetch(url, { signal });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return undefined;
    }
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as T[]) : undefined;
  } catch {
    return undefined;
  }
}

function BuildMetricsDashboard(): React.ReactElement {
  const [appEntries, setAppEntries] = useState<AppMetricEntry[]>(
    appHistory as AppMetricEntry[]
  );
  const [storybookEntries, setStorybookEntries] = useState<StorybookMetricEntry[]>(
    storybookHistory as StorybookMetricEntry[]
  );

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetchJsonArray<AppMetricEntry>('app.json', controller.signal),
      fetchJsonArray<StorybookMetricEntry>('storybook.json', controller.signal),
    ]).then(([liveApps, liveStorybooks]) => {
      if (liveApps) {
        setAppEntries(liveApps);
      }
      if (liveStorybooks) {
        setStorybookEntries(liveStorybooks);
      }
    });
    return () => controller.abort();
  }, []);

  const rows = useMemo<BuildRow[]>(() => {
    const combined: BuildRow[] = [
      ...appEntries.map((entry, idx) => ({
        kind: 'app' as const,
        key: `app:${entry.timestamp}:${idx}`,
        tag: entry.tag ?? entry.timestamp.slice(0, 10),
        entry,
      })),
      ...storybookEntries.map((entry, idx) => ({
        kind: 'storybook' as const,
        key: `storybook:${entry.timestamp}:${idx}`,
        tag: entry.tag ?? entry.timestamp.slice(0, 10),
        entry,
      })),
    ];
    return combined.sort((a, b) =>
      b.entry.timestamp.localeCompare(a.entry.timestamp)
    );
  }, [appEntries, storybookEntries]);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <OverviewHeader
        icon={<Timer className="h-4 w-4 shrink-0 text-sky-400" />}
        title="Build Metrics"
      />

      <div className="min-h-0 flex-1 overflow-auto p-5">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-8 text-center text-xs text-zinc-400">
            No builds recorded yet. Runs automatically on{' '}
            <code className="text-zinc-200">npm run build</code> and{' '}
            <code className="text-zinc-200">npm run build-storybook</code>.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/30">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-900/90 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                <tr>
                  <th className="px-3 py-2.5">Tag</th>
                  <th className="px-3 py-2.5">Target</th>
                  <th className="px-3 py-2.5">Timestamp</th>
                  <th className="px-3 py-2.5">Machine</th>
                  <th className="px-3 py-2.5 text-right">Duration</th>
                  <th className="px-3 py-2.5 text-right">Output Size</th>
                  <th className="px-3 py-2.5">Breakdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {rows.map((row, idx) => {
                  const accent = tagAccent(row.tag);
                  const sharesTagWithNeighbor =
                    rows[idx - 1]?.tag === row.tag || rows[idx + 1]?.tag === row.tag;
                  const groupBorder = sharesTagWithNeighbor
                    ? `border-l-2 ${accent.border}`
                    : 'border-l-2 border-l-transparent';

                  if (row.kind === 'app') {
                    const chunks = row.entry.lazyChunks ?? [];
                    const chunksTotal = chunks.reduce<ByteStats>(
                      (acc, c) => ({
                        bytes: acc.bytes + c.bytes,
                        gzipBytes: acc.gzipBytes + c.gzipBytes,
                      }),
                      { bytes: 0, gzipBytes: 0 }
                    );

                    return (
                      <tr
                        key={row.key}
                        className={`align-top transition-colors hover:bg-zinc-900/60 ${groupBorder}`}
                      >
                        <td className={`px-3 py-2.5 font-mono font-semibold whitespace-nowrap ${accent.text}`}>
                          {row.tag}
                        </td>
                        <td className="px-3 py-2.5 font-mono whitespace-nowrap text-emerald-300">
                          app
                        </td>
                        <td className="px-3 py-2.5 font-mono whitespace-nowrap text-zinc-300">
                          {row.entry.timestamp.replace('T', ' ').slice(0, 19)}Z
                        </td>
                        <td className="px-3 py-2.5 font-mono text-zinc-200">
                          {row.entry.machine}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold whitespace-nowrap text-sky-300 tabular-nums">
                          {fmtMs(row.entry.durationMs)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-zinc-300 tabular-nums">
                          {fmtBytes(row.entry.distTotalBytes)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums">
                          <ul className="space-y-1">
                            <li className="flex flex-wrap items-baseline gap-x-2">
                              <span className="w-32 shrink-0 text-zinc-400">Main JS</span>
                              <span className="text-zinc-200">{fmtGzip(row.entry.mainJs)}</span>
                            </li>
                            <li className="flex flex-wrap items-baseline gap-x-2">
                              <span className="w-32 shrink-0 text-zinc-400">Main CSS</span>
                              <span className="text-zinc-200">{fmtGzip(row.entry.mainCss)}</span>
                            </li>
                            {chunks.length > 0 ? (
                              <li className="space-y-1 pt-0.5">
                                <div className="flex flex-wrap items-baseline gap-x-2">
                                  <span className="w-32 shrink-0 text-zinc-400">
                                    Lazy Chunks ({chunks.length})
                                  </span>
                                  <span className="text-zinc-200">{fmtGzip(chunksTotal)}</span>
                                </div>
                                <ul className="grid grid-cols-1 gap-x-4 gap-y-0.5 pl-3 text-[10px] text-zinc-500 sm:grid-cols-2">
                                  {chunks.map((c) => (
                                    <li key={c.name} className="flex justify-between gap-2">
                                      <span className="truncate text-zinc-400">{c.name}</span>
                                      <span className="shrink-0">
                                        {fmtBytes(c.bytes)} ({fmtBytes(c.gzipBytes)} gz)
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </li>
                            ) : undefined}
                            {(row.entry.mainJsParts?.length ?? 0) > 0 ||
                            (row.entry.chunkGraph?.length ?? 0) > 0 ? (
                              <li className="pt-1">
                                <details>
                                  <summary className="cursor-pointer select-none text-[10px] text-sky-400/90 hover:text-sky-300">
                                    Main JS breakdown &amp; chunk graph
                                  </summary>
                                  <div className="mt-1.5 grid grid-cols-1 gap-3 rounded border border-zinc-800/80 bg-zinc-950/60 p-2.5 text-[10px] lg:grid-cols-2">
                                    {(row.entry.mainJsParts?.length ?? 0) > 0 ? (
                                      <div className="space-y-1">
                                        <div className="space-y-0.5">
                                          <div className="font-semibold tracking-wider text-zinc-400 uppercase">
                                            {row.entry.mainJsParts!.some((p) => p.gzipBytes !== undefined)
                                              ? 'Main JS Modules (min + gz)'
                                              : 'Main JS Modules (pre-minify)'}
                                          </div>
                                          <p className="font-sans text-[10px] leading-snug text-zinc-500">
                                            Tree-shaken modules in main only; per-group gzips sum slightly above single-file wire total.
                                          </p>
                                        </div>
                                        <ul className="space-y-1">
                                          {row.entry.mainJsParts!.map((part) => (
                                            <li key={part.label} className="space-y-0.5">
                                              <div className="flex items-baseline justify-between gap-2">
                                                <span className="truncate text-zinc-300">
                                                  {part.label}
                                                </span>
                                                <span className="shrink-0 text-zinc-400">
                                                  {part.sharePct.toFixed(1)}% ·{' '}
                                                  {part.gzipBytes !== undefined
                                                    ? `${fmtBytes(part.gzipBytes)} gz`
                                                    : fmtBytes(part.bytes)}
                                                </span>
                                              </div>
                                              <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                                                <div
                                                  className="h-full rounded-full bg-sky-400/70"
                                                  style={{
                                                    width: `${Math.min(100, Math.max(2, part.sharePct))}%`,
                                                  }}
                                                />
                                              </div>
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    ) : undefined}
                                    {(row.entry.chunkGraph?.length ?? 0) > 0 ? (
                                      <div className="space-y-1">
                                        <div className="font-semibold tracking-wider text-zinc-400 uppercase">
                                          Chunk Loading Graph
                                        </div>
                                        <ul className="space-y-1">
                                          {row.entry.chunkGraph!.map((node) => (
                                            <li
                                              key={node.chunk}
                                              className="space-y-0.5 border-l border-zinc-800 pl-2"
                                            >
                                              <div
                                                className={
                                                  node.chunk === 'main'
                                                    ? 'font-semibold text-emerald-300'
                                                    : 'font-semibold text-zinc-200'
                                                }
                                              >
                                                {node.chunk}
                                              </div>
                                              {node.loads?.length ? (
                                                <div className="text-zinc-400">
                                                  <span className="text-zinc-500">loads → </span>
                                                  <span className="text-sky-300">
                                                    {node.loads.join(', ')}
                                                  </span>
                                                </div>
                                              ) : undefined}
                                              {node.shares?.length ? (
                                                <div className="text-zinc-400">
                                                  <span className="text-zinc-500">uses → </span>
                                                  <span className="text-amber-300/90">
                                                    {node.shares.join(', ')}
                                                  </span>
                                                </div>
                                              ) : undefined}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    ) : undefined}
                                  </div>
                                </details>
                              </li>
                            ) : undefined}
                          </ul>
                        </td>
                      </tr>
                    );
                  }

                  const coreMs =
                    row.entry.coreMs ??
                    Math.max(
                      0,
                      row.entry.durationMs -
                        (row.entry.parts?.dependencyGraph?.durationMs ?? 0) -
                        (row.entry.parts?.apiContracts?.durationMs ?? 0)
                    );

                  return (
                    <tr
                      key={row.key}
                      className={`align-top transition-colors hover:bg-zinc-900/60 ${groupBorder}`}
                    >
                      <td className={`px-3 py-2.5 font-mono font-semibold whitespace-nowrap ${accent.text}`}>
                        {row.tag}
                      </td>
                      <td className="px-3 py-2.5 font-mono whitespace-nowrap text-indigo-300">
                        storybook
                      </td>
                      <td className="px-3 py-2.5 font-mono whitespace-nowrap text-zinc-300">
                        {row.entry.timestamp.replace('T', ' ').slice(0, 19)}Z
                      </td>
                      <td className="px-3 py-2.5 font-mono text-zinc-200">
                        {row.entry.machine}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold whitespace-nowrap text-sky-300 tabular-nums">
                        {fmtMs(row.entry.durationMs)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-zinc-300 tabular-nums">
                        {fmtBytes(row.entry.storybookTotalBytes)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums">
                        <ul className="space-y-1">
                          <li className="flex flex-wrap items-baseline gap-x-2">
                            <span className="w-36 shrink-0 text-zinc-400">Storybook Core</span>
                            <span className="text-sky-300">{fmtMs(coreMs)}</span>
                          </li>
                          {Object.entries(row.entry.parts ?? {}).map(([name, part]) => (
                            <li key={name} className="flex flex-wrap items-baseline gap-x-2 text-[10px]">
                              <span className="w-36 shrink-0 pl-3 text-zinc-400">{name}</span>
                              <span className="text-amber-300/90">{fmtMs(part.durationMs)}</span>
                              <span className="text-zinc-600">·</span>
                              <span className="text-zinc-500">
                                {fmtBytes(part.payloadBytes)} payload
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const meta: Meta<typeof BuildMetricsDashboard> = {
  title: 'Overview/Build Metrics',
  component: BuildMetricsDashboard,
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    a11y: { disable: true },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof BuildMetricsDashboard>;

export const BuildMetrics: Story = {
  name: 'Build Metrics',
};
