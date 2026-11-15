import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

interface ByteStats {
  bytes: number;
  gzipBytes: number;
}

interface LazyChunkStats extends ByteStats {
  name: string;
}

interface PartTiming {
  durationMs: number;
  payloadBytes?: number;
}

interface TimestampedEntry {
  timestamp: string;
  tag?: string;
  [key: string]: unknown;
}

const MAX_HISTORY = 30;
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
  const serialized = `${JSON.stringify(
    Array.from(byKey.values())
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
      .slice(-MAX_HISTORY),
    undefined,
    2
  )}\n`;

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
      let mainJs: ByteStats | undefined;
      let mainCss: ByteStats | undefined;
      const lazyChunks: LazyChunkStats[] = [];

      for (const item of Object.values(bundle)) {
        if (item.type === 'chunk') {
          const stats = bufStats(item.code)!;
          if (item.isEntry) {
            mainJs = stats;
          } else {
            lazyChunks.push({ name: item.name, ...stats });
          }
        } else if (item.fileName.endsWith('.css') && !mainCss) {
          mainCss = bufStats(item.source);
        }
      }
      lazyChunks.sort((a, b) => b.bytes - a.bytes);

      syncHistory('app.json', {
        tag: computeBuildTag(),
        timestamp: new Date().toISOString(),
        machine: machineName(),
        durationMs: Math.round(performance.now() - startedAt),
        distTotalBytes: dirBytes(outDir),
        mainJs,
        mainCss,
        lazyChunks,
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
