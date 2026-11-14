import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import type { KnipAuditPayload, KnipRow } from '#storybook/overview/knipTypes';

const execFileAsync = promisify(execFile);

interface RawKnipSymbol {
  name?: string;
  line?: number;
}

function flattenKnipIssues(
  rawIssues: Array<Record<string, unknown>>
): KnipRow[] {
  const rows: KnipRow[] = [];

  for (const record of rawIssues) {
    const file = String(record.file ?? '').replace(/\\/g, '/');

    for (const [issueType, value] of Object.entries(record)) {
      if (issueType === 'file' || !value) {
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          if (Array.isArray(item)) {
            const group = item as RawKnipSymbol[];
            const symbol = group.map((g) => g.name ?? '').filter(Boolean).join(' | ');
            if (symbol) {
              const line = group[0]?.line;
              rows.push({
                id: `${issueType}:${file}:${symbol}:${line ?? 0}`,
                type: issueType,
                file,
                symbol,
                line,
              });
            }
          } else if (item && typeof item === 'object') {
            const sym = item as RawKnipSymbol;
            const symbol =
              issueType === 'files'
                ? path.basename(sym.name || file)
                : (sym.name ?? '');
            if (symbol) {
              rows.push({
                id: `${issueType}:${file}:${symbol}:${sym.line ?? 0}`,
                type: issueType,
                file,
                symbol,
                line: sym.line,
              });
            }
          }
        }
      } else if (typeof value === 'object') {
        for (const [parent, members] of Object.entries(
          value as Record<string, RawKnipSymbol[]>
        )) {
          if (!Array.isArray(members)) {
            continue;
          }
          for (const sym of members) {
            const symbol = sym.name ? `${parent}.${sym.name}` : parent;
            rows.push({
              id: `${issueType}:${file}:${symbol}:${sym.line ?? 0}`,
              type: issueType,
              file,
              symbol,
              line: sym.line,
            });
          }
        }
      }
    }
  }

  return rows.sort(
    (a, b) =>
      a.type.localeCompare(b.type) ||
      a.file.localeCompare(b.file) ||
      (a.line ?? 0) - (b.line ?? 0) ||
      a.symbol.localeCompare(b.symbol)
  );
}

/**
 * Runs Knip and flattens its JSON issue output into table rows.
 */
export async function buildKnipAuditPayload(
  rootDir: string
): Promise<KnipAuditPayload> {
  const generatedAt = new Date().toISOString();
  const knipBin = path.join(rootDir, 'node_modules/.bin/knip');

  try {
    const { stdout } = await execFileAsync(
      knipBin,
      ['--reporter', 'json', '--no-exit-code'],
      { cwd: rootDir, maxBuffer: 10 * 1024 * 1024 }
    );
    const parsed = JSON.parse(stdout) as {
      issues?: Array<Record<string, unknown>>;
    };
    return {
      generatedAt,
      rows: flattenKnipIssues(parsed.issues ?? []),
    };
  } catch (error) {
    return {
      generatedAt,
      rows: [],
      errorMessage:
        error instanceof Error ? error.message : 'Unknown error running Knip',
    };
  }
}
