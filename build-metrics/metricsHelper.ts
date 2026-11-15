import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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

interface ManifestItem {
  file?: string;
  name?: string;
  isEntry?: boolean;
  css?: string[];
}

interface TimestampedEntry {
  timestamp: string;
  [key: string]: unknown;
}

const MAX_HISTORY = 30;
const METRICS_DIR = path.resolve(process.cwd(), 'build-metrics');
const CACHE_DIR = path.resolve(
  process.cwd(),
  'node_modules/.cache/build-metrics'
);
const STORYBOOK_OUT_DIR = path.resolve(process.cwd(), 'storybook-static');
const activeTimers = new Map<string, number>();
const recordedParts: Record<string, PartTiming> = {};

export function startTimer(label: string): void {
  activeTimers.set(label, performance.now());
}

export function stopTimer(label: string, payloadBytes?: number): void {
  const started = activeTimers.get(label);
  if (started === undefined) {
    return;
  }
  activeTimers.delete(label);
  recordedParts[label] = {
    durationMs: Math.round(performance.now() - started),
    ...(payloadBytes !== undefined ? { payloadBytes } : {}),
  };
}

function machineName(): string {
  const host = os.hostname().replace(/\.local$/, '');
  return host && host !== 'localhost' ? host : 'gemini';
}

function computeBuildTag(): string {
  if (process.env.BUILD_TAG) {
    return process.env.BUILD_TAG;
  }
  const root = process.cwd();
  const hash = createHash('sha1');
  try {
    const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString('utf8')
      .trim();
    const status = execFileSync('git', ['status', '--porcelain'], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString('utf8')
      .trim();
    if (!status) {
      return sha;
    }
    hash.update(sha).update(status);
  } catch {
    // Non-git workspace fallback
  }

  const addTree = (dir: string): void => {
    if (!fs.existsSync(dir)) {
      return;
    }
    for (const entry of fs
      .readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        addTree(full);
      } else if (entry.isFile() && entry.name !== 'vitest-results.json') {
        const st = fs.statSync(full);
        hash.update(
          `${path.relative(root, full)}:${st.size}:${Math.trunc(st.mtimeMs)}\n`
        );
      }
    }
  };
  for (const rel of ['package.json', 'tsconfig.json', 'vite.config.ts']) {
    const p = path.join(root, rel);
    if (fs.existsSync(p)) {
      const st = fs.statSync(p);
      hash.update(`${rel}:${st.size}:${Math.trunc(st.mtimeMs)}\n`);
    }
  }
  addTree(path.join(root, 'src'));
  addTree(path.join(root, 'server'));
  addTree(path.join(root, '.storybook'));
  return hash.digest('hex').slice(0, 7);
}

function dirBytes(dir: string): number {
  if (!fs.existsSync(dir)) {
    return 0;
  }
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((sum, entry) => {
    const full = path.join(dir, entry.name);
    return (
      sum + (entry.isDirectory() ? dirBytes(full) : fs.statSync(full).size)
    );
  }, 0);
}

function statGzip(filePath: string | undefined): ByteStats | undefined {
  if (!filePath || !fs.existsSync(filePath)) {
    return undefined;
  }
  const buf = fs.readFileSync(filePath);
  return { bytes: buf.length, gzipBytes: gzipSync(buf).length };
}

function readJsonHistory(filePath: string): TimestampedEntry[] {
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is TimestampedEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as TimestampedEntry).timestamp === 'string'
      );
    }
  } catch {
    // Ignore malformed file
  }
  return [];
}

/**
 * Merges history across `build-metrics/`, `node_modules/.cache/build-metrics/`,
 * and `storybook-static/`, deduplicating by `tag` (keeping the latest build per tag)
 * so repeated builds on the same code state update in place without duplicate rows.
 */
function syncHistory(fileName: string, newEntry?: TimestampedEntry): void {
  const primaryPath = path.join(METRICS_DIR, fileName);
  const cachePath = path.join(CACHE_DIR, fileName);
  const sbPath = path.join(STORYBOOK_OUT_DIR, fileName);

  const byKey = new Map<string, TimestampedEntry>();
  const upsert = (item: TimestampedEntry): void => {
    const key =
      typeof item.tag === 'string' && item.tag.length > 0
        ? item.tag
        : item.timestamp;
    const prev = byKey.get(key);
    if (!prev || item.timestamp >= prev.timestamp) {
      byKey.set(key, item);
    }
  };

  for (const sourcePath of [sbPath, cachePath, primaryPath]) {
    for (const item of readJsonHistory(sourcePath)) {
      upsert(item);
    }
  }
  if (newEntry) {
    upsert(newEntry);
  }

  const merged = Array.from(byKey.values())
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .slice(-MAX_HISTORY);
  const serialized = `${JSON.stringify(merged, undefined, 2)}\n`;

  fs.mkdirSync(METRICS_DIR, { recursive: true });
  fs.writeFileSync(primaryPath, serialized, 'utf8');

  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cachePath, serialized, 'utf8');

  if (fs.existsSync(STORYBOOK_OUT_DIR)) {
    fs.writeFileSync(sbPath, serialized, 'utf8');
  }
}

export function appMetricsPlugin(): Plugin {
  let startedAt = 0;
  let outDir = path.resolve(process.cwd(), 'dist');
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
        outDir = path.resolve(process.cwd(), config.build.outDir);
      }
    },
    buildStart() {
      if (enabled) {
        startedAt = performance.now();
        syncHistory('app.json');
      }
    },
    closeBundle() {
      if (!enabled) {
        return;
      }
      const manifestPath = path.join(outDir, '.vite/manifest.json');
      const manifest = fs.existsSync(manifestPath)
        ? (JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<
            string,
            ManifestItem
          >)
        : {};
      const entry = manifest['index.html'];

      const seenFiles = new Set<string>();
      const lazyChunks: LazyChunkStats[] = Object.values(manifest)
        .filter((item) => !item.isEntry && item.file?.endsWith('.js'))
        .reduce<LazyChunkStats[]>((acc, item) => {
          if (!item.file || seenFiles.has(item.file)) {
            return acc;
          }
          seenFiles.add(item.file);
          const stats = statGzip(path.join(outDir, item.file));
          if (stats) {
            acc.push({
              name: item.name ?? path.basename(item.file, '.js'),
              bytes: stats.bytes,
              gzipBytes: stats.gzipBytes,
            });
          }
          return acc;
        }, [])
        .sort((a, b) => b.bytes - a.bytes);

      syncHistory('app.json', {
        tag: computeBuildTag(),
        timestamp: new Date().toISOString(),
        machine: machineName(),
        durationMs: Math.round(performance.now() - startedAt),
        distTotalBytes: dirBytes(outDir),
        mainJs: statGzip(
          entry?.file ? path.join(outDir, entry.file) : undefined
        ),
        mainCss: statGzip(
          entry?.css?.[0] ? path.join(outDir, entry.css[0]) : undefined
        ),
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
        outDir = path.resolve(process.cwd(), config.build.outDir);
      }
    },
    buildStart() {
      startedAt = performance.now();
      syncHistory('app.json');
      syncHistory('storybook.json');
    },
    closeBundle() {
      if (process.env.VITEST) {
        return;
      }
      const durationMs = Math.round(performance.now() - startedAt);
      const assetsDir = path.join(outDir, 'assets');
      const overviewChunkFiles = fs.existsSync(assetsDir)
        ? fs
            .readdirSync(assetsDir)
            .filter((f) =>
              /(DependencyMap|ApiContracts|KnipAudit|UIHealth|BuildMetrics)\.stories-.*\.js$/.test(
                f
              )
            )
        : [];
      const overviewChunks = overviewChunkFiles.reduce<ByteStats>(
        (acc, file) => {
          const stats = statGzip(path.join(assetsDir, file));
          return stats
            ? {
                bytes: acc.bytes + stats.bytes,
                gzipBytes: acc.gzipBytes + stats.gzipBytes,
              }
            : acc;
        },
        { bytes: 0, gzipBytes: 0 }
      );

      const parts = { ...recordedParts };
      const inProcessMs =
        (parts.dependencyGraph?.durationMs ?? 0) +
        (parts.apiContracts?.durationMs ?? 0);

      syncHistory('app.json');
      syncHistory('storybook.json', {
        tag: computeBuildTag(),
        timestamp: new Date().toISOString(),
        machine: machineName(),
        durationMs,
        coreMs: Math.max(0, durationMs - inProcessMs),
        parts,
        storybookTotalBytes: dirBytes(outDir),
        overviewChunks,
      });
    },
  };
}
