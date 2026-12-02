import React from 'react';

export const UTILITY_HEADING_CLASSES = 'text-sm font-semibold';

/** CSS custom property name — muted, secondary reference. */
export function TokenName({ value }: { value: string }) {
  return <code className="select-all font-mono text-[11px] text-zinc-500">{value}</code>;
}

/** Tailwind utility / class name — primary purple, what consumers actually type. */
export function UtilityName({ value, className }: { value: string; className?: string }) {
  return <code className={`select-all font-mono text-violet-300 ${className ?? 'text-[11px]'}`}>{value}</code>;
}

export function CategoryDivider({ label, subtitle }: { label: string; subtitle: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-zinc-800 pb-2 pt-2">
      <span className="text-xs font-bold uppercase tracking-widest text-violet-400">{label}</span>
      <span className="text-xs text-zinc-500">{subtitle}</span>
    </div>
  );
}

export function SectionHeading({
  title,
  utilityHint,
  description,
  count,
}: {
  title: string;
  utilityHint?: string;
  description?: string;
  count: number;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="m-0 text-base font-bold tracking-tight text-zinc-100">{title}</h2>
        <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-400">
          {count}
        </span>
        {utilityHint ? <span className="font-mono text-xs text-violet-300">→ {utilityHint}</span> : undefined}
      </div>
      {description ? <p className="m-0 max-w-3xl text-xs leading-relaxed text-zinc-400">{description}</p> : undefined}
    </div>
  );
}

/** Shared preview card shell for Radii, Focus Rings, and Neon utilities. */
export function PreviewCard({
  stage,
  utility,
  tokenName,
  description,
}: {
  stage: React.ReactNode;
  utility: string;
  tokenName?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
      {stage}
      <div className="flex flex-col gap-1">
        <UtilityName value={utility} className={UTILITY_HEADING_CLASSES} />
        {tokenName ? <TokenName value={tokenName} /> : undefined}
        {description ? <p className="m-0 mt-1 text-xs leading-relaxed text-zinc-300">{description}</p> : undefined}
      </div>
    </div>
  );
}
