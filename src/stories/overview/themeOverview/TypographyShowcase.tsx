import React from 'react';
import { ThemeTokenKind, type ScrapedCssUtility, type ScrapedThemeToken } from './themeTokensParser';
import { TokenName, UTILITY_HEADING_CLASSES, UtilityName } from './themeOverviewUi';

const TYPE_SPECIMEN_TEXT = 'What\u2019s the move tonight? Late-night plans & moves';

function orderTypographyTokens(tokens: ScrapedThemeToken[]): ScrapedThemeToken[] {
  const fonts = tokens.filter((token) => token.kind === ThemeTokenKind.FONT);
  const sizes = tokens.filter((token) => token.kind !== ThemeTokenKind.FONT).reverse();
  return [...fonts, ...sizes];
}

function extractApplySummary(body: string): string {
  return body
    .split('\n')
    .map((line) =>
      line
        .replace(/^@apply\s+/, '')
        .replace(/;$/, '')
        .trim(),
    )
    .filter(Boolean)
    .join(' · ');
}

export function TypographySpecimenList({ tokens }: { tokens: ScrapedThemeToken[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900/70 via-zinc-950 to-zinc-950">
      {orderTypographyTokens(tokens).map((token) => {
        const isFont = token.kind === ThemeTokenKind.FONT;
        return (
          <div
            key={token.name}
            className="grid grid-cols-1 items-baseline gap-x-10 gap-y-2 border-b border-zinc-800/50 px-6 py-6 last:border-b-0 md:grid-cols-[220px_1fr]"
          >
            <div className="flex flex-col gap-1">
              <UtilityName value={token.tailwindHint ?? token.name} className={UTILITY_HEADING_CLASSES} />
              <TokenName value={token.name} />
              <span className="select-all break-words font-mono text-[11px] text-zinc-500">{token.value}</span>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              {isFont ? (
                <div
                  className="truncate text-4xl font-bold leading-tight tracking-tight text-zinc-100"
                  style={{ fontFamily: `var(${token.name})` }}
                >
                  tonite — {TYPE_SPECIMEN_TEXT}
                </div>
              ) : (
                <div className="truncate leading-tight text-zinc-100" style={{ fontSize: `var(${token.name})` }}>
                  {TYPE_SPECIMEN_TEXT}
                </div>
              )}
              {token.comment ? <p className="m-0 text-xs text-zinc-500">{token.comment}</p> : undefined}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TypographyPresetList({ presets }: { presets: ScrapedCssUtility[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900/70 via-zinc-950 to-zinc-950">
      {presets.map((preset) => (
        <div
          key={preset.name}
          className="grid grid-cols-1 items-baseline gap-x-10 gap-y-2 border-b border-zinc-800/50 px-6 py-5 last:border-b-0 md:grid-cols-[220px_1fr]"
        >
          <div className="flex flex-col gap-1">
            <UtilityName value={preset.name} className={UTILITY_HEADING_CLASSES} />
            <TokenName value={extractApplySummary(preset.body)} />
          </div>
          <div className={`min-w-0 truncate ${preset.name}`}>{TYPE_SPECIMEN_TEXT}</div>
        </div>
      ))}
    </div>
  );
}
