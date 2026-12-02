import React, { useEffect, useRef, useState } from 'react';
import type { ScrapedThemeToken } from './themeTokensParser';

const COLOR_SWATCH_SIZE_PX = 320;

function computeBalancedColumns(itemCount: number, containerWidth: number): number {
  if (itemCount <= 1) {
    return 1;
  }
  const maxCols = Math.max(1, Math.floor(containerWidth / COLOR_SWATCH_SIZE_PX));
  if (itemCount <= maxCols) {
    return itemCount;
  }
  const rows = Math.ceil(itemCount / maxCols);
  return Math.ceil(itemCount / rows);
}

function ColorSquareTile({ token }: { token: ScrapedThemeToken }) {
  const isLight = Boolean(token.isLightColor);
  const inkColor = isLight ? '#09090b' : '#fafafa';
  const mutedInkColor = isLight ? 'rgba(9, 9, 11, 0.48)' : 'rgba(250, 250, 250, 0.45)';
  const descInkColor = isLight ? 'rgba(9, 9, 11, 0.75)' : 'rgba(250, 250, 250, 0.75)';

  return (
    <div
      className="grid max-w-full grid-rows-[1fr_auto_1fr] items-center justify-items-center p-5 text-center"
      style={{
        width: COLOR_SWATCH_SIZE_PX,
        height: COLOR_SWATCH_SIZE_PX,
        backgroundColor: `var(${token.name})`,
        color: inkColor,
      }}
    >
      <div aria-hidden="true" />

      {/* Vertically centered identity block — stays aligned at identical Y across row */}
      <div className="flex w-full flex-col items-center gap-2">
        <h3
          className="m-0 select-all font-mono font-bold leading-tight tracking-tight"
          style={{ fontSize: token.value.length > 10 ? '20px' : '32px' }}
        >
          {token.value}
        </h3>
        {token.tailwindHint ? (
          <div className="select-all font-mono text-base font-bold break-all">{token.tailwindHint}</div>
        ) : undefined}
        <div className="select-all font-mono text-xs font-normal break-all" style={{ color: mutedInkColor }}>
          {token.name}
        </div>
      </div>

      {/* Description flows below center; only shifts above if it exceeds remaining space */}
      <div className="self-start pt-3">
        {token.comment ? (
          <p className="m-0 max-w-[260px] text-xs leading-relaxed" style={{ color: descInkColor }}>
            {token.comment}
          </p>
        ) : undefined}
      </div>
    </div>
  );
}

export function TouchingSwatchGrid({ tokens }: { tokens: ScrapedThemeToken[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(1280);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }
    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const cols = computeBalancedColumns(tokens.length, containerWidth);

  return (
    <div ref={containerRef} className="w-full">
      <div
        className="grid w-fit max-w-full gap-0"
        style={{
          gridTemplateColumns: `repeat(${cols}, min(100%, ${COLOR_SWATCH_SIZE_PX}px))`,
        }}
      >
        {tokens.map((token) => (
          <ColorSquareTile key={token.name} token={token} />
        ))}
      </div>
    </div>
  );
}
