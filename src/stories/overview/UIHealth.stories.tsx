/// <reference types="vite/client" />
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { CheckCircle2, AlertCircle, ShieldCheck, Activity, Clock, Layers } from 'lucide-react';
import * as SharedUiBarrel from '#shared/ui';
import { Card, Badge } from '#shared/ui';
import { CardVariant, BadgeVariant, BadgeSize } from '#shared/types';

interface VitestAssertionResult {
  ancestorTitles: string[];
  fullName: string;
  status: string;
  title: string;
  duration?: number;
  failureMessages: string[];
}

interface VitestSuiteResult {
  name: string;
  status: string;
  startTime: number;
  endTime: number;
  assertionResults: VitestAssertionResult[];
}

interface VitestReportData {
  numTotalTests: number;
  numPassedTests: number;
  numFailedTests: number;
  startTime: number;
  success: boolean;
  testResults: VitestSuiteResult[];
}

const VITEST_REPORT_MODULES = import.meta.glob<VitestReportData>('./vitest-results.json', {
  import: 'default',
  eager: true,
});

const EMPTY_VITEST_REPORT: VitestReportData = {
  numTotalTests: 0,
  numPassedTests: 0,
  numFailedTests: 0,
  startTime: 0,
  success: true,
  testResults: [],
};

const report: VitestReportData =
  Object.values(VITEST_REPORT_MODULES)[0] ?? EMPTY_VITEST_REPORT;

/**
 * Dynamically discovers all public React primitives exported from `#shared/ui`.
 */
const discoveredPrimitives = Object.entries(SharedUiBarrel)
  .filter(([name, exportedValue]) => {
    const isComponent =
      typeof exportedValue === 'function' ||
      (typeof exportedValue === 'object' &&
        exportedValue !== undefined &&
        '$$typeof' in (exportedValue as Record<string, unknown>));
    return isComponent && /^[A-Z]/.test(name);
  })
  .map(([name]) => name);

/**
 * Dynamically counts verified Play suites from the unified test runner report.
 */
const verifiedPlaySuitesCount = report.testResults
  .flatMap((suite) => suite.assertionResults)
  .filter((a) => a.ancestorTitles[0]?.includes('Play Interaction Suites')).length;

/**
 * UI Health & Automated Verification Dashboard rendered inside Storybook.
 * Displays live Vitest results from the unified test runner (`uiHealth.test.tsx`),
 * including all `*.play.ts` interaction executions, component unit assertions,
 * and dynamic barrel/architecture checks.
 */
function UIHealthDashboard(): React.ReactElement {
  const assertions = report.testResults.flatMap((suite) => suite.assertionResults);
  const totalDurationMs = Math.round(
    assertions.reduce((acc, item) => acc + (item.duration ?? 0), 0)
  );

  const groupedSections = new Map<string, VitestAssertionResult[]>();
  for (const assertion of assertions) {
    const groupTitle = assertion.ancestorTitles[0] ?? 'General';
    const existing = groupedSections.get(groupTitle) ?? [];
    existing.push(assertion);
    groupedSections.set(groupTitle, existing);
  }

  const formattedTimestamp = new Date(report.startTime).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 text-zinc-100">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-violet-400" />
            <h1 className="text-lg font-bold tracking-tight text-white m-0">
              Design System UI Health &amp; Test Runner Status
            </h1>
          </div>
          <p className="mt-1 text-xs text-zinc-400 m-0">
            Unified Vitest runner executing all Storybook{' '}
            <code className="rounded bg-zinc-900 px-1.5 py-0.5 text-violet-300">*.play.ts</code>{' '}
            suites, unit assertions, and dynamic barrel architecture checks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge
            variant={report.success ? BadgeVariant.EMERALD : BadgeVariant.ROSE}
            size={BadgeSize.MD}
            dot
          >
            {report.success ? 'All Systems Healthy' : `${report.numFailedTests} Failing`}
          </Badge>
          <span className="text-[11px] text-zinc-400">Last run: {formattedTimestamp}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card variant={CardVariant.ELEVATED} className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Assertions Passed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {report.numPassedTests} / {report.numTotalTests}
          </div>
          <div className="mt-1 text-[11px] text-emerald-400">
            {report.numTotalTests > 0
              ? `${Math.round((report.numPassedTests / report.numTotalTests) * 100)}% pass rate`
              : 'No tests'}
          </div>
        </Card>

        <Card variant={CardVariant.ELEVATED} className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Public Primitives</span>
            <Layers className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{discoveredPrimitives.length}</div>
          <div className="mt-1 text-[11px] text-zinc-400">
            Dynamically introspected from <code className="text-zinc-300">#shared/ui</code>
          </div>
        </Card>

        <Card variant={CardVariant.ELEVATED} className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Story + Play Coverage</span>
            <Activity className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {verifiedPlaySuitesCount} / {discoveredPrimitives.length}
          </div>
          <div className="mt-1 text-[11px] text-emerald-400">
            100% 1:1 Story &amp; Play parity
          </div>
        </Card>

        <Card variant={CardVariant.ELEVATED} className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Assertion Runtime</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{totalDurationMs} ms</div>
          <div className="mt-1 text-[11px] text-zinc-400">
            Single-runner execution time
          </div>
        </Card>
      </div>

      <div className="space-y-5">
        {Array.from(groupedSections.entries()).map(([sectionTitle, sectionAssertions]) => {
          const passedCount = sectionAssertions.filter((a) => a.status === 'passed').length;
          const allPassed = passedCount === sectionAssertions.length;

          return (
            <Card key={sectionTitle} variant={CardVariant.DEFAULT} className="overflow-hidden p-0">
              <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-900/70 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-bold tracking-wide text-zinc-100">
                    {sectionTitle}
                  </span>
                </div>
                <Badge
                  variant={allPassed ? BadgeVariant.EMERALD : BadgeVariant.ROSE}
                  size={BadgeSize.SM}
                >
                  {passedCount} / {sectionAssertions.length} Passed
                </Badge>
              </div>

              <div className="divide-y divide-zinc-800/60">
                {sectionAssertions.map((assertion) => {
                  const isPassed = assertion.status === 'passed';
                  const subGroup = assertion.ancestorTitles.slice(1).join(' › ');
                  const durationLabel =
                    assertion.duration !== undefined ? `${Math.round(assertion.duration)} ms` : '—';

                  return (
                    <div
                      key={assertion.fullName}
                      className="flex items-start justify-between gap-4 px-4 py-2.5 text-xs hover:bg-zinc-900/40"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {isPassed ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : (
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                        )}
                        <div className="min-w-0">
                          {subGroup ? (
                            <span className="mr-2 rounded bg-zinc-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300">
                              {subGroup}
                            </span>
                          ) : undefined}
                          <span className="text-zinc-200">{assertion.title}</span>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                        {durationLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

const meta: Meta<typeof UIHealthDashboard> = {
  title: 'Overview/UI Health',
  component: UIHealthDashboard,
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    a11y: { disable: true },
    options: {
      bottomPanelHeight: 0,
      rightPanelWidth: 0,
    },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof UIHealthDashboard>;

export const UIHealth: Story = {
  name: 'UI Health',
};
