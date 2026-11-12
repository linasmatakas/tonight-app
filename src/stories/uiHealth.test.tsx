import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import { MotionGlobalConfig } from 'motion/react';
import * as SharedUiBarrel from '#shared/ui';
import * as DesignSystemTypes from '#shared/types';
import { ToastProvider } from '#context';
import { ToastContainer } from '#shell';
import {
  applyEnumLabels,
  extractVariantCode,
  type DocVariantItem,
  type StoryPlayContext,
} from '#storybook/storybookDocs';
import srcGraph from 'virtual:dependency-graph';
import {
  BoundaryRuleName,
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/helpers/dependencyGraphTypes';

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
const PUBLIC_PRIMITIVES = Object.entries(SharedUiBarrel)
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
  './{presentation,forms,overlays}/*.stories.tsx',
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
    it('dynamically verifies all exported design token enums and constant maps have valid members', () => {
      const runtimeTypeExports = Object.entries(DesignSystemTypes).filter(
        ([name, value]) =>
          /^[A-Z]/.test(name) &&
          typeof value === 'object' &&
          value !== undefined &&
          !Array.isArray(value)
      );

      expect(runtimeTypeExports.length).toBeGreaterThan(0);

      for (const [enumName, enumObj] of runtimeTypeExports) {
        const keys = Object.keys(enumObj as Record<string, unknown>);
        expect(
          keys.length,
          `Exported token/enum "${enumName}" in #shared/types must contain at least one member`
        ).toBeGreaterThan(0);
      }
    });
  });

  describe('Source Code (src/) Dependency & Scoping Guardian (dependency-cruiser)', () => {
    it('extracts 4-tier src/ architecture, attributes feature reachability via TS symbols, and detects active boundary violations', () => {
      expect(srcGraph.summary.totalSrcFiles).toBeGreaterThan(45);
      expect(srcGraph.summary.totalNodes).toBeGreaterThan(30);
      expect(srcGraph.summary.totalEdges).toBeGreaterThan(40);
      expect(srcGraph.summary.violationCount).toBeGreaterThan(0);
      expect(
        srcGraph.violations.some(
          (v) => v.ruleName === BoundaryRuleName.FEATURE_SLICE_ISOLATION
        )
      ).toBe(true);
      expect(
        srcGraph.violations.some(
          (v) => v.ruleName === BoundaryRuleName.UI_LAYER_PURITY
        )
      ).toBe(true);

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
        tier4Nodes.some((n) => n.category === SrcLayerCategory.TYPES)
      ).toBe(true);
      expect(
        tier4Nodes.some((n) => n.category === SrcLayerCategory.DATA)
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
  });
});
