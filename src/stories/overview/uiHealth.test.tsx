import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { composeStories } from '@storybook/react-vite';
import { MotionGlobalConfig } from 'motion/react';
import * as SharedUiBarrel from '#shared/ui';
import { AppRoutePath } from '#shared/types';
import { useToast } from '#shared/store/ui';
import { ToastContainer } from '#shell';
import { getRegisteredRouteSummaries } from './dependencyMap/routeMapUtils';
import { extractVariantCode, type DocVariantItem, type StoryPlayContext } from '#storybook/storybookDocs';
import srcGraph from 'virtual:dependency-graph';
import apiContracts from 'virtual:api-contracts';
import knipReport from 'virtual:knip-report';
import scrapedThemeData from 'virtual:theme-tokens';
import {
  BoundaryRuleName,
  DependencyTier,
  RoutePresentation,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import { ContractAlignmentStatus } from '#storybook/overview/apiContractsTypes';
import { ALL_SHARED_ENUMS, ENUM_BY_NAME, ENUM_BY_SIGNATURE } from '#storybook/helpers/enumRegistry';
import { discoverPublicUiPrimitives } from './overviewUi';
import { ThemeTokenKind } from './themeOverview/themeTokensTypes';

MotionGlobalConfig.skipAnimations = true;

// Polyfill ResizeObserver and scrollIntoView for jsdom environment
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}

if (typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.scrollIntoView !== 'function') {
  HTMLElement.prototype.scrollIntoView = () => undefined;
}

afterEach(() => {
  cleanup();
  useToast.getState().clearToasts();
});

/**
 * Dynamically discovers all public React primitives exported from `#shared/ui` at runtime.
 */
const PUBLIC_PRIMITIVES = discoverPublicUiPrimitives(SharedUiBarrel);

/**
 * Recursively collects all file paths matching a given extension inside a directory.
 */
function collectFilesByExtension(dirPath: string, extension: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesByExtension(fullPath, extension));
    } else if (entry.isFile() && entry.name.endsWith(extension)) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Dynamically loads all component *.stories.tsx modules across presentation, forms, and overlays.
 */
const COMPONENT_STORY_MODULES = import.meta.glob<Record<string, unknown>>(
  '../{presentation,forms,overlays}/*.stories.tsx',
  { eager: true },
);

describe('Component Play Interaction Suites (*.play.ts)', () => {
  for (const [storyRelPath, storyModule] of Object.entries(COMPONENT_STORY_MODULES)) {
    const category = storyRelPath.split('/')[1] ?? 'general';
    const categoryTitle = category.charAt(0).toUpperCase() + category.slice(1);
    const componentName = path.basename(storyRelPath, '.stories.tsx');
    const composed = composeStories(storyModule as Parameters<typeof composeStories>[0]) as Record<
      string,
      React.ComponentType
    >;
    const PlaygroundStory = composed.Playground;
    const rawPlayground = (storyModule as Record<string, unknown>).Playground as
      { play?: (ctx: StoryPlayContext) => Promise<void> | void } | undefined;
    const playFn = rawPlayground?.play;

    describe(categoryTitle, () => {
      it(`${componentName} (${componentName}.play.ts)`, async () => {
        expect(PlaygroundStory, `Missing Playground export in ${storyRelPath}`).toBeDefined();
        expect(playFn, `Missing play function on Playground in ${storyRelPath}`).toBeTypeOf('function');

        const { container } = render(
          <>
            <ToastContainer />
            <PlaygroundStory />
          </>,
        );

        if (playFn) {
          await playFn({
            canvasElement: container,
            step: async (_label, stepCallback) => {
              await stepCallback();
            },
          });
        }
      });
    });
  }
});

describe('Design System Health & Architecture Guardian', () => {
  const uiRootDir = path.resolve(process.cwd(), 'src/ui');
  const storiesRootDir = path.resolve(process.cwd(), 'src/stories');

  const allUiTsxFiles = collectFilesByExtension(uiRootDir, '.tsx');
  const categoryDirs = ['presentation', 'forms', 'overlays'].map((sub) => path.join(storiesRootDir, sub));
  const allComponentStoryFiles = categoryDirs.flatMap((dir) => collectFilesByExtension(dir, '.stories.tsx'));
  const allPlayFiles = categoryDirs.flatMap((dir) => collectFilesByExtension(dir, '.play.ts'));

  describe('Barrel Encapsulation & Discovery Contract', () => {
    it('dynamically discovers public UI primitives from #shared/ui and ensures non-empty barrel', () => {
      expect(PUBLIC_PRIMITIVES.length).toBeGreaterThan(0);

      for (const exportedKey of Object.keys(SharedUiBarrel)) {
        expect(
          PUBLIC_PRIMITIVES,
          `Unexpected non-component runtime export "${exportedKey}" leaked from #shared/ui barrel`,
        ).toContain(exportedKey);
      }
    });

    it('ensures internal UI helper files (not in index.ts) are never leaked through #shared/ui', () => {
      const barrelSource = fs.readFileSync(path.join(uiRootDir, 'index.ts'), 'utf-8');
      const unexportedUiFiles = allUiTsxFiles.filter((filePath) => {
        const baseName = path.basename(filePath, '.tsx');
        return !barrelSource.includes(`/${baseName}'`) && !barrelSource.includes(`/${baseName}"`);
      });

      expect(unexportedUiFiles.length).toBeGreaterThan(0);

      const exportedKeys = Object.keys(SharedUiBarrel);
      for (const internalFilePath of unexportedUiFiles) {
        const internalName = path.basename(internalFilePath, '.tsx');
        expect(
          exportedKeys,
          `Encapsulation violation: internal module "${internalName}" leaked through #shared/ui`,
        ).not.toContain(internalName);
      }
    });
  });

  describe('Storybook & Play Interaction Coverage Guardian', () => {
    it('guarantees every public primitive in #shared/ui has a corresponding *.stories.tsx file', () => {
      const storyNames = new Set(allComponentStoryFiles.map((filePath) => path.basename(filePath, '.stories.tsx')));

      for (const primitive of PUBLIC_PRIMITIVES) {
        expect(
          storyNames.has(primitive),
          `Coverage violation: public primitive "${primitive}" is missing a *.stories.tsx file`,
        ).toBe(true);
      }
    });

    it('guarantees every public primitive in #shared/ui has an isolated *.play.ts interaction suite', () => {
      const playNames = new Set(allPlayFiles.map((filePath) => path.basename(filePath, '.play.ts')));

      for (const primitive of PUBLIC_PRIMITIVES) {
        expect(
          playNames.has(primitive),
          `Coverage violation: public primitive "${primitive}" is missing a *.play.ts companion file`,
        ).toBe(true);
      }
    });

    it('prevents orphaned stories or play files in component categories that do not match a public #shared/ui primitive', () => {
      const primitiveSet = new Set(PUBLIC_PRIMITIVES);

      for (const storyPath of allComponentStoryFiles) {
        const storyName = path.basename(storyPath, '.stories.tsx');
        expect(
          primitiveSet.has(storyName),
          `Orphaned story file "${storyName}.stories.tsx" does not match any public #shared/ui export`,
        ).toBe(true);
      }

      for (const playPath of allPlayFiles) {
        const playName = path.basename(playPath, '.play.ts');
        expect(
          primitiveSet.has(playName),
          `Orphaned play file "${playName}.play.ts" does not match any public #shared/ui export`,
        ).toBe(true);
      }
    });

    it('guarantees every DocVariantItem resolves a non-empty code snippet with SNIPPET_BOX unwrapped', () => {
      for (const [storyRelPath, storyModule] of Object.entries(COMPONENT_STORY_MODULES)) {
        const metaDefault = (storyModule as { default?: { parameters?: { docs?: { variants?: DocVariantItem[] } } } })
          .default;
        const variants = metaDefault?.parameters?.docs?.variants ?? [];
        expect(
          variants.length,
          `Story "${storyRelPath}" must define at least one DocVariantItem in parameters.docs.variants`,
        ).toBeGreaterThan(0);

        for (const variant of variants) {
          const resolvedCode = variant.code ?? extractVariantCode(variant.title);
          expect(
            Boolean(resolvedCode && resolvedCode.trim().length > 0),
            `Variant "${variant.title}" in ${storyRelPath} failed to resolve a code snippet`,
          ).toBe(true);
          expect(
            resolvedCode,
            `Variant "${variant.title}" in ${storyRelPath} leaked SnippetBox wrapper into snippet`,
          ).not.toContain('SnippetBox');
        }
      }
    });
  });

  describe('Component Documentation (JSDoc) Contract', () => {
    it('verifies every public primitive includes top-level JSDoc docstrings for autodocs and IDE tooltips', () => {
      const fileMap = new Map(allUiTsxFiles.map((filePath) => [path.basename(filePath, '.tsx'), filePath]));

      for (const primitive of PUBLIC_PRIMITIVES) {
        const filePath = fileMap.get(primitive);
        expect(filePath, `Source file for primitive "${primitive}" not found`).toBeDefined();

        if (filePath) {
          const content = fs.readFileSync(filePath, 'utf-8');
          const hasJSDoc =
            content.includes('/**') &&
            (content.includes(`export function ${primitive}`) || content.includes(`export const ${primitive}`));
          expect(hasJSDoc, `Documentation violation: "${primitive}" is missing top-level JSDoc above its export`).toBe(
            true,
          );
        }
      }
    });
  });

  describe('Design Token & Enum Registry Alignment', () => {
    it('dynamically verifies all exported design token enums have valid members and unique value signatures', () => {
      expect(ALL_SHARED_ENUMS.length).toBeGreaterThan(20);
      expect(ENUM_BY_NAME.size).toBe(ALL_SHARED_ENUMS.length);
      expect(ENUM_BY_SIGNATURE.size).toBe(ALL_SHARED_ENUMS.length);

      for (const enumInfo of ALL_SHARED_ENUMS) {
        expect(
          enumInfo.entries.length,
          `Exported token/enum "${enumInfo.name}" in #shared/types must contain at least one member`,
        ).toBeGreaterThan(0);
      }
    });
  });

  describe('Source Code (src/) Dependency & Scoping Guardian', () => {
    it('extracts 4-tier src/ architecture, attributes feature reachability via TS symbols, and reports consistent boundary audit', () => {
      expect(srcGraph.summary.totalSrcFiles).toBeGreaterThan(45);
      expect(srcGraph.summary.totalNodes).toBeGreaterThan(30);
      expect(srcGraph.summary.totalEdges).toBeGreaterThan(40);
      expect(srcGraph.summary.violationCount).toBe(0);
      expect(srcGraph.summary.violationCount).toBe(srcGraph.violations.length);

      for (const violation of srcGraph.violations) {
        expect(Object.values(BoundaryRuleName)).toContain(violation.ruleName);
        expect(violation.fromPath.length).toBeGreaterThan(0);
        expect(violation.toPath.length).toBeGreaterThan(0);
      }

      const featureNodes = srcGraph.nodes.filter((n) => n.category === SrcLayerCategory.FEATURES);
      expect(featureNodes.length).toBeGreaterThanOrEqual(5);
      for (const feature of featureNodes) {
        expect(feature.dependsOnIds.length + feature.usedByIds.length).toBeGreaterThan(0);
      }
      const featuresWithDownstreamDeps = featureNodes.filter((f) => f.dependsOnIds.length > 0);
      expect(featuresWithDownstreamDeps.length).toBeGreaterThanOrEqual(4);

      const tier4Nodes = srcGraph.nodes.filter((n) => n.tier === DependencyTier.CONTRACTS_AND_DATA);
      expect(tier4Nodes.some((n) => n.category === SrcLayerCategory.SCHEMAS)).toBe(true);
      expect(tier4Nodes.some((n) => n.category === SrcLayerCategory.UTILS)).toBe(true);
      expect(tier4Nodes.some((n) => n.category === SrcLayerCategory.DATA)).toBe(true);
      expect(tier4Nodes.some((n) => n.category === SrcLayerCategory.TYPES)).toBe(true);

      const serverSingleton = srcGraph.nodes.find((n) => n.id === 'server:backend');
      expect(serverSingleton).toBeDefined();
      expect(serverSingleton?.tier).toBe(DependencyTier.CONSUMERS);
      expect(serverSingleton?.dependsOnIds.length).toBeGreaterThan(0);

      expect(srcGraph.sourceAudit.barrelFiles.length).toBeGreaterThan(5);
      expect(srcGraph.sourceAudit.unclassifiedSrcFiles.length).toBe(0);
      expect(srcGraph.rules.length).toBeGreaterThanOrEqual(20);
      const activeRuleNames = new Set(srcGraph.rules.map((r) => r.ruleName));
      for (const ruleName of Object.values(BoundaryRuleName)) {
        expect(
          activeRuleNames.has(ruleName),
          `Expected at least one active boundary rule for category "${ruleName}"`,
        ).toBe(true);
      }

      const registeredRoutes = getRegisteredRouteSummaries(srcGraph.routes);
      expect(registeredRoutes.length).toBeGreaterThanOrEqual(2);
      for (const route of registeredRoutes) {
        const targetNode = srcGraph.nodes.find((n) => n.id === route.targetNodeId);
        expect(
          targetNode,
          `Route "${route.fullPath}" references unknown dependency graph node "${route.targetNodeId}"`,
        ).toBeDefined();
        expect(
          targetNode?.memberFiles.some((filePath) => filePath.endsWith(`/${route.componentFile}`)),
          `Route "${route.fullPath}" points to componentFile "${route.componentFile}" which is not in ${route.targetNodeId}`,
        ).toBe(true);
      }
      const homeRoute = registeredRoutes.find((r) => r.fullPath === AppRoutePath.HOME);
      const activityRoute = registeredRoutes.find((r) => r.fullPath === '/activities/$activityId');
      expect(homeRoute?.presentation).toBe(RoutePresentation.PAGE);
      expect(homeRoute?.domainKey).toBe('activities');
      expect(homeRoute?.componentFile).toBe('MainFeed.tsx');
      expect(homeRoute?.searchParamKeys).toEqual(
        expect.arrayContaining(['scope', 'category', 'sort', 'q', 'past', 'view']),
      );
      expect(activityRoute?.presentation).toBe(RoutePresentation.MODAL);
      expect(activityRoute?.domainKey).toBe('activities');
      expect(activityRoute?.componentFile).toBe('ActivityDetailModal.tsx');
      expect(activityRoute?.parentPath).toBe(AppRoutePath.HOME);
      expect(activityRoute?.isLazy).toBe(true);
      expect(activityRoute?.searchParamKeys).toBeUndefined();
    });
  });

  describe('Server & Client API Contracts Guardian', () => {
    it('derives server-centric request and response contracts directly from live Express routes and Zod schemas', () => {
      expect(apiContracts.summary.totalEndpoints).toBeGreaterThanOrEqual(20);
      expect(apiContracts.summary.matchedCount).toBeGreaterThanOrEqual(15);
      expect(apiContracts.summary.clientMismatchCount).toBe(0);
      expect(apiContracts.summary.schemaDriftCount).toBe(0);
      expect(apiContracts.meta?.domainLabels).toBeDefined();
      expect(apiContracts.meta?.errorStatusMeta?.[400]).toBeDefined();

      const matched = apiContracts.endpoints.filter((e) => e.status === ContractAlignmentStatus.MATCHED);
      expect(matched.length).toBe(apiContracts.summary.matchedCount);

      for (const endpoint of matched) {
        expect(endpoint.server?.line ?? 0).toBeGreaterThan(0);
        const tiers = endpoint.nestedModels.map((m) => m.tier);
        expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
        for (const model of endpoint.nestedModels) {
          expect(
            model.fields.some((f) => f.tsType === 'unknown'),
            `Model "${model.name}" in "${endpoint.id}" has unresolved field type`,
          ).toBe(false);
        }
      }
    });
  });

  describe('Dead Code & Unused Exports Guardian (Knip)', () => {
    it('executes Knip cleanly with zero dead-code findings', () => {
      expect(knipReport.errorMessage).toBeUndefined();
      expect(knipReport.generatedAt.length).toBeGreaterThan(0);
      expect(knipReport.rows).toEqual([]);
    });
  });

  describe('Theme & Design Tokens Scraping Guardian', () => {
    it('scrapes theme.css and neon.css via PostCSS with resolved color aliases, sorted z-layers, and unique utilities', () => {
      const scraped = scrapedThemeData;

      expect(scraped.sections.length).toBeGreaterThanOrEqual(5);
      const allThemeTokens = scraped.sections.flatMap((section) => section.tokens);
      expect(allThemeTokens.length).toBeGreaterThanOrEqual(40);

      for (const section of scraped.sections) {
        expect(section.tokens.length, `Theme section "${section.title}" must not be empty`).toBeGreaterThan(0);
      }

      // Every core token kind must be represented
      const representedKinds = new Set(allThemeTokens.map((t) => t.kind));
      for (const requiredKind of [
        ThemeTokenKind.COLOR,
        ThemeTokenKind.FONT,
        ThemeTokenKind.TEXT,
        ThemeTokenKind.SPACING,
        ThemeTokenKind.HEIGHT,
        ThemeTokenKind.RADIUS,
        ThemeTokenKind.MOTION,
      ]) {
        expect(representedKinds.has(requiredKind), `Expected @theme tokens to include category "${requiredKind}"`).toBe(
          true,
        );
      }

      // No duplicate @theme token names
      const themeTokenNames = new Set<string>();
      for (const token of allThemeTokens) {
        expect(themeTokenNames.has(token.name), `Duplicate @theme token "${token.name}"`).toBe(false);
        themeTokenNames.add(token.name);
        expect(token.value.trim().length, `Token "${token.name}" has an empty value`).toBeGreaterThan(0);
      }

      // Color groups present and all color aliases resolved (no lingering var(--...))
      const colorGroupIds = new Set(scraped.colorGroups.map((g) => g.id));
      for (const requiredGroup of ['surfaces', 'content', 'lines', 'accent']) {
        expect(colorGroupIds.has(requiredGroup), `Missing expected color group "${requiredGroup}"`).toBe(true);
      }
      for (const token of allThemeTokens) {
        if (token.kind === ThemeTokenKind.COLOR) {
          expect(
            /^var\(--/.test(token.value.trim()),
            `Color token "${token.name}" has unresolved alias "${token.value}"`,
          ).toBe(false);
        }
      }

      // :root z-index layers must be numeric and strictly sorted ascending
      expect(scraped.zIndexTokens.length).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < scraped.zIndexTokens.length; i += 1) {
        const numericVal = Number(scraped.zIndexTokens[i].value);
        expect(Number.isFinite(numericVal), `z-index token "${scraped.zIndexTokens[i].name}" must be numeric`).toBe(
          true,
        );
        if (i > 0) {
          expect(numericVal).toBeGreaterThanOrEqual(Number(scraped.zIndexTokens[i - 1].value));
        }
      }
      expect(scraped.runtimeOffsetTokens.length).toBeGreaterThanOrEqual(1);

      // @utility extraction captures typography presets, focus rings, and neon utilities with unique names
      expect(scraped.typographyPresets.length).toBeGreaterThanOrEqual(3);
      expect(scraped.focusUtilities.length).toBeGreaterThanOrEqual(1);
      expect(scraped.neonUtilities.length).toBeGreaterThanOrEqual(3);

      const allUtilities = [
        ...scraped.typographyPresets,
        ...scraped.focusUtilities,
        ...scraped.otherUtilities,
        ...scraped.neonUtilities,
      ];
      const utilityNames = new Set<string>();
      for (const util of allUtilities) {
        expect(utilityNames.has(util.name), `Duplicate @utility "${util.name}"`).toBe(false);
        utilityNames.add(util.name);
        expect(util.name.startsWith('scrollbar-')).toBe(false);
        expect(util.name.startsWith('modal-')).toBe(false);
      }
    });

    it('pins all package.json dependency versions without range prefixes', () => {
      const pkgPath = path.resolve(process.cwd(), 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
      const unpinned = Object.entries(allDeps)
        .filter(([, version]) => /^[~^*]/.test(version.trim()))
        .map(([name, version]) => `${name}@${version}`);
      expect(unpinned, `Unpinned package.json dependencies: ${unpinned.join(', ')}`).toEqual([]);
    });
  });
});
