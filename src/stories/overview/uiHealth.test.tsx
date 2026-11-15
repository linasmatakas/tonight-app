import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import { MotionGlobalConfig } from 'motion/react';
import * as SharedUiBarrel from '#shared/ui';
import { ToastProvider } from '#context';
import { ToastContainer } from '#shell';
import {
  applyEnumLabels,
  extractVariantCode,
  type DocVariantItem,
  type StoryPlayContext,
} from '#storybook/storybookDocs';
import srcGraph from 'virtual:dependency-graph';
import apiContracts from 'virtual:api-contracts';
import knipReport from 'virtual:knip-report';
import {
  BoundaryRuleName,
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import { ContractAlignmentStatus } from '#storybook/overview/apiContractsTypes';
import {
  ALL_SHARED_ENUMS,
  ENUM_BY_NAME,
  ENUM_BY_SIGNATURE,
} from '#storybook/helpers/enumRegistry';
import { DEPENDENCY_GRAPH_CONFIG } from '../../../.storybook/overview/dependencyCruiserConfig';
import { evaluateEdgeViolations } from '../../../.storybook/overview/dependencyGraph/graphBuilder';
import type { TsModuleEntry } from '../../../.storybook/overview/dependencyGraph/tsSymbolResolver';
import { discoverPublicUiPrimitives } from './overviewUi';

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
  { eager: true }
);

describe('Component Play Interaction Suites (*.play.ts)', () => {
  for (const [storyRelPath, storyModule] of Object.entries(COMPONENT_STORY_MODULES)) {
    const category = storyRelPath.split('/')[1] ?? 'general';
    const categoryTitle = category.charAt(0).toUpperCase() + category.slice(1);
    const componentName = path.basename(storyRelPath, '.stories.tsx');
    const composed = composeStories(
      storyModule as Parameters<typeof composeStories>[0]
    ) as Record<string, React.ComponentType>;
    const PlaygroundStory = composed.Playground;
    const rawPlayground = (storyModule as Record<string, unknown>).Playground as
      | { play?: (ctx: StoryPlayContext) => Promise<void> | void }
      | undefined;
    const playFn = rawPlayground?.play;

    describe(categoryTitle, () => {
      it(`${componentName} (${componentName}.play.ts)`, async () => {
        expect(PlaygroundStory, `Missing Playground export in ${storyRelPath}`).toBeDefined();
        expect(
          playFn,
          `Missing play function on Playground in ${storyRelPath}`
        ).toBeTypeOf('function');

        const { container } = render(
          <ToastProvider>
            <ToastContainer />
            <PlaygroundStory />
          </ToastProvider>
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
  const uiRootDir = path.resolve(process.cwd(), 'src/components/ui');
  const storiesRootDir = path.resolve(process.cwd(), 'src/stories');

  const allUiTsxFiles = collectFilesByExtension(uiRootDir, '.tsx');
  const categoryDirs = ['presentation', 'forms', 'overlays'].map((sub) =>
    path.join(storiesRootDir, sub)
  );
  const allComponentStoryFiles = categoryDirs.flatMap((dir) =>
    collectFilesByExtension(dir, '.stories.tsx')
  );
  const allPlayFiles = categoryDirs.flatMap((dir) => collectFilesByExtension(dir, '.play.ts'));

  describe('Barrel Encapsulation & Discovery Contract', () => {
    it('dynamically discovers public UI primitives from #shared/ui and ensures non-empty barrel', () => {
      expect(PUBLIC_PRIMITIVES.length).toBeGreaterThan(0);

      for (const exportedKey of Object.keys(SharedUiBarrel)) {
        expect(
          PUBLIC_PRIMITIVES,
          `Unexpected non-component runtime export "${exportedKey}" leaked from #shared/ui barrel`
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
          `Encapsulation violation: internal module "${internalName}" leaked through #shared/ui`
        ).not.toContain(internalName);
      }
    });
  });

  describe('Storybook & Play Interaction Coverage Guardian', () => {
    it('guarantees every public primitive in #shared/ui has a corresponding *.stories.tsx file', () => {
      const storyNames = new Set(
        allComponentStoryFiles.map((filePath) => path.basename(filePath, '.stories.tsx'))
      );

      for (const primitive of PUBLIC_PRIMITIVES) {
        expect(
          storyNames.has(primitive),
          `Coverage violation: public primitive "${primitive}" is missing a *.stories.tsx file`
        ).toBe(true);
      }
    });

    it('guarantees every public primitive in #shared/ui has an isolated *.play.ts interaction suite', () => {
      const playNames = new Set(
        allPlayFiles.map((filePath) => path.basename(filePath, '.play.ts'))
      );

      for (const primitive of PUBLIC_PRIMITIVES) {
        expect(
          playNames.has(primitive),
          `Coverage violation: public primitive "${primitive}" is missing a *.play.ts companion file`
        ).toBe(true);
      }
    });

    it('prevents orphaned stories or play files in component categories that do not match a public #shared/ui primitive', () => {
      const primitiveSet = new Set(PUBLIC_PRIMITIVES);

      for (const storyPath of allComponentStoryFiles) {
        const storyName = path.basename(storyPath, '.stories.tsx');
        expect(
          primitiveSet.has(storyName),
          `Orphaned story file "${storyName}.stories.tsx" does not match any public #shared/ui export`
        ).toBe(true);
      }

      for (const playPath of allPlayFiles) {
        const playName = path.basename(playPath, '.play.ts');
        expect(
          primitiveSet.has(playName),
          `Orphaned play file "${playName}.play.ts" does not match any public #shared/ui export`
        ).toBe(true);
      }
    });

    it('guarantees every DocVariantItem resolves a non-empty code snippet with SNIPPET_BOX unwrapped', () => {
      for (const [storyRelPath, storyModule] of Object.entries(COMPONENT_STORY_MODULES)) {
        const metaDefault = (storyModule as { default?: { parameters?: { docs?: { variants?: DocVariantItem[] } } } }).default;
        const variants = metaDefault?.parameters?.docs?.variants ?? [];
        expect(
          variants.length,
          `Story "${storyRelPath}" must define at least one DocVariantItem in parameters.docs.variants`
        ).toBeGreaterThan(0);

        for (const variant of variants) {
          const resolvedCode = variant.code ?? extractVariantCode(variant.title);
          expect(
            Boolean(resolvedCode && resolvedCode.trim().length > 0),
            `Variant "${variant.title}" in ${storyRelPath} failed to resolve a code snippet`
          ).toBe(true);
          expect(
            resolvedCode,
            `Variant "${variant.title}" in ${storyRelPath} leaked SnippetBox wrapper into snippet`
          ).not.toContain('SnippetBox');
        }
      }
    });

    it('guarantees applyEnumLabels replaces SNIPPET_RENDERED string attributes with Enum identifiers from argTypes', () => {
      const sampleSnippet = '<IconButton variant="ghost" size="sm" aria-label="Notifications" />';
      const sampleArgTypes = {
        variant: {
          control: {
            type: 'select',
            labels: { ghost: 'ButtonVariant.GHOST', primary: 'ButtonVariant.PRIMARY' },
          },
        },
        size: {
          control: {
            type: 'select',
            labels: { sm: 'ButtonSize.SM', md: 'ButtonSize.MD' },
          },
        },
      };

      const formatted = applyEnumLabels(sampleSnippet, sampleArgTypes);
      expect(formatted).toBe(
        '<IconButton variant={ButtonVariant.GHOST} size={ButtonSize.SM} aria-label="Notifications" />'
      );

      const formFieldSnippet = `<Autocomplete\n  label="Venue Search"\n  name="venue"\n  required\n  value=""\n/>`;
      const formFieldArgTypes = {
        fieldStore: { control: false },
      };
      expect(applyEnumLabels(formFieldSnippet, formFieldArgTypes)).toBe(
        `<Autocomplete\n  {...form.getField('venue')}\n  label="Venue Search"\n/>`
      );

      const radioGroupCode = extractVariantCode(
        'Form Radiogroup Switcher (SegmentedControlRole.RADIOGROUP)'
      );
      expect(radioGroupCode).toContain("{...form.getField('field')}");

      const toggleCode = extractVariantCode(
        'Accessible Switch Without Visible Header (aria-label)'
      );
      expect(toggleCode).toContain("{...form.getField('field')}");
    });
  });

  describe('Component Documentation (JSDoc) Contract', () => {
    it('verifies every public primitive includes top-level JSDoc docstrings for autodocs and IDE tooltips', () => {
      const fileMap = new Map(
        allUiTsxFiles.map((filePath) => [path.basename(filePath, '.tsx'), filePath])
      );

      for (const primitive of PUBLIC_PRIMITIVES) {
        const filePath = fileMap.get(primitive);
        expect(filePath, `Source file for primitive "${primitive}" not found`).toBeDefined();

        if (filePath) {
          const content = fs.readFileSync(filePath, 'utf-8');
          const hasJSDoc =
            content.includes('/**') &&
            (content.includes(`export function ${primitive}`) ||
              content.includes(`export const ${primitive}`));
          expect(
            hasJSDoc,
            `Documentation violation: "${primitive}" is missing top-level JSDoc above its export`
          ).toBe(true);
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
          `Exported token/enum "${enumInfo.name}" in #shared/types must contain at least one member`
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

      const featureNodes = srcGraph.nodes.filter(
        (n) => n.category === SrcLayerCategory.FEATURES
      );
      expect(featureNodes.length).toBeGreaterThanOrEqual(5);
      for (const feature of featureNodes) {
        expect(
          feature.dependsOnIds.length + feature.usedByIds.length
        ).toBeGreaterThan(0);
      }
      const featuresWithDownstreamDeps = featureNodes.filter(
        (f) => f.dependsOnIds.length > 0
      );
      expect(featuresWithDownstreamDeps.length).toBeGreaterThanOrEqual(4);

      const tier4Nodes = srcGraph.nodes.filter(
        (n) => n.tier === DependencyTier.CONTRACTS_AND_DATA
      );
      expect(
        tier4Nodes.some((n) => n.category === SrcLayerCategory.SCHEMAS)
      ).toBe(true);
      expect(
        tier4Nodes.some((n) => n.category === SrcLayerCategory.UTILS)
      ).toBe(true);
      expect(
        tier4Nodes.some((n) => n.category === SrcLayerCategory.DATA)
      ).toBe(true);
      expect(
        tier4Nodes.some((n) => n.category === SrcLayerCategory.TYPES)
      ).toBe(true);

      const serverSingleton = srcGraph.nodes.find(
        (n) => n.id === 'server:backend'
      );
      expect(serverSingleton).toBeDefined();
      expect(serverSingleton?.tier).toBe(DependencyTier.CONSUMERS);
      expect(serverSingleton?.dependsOnIds.length).toBeGreaterThan(0);

      expect(srcGraph.sourceAudit.barrelFiles.length).toBeGreaterThan(5);
      expect(srcGraph.sourceAudit.unclassifiedSrcFiles.length).toBe(0);
    });

    it('detects synthetic violations across all 5 architectural boundary laws while permitting valid imports', () => {
      const ruleSet = DEPENDENCY_GRAPH_CONFIG.cruiseOptions.ruleSet;
      const emptyGraph = new Map<string, TsModuleEntry>();
      const check = (
        from: string,
        to: string,
        graph: Map<string, TsModuleEntry> = emptyGraph
      ) => evaluateEdgeViolations(from, to, ruleSet, graph).map((r) => r.name);

      // 1. Cross-Column Law (Left -> Right)
      expect(
        check('src/components/ui/Button.tsx', 'src/services/apiClient.ts')
      ).toContain(BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT);
      expect(
        check('src/utils/dateUtils.ts', 'src/components/ui/Button.tsx')
      ).toContain(BoundaryRuleName.TIER_FLOW_LEFT_TO_RIGHT);

      // 2. Intra-Column Law (Top -> Bottom)
      expect(
        check('src/services/apiClient.ts', 'src/hooks/useAuth.ts')
      ).toContain(BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM);
      expect(
        check('src/types/activity.ts', 'src/schemas/activitySchemas.ts')
      ).toContain(BoundaryRuleName.SECTION_FLOW_TOP_TO_BOTTOM);

      // 3. Feature & Widget Slice Isolation ($1 capture-group backreferences)
      expect(
        check(
          'src/components/features/auth/AuthModal.tsx',
          'src/components/features/activities/ActivityCard.tsx'
        )
      ).toContain(BoundaryRuleName.FEATURE_SLICE_ISOLATION);
      // Same feature slice ($1 === 'auth') and public widgets/ subfolder are permitted
      expect(
        check(
          'src/components/features/auth/AuthModal.tsx',
          'src/components/features/auth/LoginForm.tsx'
        )
      ).toEqual([]);
      expect(
        check(
          'src/components/features/auth/AuthModal.tsx',
          'src/components/features/activities/widgets/ActivitySummary.tsx'
        )
      ).toEqual([]);

      // 4. Node.js <-> Browser Runtime Isolation
      expect(
        check('server/routes/activities.ts', 'src/components/ui/Button.tsx')
      ).toContain(BoundaryRuleName.SERVER_NO_CLIENT_UI_OR_HOOKS);
      expect(
        check('src/App.tsx', 'server/routes/activities.ts')
      ).toContain(BoundaryRuleName.CLIENT_NO_SERVER_IMPORTS);

      // 5. Circular Dependency Detection
      const cyclicGraph = new Map<string, TsModuleEntry>([
        [
          'src/utils/a.ts',
          { source: 'src/utils/a.ts', dependencies: [{ resolved: 'src/utils/b.ts', dynamic: false }] },
        ],
        [
          'src/utils/b.ts',
          { source: 'src/utils/b.ts', dependencies: [{ resolved: 'src/utils/c.ts', dynamic: false }] },
        ],
        [
          'src/utils/c.ts',
          { source: 'src/utils/c.ts', dependencies: [{ resolved: 'src/utils/a.ts', dynamic: false }] },
        ],
      ]);
      expect(
        check('src/utils/a.ts', 'src/utils/b.ts', cyclicGraph)
      ).toContain(BoundaryRuleName.NO_CIRCULAR_DEPENDENCY);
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

      const activitiesPost = apiContracts.endpoints.find(
        (e) => e.id === 'POST /api/activities'
      );
      expect(activitiesPost).toBeDefined();
      expect(activitiesPost?.status).toBe(ContractAlignmentStatus.MATCHED);
      expect(
        activitiesPost?.server?.requestSchemas.map((s) => s.schemaName)
      ).toEqual(['addActivityRequestSchema']);
      expect(activitiesPost?.server?.responseZodSchemaName).toBe(
        'addActivityResponseSchema'
      );
      expect(activitiesPost?.server?.line).toBeGreaterThan(0);
      expect(
        activitiesPost?.server?.responses.some((r) => r.statusCode === 201)
      ).toBe(true);
      expect(activitiesPost?.server?.requestFields.length).toBeGreaterThan(5);
      expect(
        activitiesPost?.server?.responses[0]?.fields.some(
          (f) => f.name === 'activity'
        )
      ).toBe(true);
      expect(activitiesPost?.nestedModels.length).toBeGreaterThan(0);

      const activityModel = activitiesPost?.nestedModels.find(
        (m) => m.name === 'Activity'
      );
      expect(activityModel).toBeDefined();
      expect(
        activityModel?.fields.find((f) => f.name === 'createdAt')?.tsType
      ).toBe('Date');
      expect(
        activityModel?.fields.some((f) => f.tsType === 'unknown')
      ).toBe(false);

      const activitiesGet = apiContracts.endpoints.find(
        (e) => e.id === 'GET /api/activities'
      );
      expect(
        activitiesGet?.nestedModels.some((m) => m.name === 'Activity')
      ).toBe(true);

      const plusOnePost = apiContracts.endpoints.find(
        (e) => e.id === 'POST /api/activities/:id/plus-one'
      );
      expect(
        plusOnePost?.server?.requestSchemas.map((s) => s.schemaName)
      ).toEqual(['togglePlusOneParamsSchema', 'togglePlusOneRequestSchema']);

      const tiers = activitiesPost?.nestedModels.map((m) => m.tier) ?? [];
      expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    });
  });

  describe('Dead Code & Unused Exports Guardian (Knip)', () => {
    it('executes Knip cleanly and surfaces valid workspace audit rows', () => {
      expect(knipReport.errorMessage).toBeUndefined();
      expect(knipReport.generatedAt.length).toBeGreaterThan(0);
      expect(Array.isArray(knipReport.rows)).toBe(true);

      for (const row of knipReport.rows) {
        expect(row.id.length).toBeGreaterThan(0);
        expect(row.type.length).toBeGreaterThan(0);
        expect(row.file.length).toBeGreaterThan(0);
        expect(row.symbol.length).toBeGreaterThan(0);
      }
    });
  });
});
