import path from 'node:path';
import { createOptions, createSession, type Issue } from 'knip/session';
import type { KnipAuditPayload, KnipRow } from '#storybook/overview/knipTypes';

function toKnipRow(rootDir: string, issue: Issue): KnipRow | undefined {
  const file = path.relative(rootDir, issue.filePath).replace(/\\/g, '/');
  let symbol: string;
  if (issue.symbols) {
    symbol = issue.symbols
      .map((s) => s.symbol)
      .filter(Boolean)
      .join(' | ');
  } else if (issue.type === 'files') {
    symbol = path.basename(issue.symbol || file);
  } else if (issue.parentSymbol) {
    symbol = `${issue.parentSymbol}.${issue.symbol}`;
  } else {
    symbol = issue.symbol;
  }

  if (!symbol) {
    return undefined;
  }

  return {
    id: `${issue.type}:${file}:${symbol}:${issue.line ?? 0}`,
    type: issue.type,
    file,
    symbol,
    line: issue.line,
  };
}

/**
 * Runs Knip in-process with incremental caching and flattens active issues into table rows.
 */
export async function buildKnipAuditPayload(rootDir: string): Promise<KnipAuditPayload> {
  const generatedAt = new Date().toISOString();

  try {
    const options = await createOptions({
      cwd: rootDir,
      isSession: true,
      isShowProgress: false,
      args: { cache: true, 'no-progress': true },
    });
    const session = await createSession(options);
    const { issues } = session.getResults();
    const rows: KnipRow[] = [];

    for (const [issueType, isEnabled] of Object.entries(options.includedIssueTypes)) {
      if (!isEnabled) {
        continue;
      }
      const records = issues[issueType as keyof typeof issues];
      for (const fileIssues of Object.values(records)) {
        for (const issue of Object.values(fileIssues)) {
          const row = toKnipRow(rootDir, issue);
          if (row) {
            rows.push(row);
          }
        }
      }
    }

    rows.sort(
      (a, b) =>
        a.type.localeCompare(b.type) ||
        a.file.localeCompare(b.file) ||
        (a.line ?? 0) - (b.line ?? 0) ||
        a.symbol.localeCompare(b.symbol),
    );

    return { generatedAt, rows };
  } catch (error) {
    return {
      generatedAt,
      rows: [],
      errorMessage: error instanceof Error ? error.message : 'Unknown error running Knip',
    };
  }
}
