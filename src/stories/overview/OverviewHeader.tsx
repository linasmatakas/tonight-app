import React from 'react';

export interface OverviewHeaderProps {
  icon: React.ReactNode;
  title: string;
  metrics?: React.ReactNode[];
  centerContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Shared top header strip used by all full-screen Overview dashboards
 * (Dependency Map & API Contracts) to enforce identical typography,
 * padding, glassmorphism surface, and metric strip alignment.
 */
export const OverviewHeader: React.FC<OverviewHeaderProps> = ({
  icon,
  title,
  metrics,
  centerContent,
  rightContent,
  children,
}) => {
  const hasSecondaryContent = Boolean(centerContent || rightContent);

  return (
    <header className="z-30 shrink-0 border-b border-zinc-800 bg-zinc-900/90 px-5 py-2 font-sans backdrop-blur-md">
      <div
        className={`flex min-h-[2.25rem] flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0 ${
          hasSecondaryContent ? 'justify-between' : 'justify-start'
        }`}
      >
        <div className="flex flex-wrap items-center justify-start gap-x-3 gap-y-1 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            {icon}
            <h1 className="m-0 text-sm font-bold tracking-tight text-white whitespace-nowrap">
              {title}
            </h1>
          </div>

          {metrics && metrics.length > 0 ? (
            <>
              <span aria-hidden="true" className="text-zinc-700 shrink-0">
                |
              </span>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs tabular-nums">
                {metrics.map((metric, index) => (
                  <React.Fragment key={index}>
                    {index > 0 ? (
                      <span aria-hidden="true" className="text-zinc-700 shrink-0">
                        ·
                      </span>
                    ) : undefined}
                    {metric}
                  </React.Fragment>
                ))}
              </div>
            </>
          ) : undefined}
        </div>

        {centerContent}
        {rightContent}
      </div>

      {children ? (
        <div className="mt-2 border-t border-zinc-800/80 pt-2">
          {children}
        </div>
      ) : undefined}
    </header>
  );
};
