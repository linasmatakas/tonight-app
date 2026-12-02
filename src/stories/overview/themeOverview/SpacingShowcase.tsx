import React from 'react';

const SPEC_LABEL_CLASSES =
  'pointer-events-none absolute z-10 flex items-center whitespace-nowrap font-mono text-[10px] leading-none text-violet-300';

const SPEC_LABEL_TRAILING = 'left-full top-1/2 ml-3 -translate-y-1/2';

/** Absolutely positioned token annotation — never participates in layout flow. */
function SpecLabel({ label, className, style }: { label: string; className: string; style?: React.CSSProperties }) {
  return (
    <span className={`${SPEC_LABEL_CLASSES} ${className}`} style={style}>
      {label}
    </span>
  );
}

export function SpacingAndSizingShowcase() {
  return (
    /* Page gutter → section gap → cards → form rhythm. Pink = padding, cyan = gap/height. */
    <div
      className="relative rounded-lg border border-dashed border-pink-500/50 bg-pink-500/10"
      style={{ padding: 'var(--spacing-page-x)' }}
    >
      <SpecLabel
        label="px-page-x · 16px → 24px sm:"
        className="top-0"
        style={{ left: 'var(--spacing-page-x)', height: 'var(--spacing-page-x)' }}
      />

      <div className="flex flex-col" style={{ gap: 'var(--spacing-section)' }}>
        <div
          className="relative rounded-lg border border-zinc-700 bg-pink-500/15"
          style={{ padding: 'var(--spacing-card)' }}
        >
          <SpecLabel
            label="p-card · 16px"
            className="top-0"
            style={{ left: 'var(--spacing-card)', height: 'var(--spacing-card)' }}
          />
          <div className="flex flex-col items-start gap-3 rounded-sm bg-zinc-950 p-3">
            <div
              className="relative flex rounded-md border border-cyan-400/70 bg-pink-500/25"
              style={{ height: 'var(--height-control)', paddingInline: 'var(--spacing-control-x)' }}
            >
              <span className="flex items-center bg-zinc-900 text-xs text-zinc-100">Control label</span>
              <SpecLabel label="h-control · 40px · px-control-x · 14px" className={SPEC_LABEL_TRAILING} />
            </div>
            <div
              className="relative flex items-center rounded-md border border-cyan-400/70 bg-zinc-900 px-3 text-xs text-zinc-100"
              style={{ height: 'var(--height-control-compact)' }}
            >
              Compact control
              <SpecLabel label="h-control-compact · 32px" className={SPEC_LABEL_TRAILING} />
            </div>
          </div>

          {/* Fills the real flex gap below this card without adding a flow element */}
          <div
            className="pointer-events-none absolute inset-x-0 top-full flex items-center justify-center bg-cyan-500/10"
            style={{ height: 'var(--spacing-section)' }}
          >
            <SpecLabel label="gap-section · 24px" className="relative" />
          </div>
        </div>

        <div
          className="relative rounded-lg border border-zinc-700 bg-pink-500/15"
          style={{ padding: 'var(--spacing-card)' }}
        >
          <SpecLabel
            label="p-card · 16px"
            className="top-0"
            style={{ left: 'var(--spacing-card)', height: 'var(--spacing-card)' }}
          />
          <div className="rounded-sm bg-zinc-950 p-3">
            <div className="flex max-w-xs flex-col">
              <div className="text-xs text-zinc-200">Field label</div>
              <div className="relative bg-cyan-500/25" style={{ height: 'var(--spacing-field-label)' }}>
                <SpecLabel label="gap-field-label · 8px" className={SPEC_LABEL_TRAILING} />
              </div>
              <div
                className="flex items-center rounded-md border border-zinc-700 bg-zinc-900 px-3 text-xs text-zinc-400"
                style={{ height: 'var(--height-control)' }}
              >
                Input control
              </div>
              <div className="relative bg-cyan-500/25" style={{ height: 'var(--spacing-field-feedback)' }}>
                <SpecLabel label="gap-field-feedback · 4px" className={SPEC_LABEL_TRAILING} />
              </div>
              <div className="text-[11px] text-zinc-400">Helper or error copy</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
