import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { transformSync } from 'esbuild';
import type { Plugin, Rollup } from 'vite';
import type {
  ByteStats,
  ChunkGraphNode,
  JsPartStat,
  LazyChunkStats,
  PartTiming,
} from './types';

interface TimestampedEntry {
  timestamp: string;
  tag?: string;
  [key: string]: unknown;
}

const MAX_HISTORY = 30;
const MAX_MAIN_JS_PARTS = 8;
const ROOT_DIR = process.cwd();
const METRICS_DIR = path.join(ROOT_DIR, 'build-metrics');
const CACHE_DIR = path.join(ROOT_DIR, 'node_modules/.cache/build-metrics');
const STORYBOOK_OUT_DIR = path.join(ROOT_DIR, 'storybook-static');

const activeTimers = new Map<string, number>();
const recordedParts: Record<string, PartTiming> = {};

export function startTimer(label: string): void {
  activeTimers.set(label, performance.now());
}

export function stopTimer(label: string, payloadBytes?: number): void {
  const started = activeTimers.get(label);
  if (started !== undefined) {
    activeTimers.delete(label);
    recordedParts[label] = {
      durationMs: Math.round(performance.now() - started),
      ...(payloadBytes !== undefined ? { payloadBytes } : {}),
    };
  }
}

function machineName(): string {
  const host = os.hostname().replace(/\.local$/, '');
  return host && host !== 'localhost' ? host : 'gemini';
}

function computeBuildTag(): string {
  const mtimes = ['src', 'server', '.storybook'].flatMap((folder) => {
    const dir = path.join(ROOT_DIR, folder);
    if (!fs.existsSync(dir)) {
      return [];
    }
    return fs
      .readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name !== 'vitest-results.json')
      .map((e) => fs.statSync(path.join(e.parentPath, e.name)).mtimeMs);
  });
  return Math.trunc(Math.max(0, ...mtimes)).toString(36).slice(-7);
}

function dirBytes(dir: string): number {
  if (!fs.existsSync(dir)) {
    return 0;
  }
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .reduce(
      (sum, e) =>
        e.isFile() ? sum + fs.statSync(path.join(e.parentPath, e.name)).size : sum,
      0
    );
}

function bufStats(content: string | Uint8Array | undefined): ByteStats | undefined {
  if (content === undefined) {
    return undefined;
  }
  const buf =
    typeof content === 'string' ? Buffer.from(content, 'utf8') : Buffer.from(content);
  return { bytes: buf.length, gzipBytes: gzipSync(buf).length };
}

function measureGroupCode(snippets: string[]): ByteStats {
  const joined = snippets.join('\n');
  try {
    const minified = transformSync(joined, { minify: true, loader: 'js' }).code;
    return bufStats(minified) ?? { bytes: 0, gzipBytes: 0 };
  } catch {
    return bufStats(joined) ?? { bytes: 0, gzipBytes: 0 };
  }
}

function classifyModule(rawId: string): string {
  const cleanId = rawId.replace(/\\/g, '/').split('?')[0] ?? rawId;
  if (cleanId.startsWith('\0')) {
    return 'vite/runtime';
  }
  const nmIdx = cleanId.lastIndexOf('/node_modules/');
  if (nmIdx !== -1) {
    const afterNm = cleanId.slice(nmIdx + '/node_modules/'.length);
    const parts = afterNm.split('/');
    if (parts[0]?.startsWith('@') && parts[1]) {
      return `${parts[0]}/${parts[1]}`;
    }
    return parts[0] || 'node_modules';
  }
  const rootPrefix = `${ROOT_DIR.replace(/\\/g, '/')}/`;
  if (cleanId.startsWith(rootPrefix)) {
    const rel = cleanId.slice(rootPrefix.length);
    if (rel.startsWith('src/components/ui/')) {
      return 'src/ui';
    }
    if (rel.startsWith('src/components/features/')) {
      const slice = rel.split('/')[3];
      return slice ? `src/features/${slice}` : 'src/features';
    }
    if (rel.startsWith('src/components/shell/')) {
      return 'src/shell';
    }
    if (rel.startsWith('src/components/')) {
      return 'src/components';
    }
    if (rel.startsWith('src/')) {
      const group = rel.split('/')[1];
      if (group && !group.includes('.')) {
        return `src/${group}`;
      }
      return `src/${rel.slice(4).replace(/\.[^.]+$/, '')}`;
    }
    return rel.split('/')[0] || 'app';
  }
  return 'other';
}

function summarizeMainJsParts(mainChunk: Rollup.OutputChunk): JsPartStat[] | undefined {
  const groupedSnippets = new Map<string, string[]>();

  for (const [moduleId, mod] of Object.entries(mainChunk.modules)) {
    if (mod.renderedLength <= 0 || !mod.code) {
      continue;
    }
    const label = classifyModule(moduleId);
    const bucket = groupedSnippets.get(label);
    if (bucket) {
      bucket.push(mod.code);
    } else {
      groupedSnippets.set(label, [mod.code]);
    }
  }

  if (groupedSnippets.size === 0) {
    return undefined;
  }

  const measured = Array.from(groupedSnippets.entries())
    .map(([label, snippets]) => ({ label, ...measureGroupCode(snippets) }))
    .filter((item) => item.gzipBytes > 0)
    .sort((a, b) => b.gzipBytes - a.gzipBytes);

  const totalGzipBytes = measured.reduce((sum, item) => sum + item.gzipBytes, 0);
  if (totalGzipBytes <= 0) {
    return undefined;
  }

  const top = measured.slice(0, MAX_MAIN_JS_PARTS);
  const restSnippets = measured
    .slice(MAX_MAIN_JS_PARTS)
    .flatMap((item) => groupedSnippets.get(item.label) ?? []);

  if (restSnippets.length > 0) {
    top.push({ label: 'other', ...measureGroupCode(restSnippets) });
  }

  return top.map(({ label, bytes, gzipBytes }) => ({
    label,
    bytes,
    gzipBytes,
    sharePct: Math.round((gzipBytes / totalGzipBytes) * 1000) / 10,
  }));
}

function extractChunkGraph(bundle: Rollup.OutputBundle): ChunkGraphNode[] | undefined {
  const chunks: Rollup.OutputChunk[] = [];
  const fileToName = new Map<string, string>();

  for (const item of Object.values(bundle)) {
    if (item.type === 'chunk') {
      chunks.push(item);
      fileToName.set(item.fileName, item.isEntry ? 'main' : item.name);
    }
  }

  const toChunkNames = (files: string[], exclude: Set<string>): string[] => {
    const names = new Set<string>();
    for (const file of files) {
      const resolved = fileToName.get(file) ?? path.basename(file);
      if (!exclude.has(resolved)) {
        names.add(resolved);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  };

  const nodes: ChunkGraphNode[] = [];
  for (const item of chunks) {
    const chunk = item.isEntry ? 'main' : item.name;
    const loads = toChunkNames(item.dynamicImports, new Set([chunk]));
    const shares = toChunkNames(item.imports, new Set([chunk, 'main']));
    if (item.isEntry || loads.length > 0 || shares.length > 0) {
      nodes.push({
        chunk,
        ...(loads.length > 0 ? { loads } : {}),
        ...(shares.length > 0 ? { shares } : {}),
      });
    }
  }

  nodes.sort((a, b) => {
    if (a.chunk === 'main') {
      return -1;
    }
    if (b.chunk === 'main') {
      return 1;
    }
    return a.chunk.localeCompare(b.chunk);
  });

  return nodes.length > 0 ? nodes : undefined;
}

function readJsonHistory(filePath: string): TimestampedEntry[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
    return Array.isArray(parsed) ? (parsed as TimestampedEntry[]) : [];
  } catch {
    return [];
  }
}

function syncHistory(fileName: string, newEntry?: TimestampedEntry): void {
  const targets = [
    path.join(STORYBOOK_OUT_DIR, fileName),
    path.join(CACHE_DIR, fileName),
    path.join(METRICS_DIR, fileName),
  ];
  const byKey = new Map<string, TimestampedEntry>();
  for (const item of [...targets.flatMap(readJsonHistory), ...(newEntry ? [newEntry] : [])]) {
    if (typeof item?.timestamp !== 'string') {
      continue;
    }
    const key = item.tag || item.timestamp;
    const prev = byKey.get(key);
    if (!prev || item.timestamp >= prev.timestamp) {
      byKey.set(key, item);
    }
  }
  const entries = Array.from(byKey.values())
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .slice(-MAX_HISTORY);
  const lines = entries.map((entry) => `  ${JSON.stringify(entry)}`);
  const serialized = lines.length > 0 ? `[\n${lines.join(',\n')}\n]\n` : '[]\n';

  for (const dir of [
    METRICS_DIR,
    CACHE_DIR,
    ...(fs.existsSync(STORYBOOK_OUT_DIR) ? [STORYBOOK_OUT_DIR] : []),
  ]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, fileName), serialized, 'utf8');
  }
}

export function appMetricsPlugin(): Plugin {
  let startedAt = 0;
  let outDir = path.join(ROOT_DIR, 'dist');
  let enabled = false;

  return {
    name: 'app-metrics',
    apply: 'build',
    configResolved(config) {
      enabled =
        config.command === 'build' &&
        !process.env.VITEST &&
        !config.plugins.some((p) => p.name === 'storybook-metrics');
      if (config.build.outDir) {
        outDir = path.resolve(ROOT_DIR, config.build.outDir);
      }
    },
    buildStart() {
      if (enabled) {
        startedAt = performance.now();
      }
    },
    writeBundle(_options, bundle) {
      if (!enabled) {
        return;
      }
      let mainChunk: Rollup.OutputChunk | undefined;
      let mainJs: ByteStats | undefined;
      let mainCss: ByteStats | undefined;
      const lazyChunks: LazyChunkStats[] = [];

      for (const item of Object.values(bundle)) {
        if (item.type === 'chunk') {
          const stats = bufStats(item.code)!;
          if (item.isEntry) {
            mainChunk = item;
            mainJs = stats;
          } else {
            lazyChunks.push({ name: item.name, ...stats });
          }
        } else if (item.fileName.endsWith('.css') && !mainCss) {
          mainCss = bufStats(item.source);
        }
      }
      lazyChunks.sort((a, b) => b.bytes - a.bytes);
      const mainJsParts = mainChunk ? summarizeMainJsParts(mainChunk) : undefined;
      const chunkGraph = extractChunkGraph(bundle);

      syncHistory('app.json', {
        tag: computeBuildTag(),
        timestamp: new Date().toISOString(),
        machine: machineName(),
        durationMs: Math.round(performance.now() - startedAt),
        distTotalBytes: dirBytes(outDir),
        mainJs,
        mainCss,
        lazyChunks,
        ...(mainJsParts ? { mainJsParts } : {}),
        ...(chunkGraph ? { chunkGraph } : {}),
      });
    },
  };
}

export function storybookMetricsPlugin(): Plugin {
  let startedAt = 0;
  let outDir = STORYBOOK_OUT_DIR;

  return {
    name: 'storybook-metrics',
    apply: 'build',
    configResolved(config) {
      if (config.build.outDir) {
        outDir = path.resolve(ROOT_DIR, config.build.outDir);
      }
    },
    buildStart() {
      startedAt = performance.now();
      syncHistory('app.json');
    },
    closeBundle() {
      if (process.env.VITEST) {
        return;
      }
      const durationMs = Math.round(performance.now() - startedAt);
      const parts = { ...recordedParts };
      const inProcessMs =
        (parts.dependencyGraph?.durationMs ?? 0) +
        (parts.apiContracts?.durationMs ?? 0) +
        (parts.knipReport?.durationMs ?? 0);

      syncHistory('storybook.json', {
        tag: computeBuildTag(),
        timestamp: new Date().toISOString(),
        machine: machineName(),
        durationMs,
        coreMs: Math.max(0, durationMs - inProcessMs),
        parts,
        storybookTotalBytes: dirBytes(outDir),
      });
    },
  };
}
