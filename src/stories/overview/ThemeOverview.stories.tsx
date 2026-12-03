import React, { useMemo } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Palette } from 'lucide-react';
import themeCssRaw from '../../styles/theme.css?raw';
import neonCssRaw from '../../styles/neon.css?raw';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';
import { scrapeThemeSources, ThemeTokenKind, type ScrapedThemeSection } from './themeOverview/themeTokensParser';
import { CategoryDivider, SectionHeading } from './themeOverview/themeOverviewUi';
import { TouchingSwatchGrid } from './themeOverview/ColorSwatches';
import { SpacingAndSizingShowcase } from './themeOverview/SpacingShowcase';
import { TypographyPresetList, TypographySpecimenList } from './themeOverview/TypographyShowcase';
import {
  FocusRingShowcaseGrid,
  NeonUtilityGrid,
  OtherUtilitiesTable,
  RadiusShowcaseGrid,
  RuntimeOffsetsTable,
  TokenScaleTable,
  ZIndexTable,
} from './themeOverview/UtilityShowcases';

const SECTION_DESCRIPTIONS_BY_KIND: Partial<Record<ThemeTokenKind, string>> = {
  [ThemeTokenKind.FONT]:
    'Chakra Petch display headings paired with Plus Jakarta Sans body copy across a tight 10px–36px semantic scale.',
  [ThemeTokenKind.SPACING]:
    'Shared layout gutters, card/modal padding, and form rhythm tokens (responsive page/modal gutters step up at sm: 640px).',
  [ThemeTokenKind.HEIGHT]: 'Uniform control heights so header buttons, inputs, and segmented controls align cleanly.',
  [ThemeTokenKind.RADIUS]: 'Sharp 4px / 6px / 8px architectural corner scale tuned for the neon signage aesthetic.',
  [ThemeTokenKind.MOTION]:
    'Shared timing and easing curves for micro-interactions, drawers/panels, and modal overlays. Respects prefers-reduced-motion.',
};

function ThemeSectionBody({ section }: { section: ScrapedThemeSection }) {
  if (section.primaryKind === ThemeTokenKind.FONT || section.primaryKind === ThemeTokenKind.TEXT) {
    return <TypographySpecimenList tokens={section.tokens} />;
  }
  if (section.primaryKind === ThemeTokenKind.RADIUS) {
    return <RadiusShowcaseGrid tokens={section.tokens} />;
  }
  return <TokenScaleTable tokens={section.tokens} />;
}

function ThemeOverviewDashboard(): React.ReactElement {
  const themeData = useMemo(
    () =>
      scrapeThemeSources({
        themeCss: themeCssRaw,
        neonCss: neonCssRaw,
      }),
    [],
  );

  const spacingSizingSections = useMemo(
    () =>
      themeData.sections.filter(
        (s) => s.primaryKind === ThemeTokenKind.SPACING || s.primaryKind === ThemeTokenKind.HEIGHT,
      ),
    [themeData.sections],
  );
  const otherSections = useMemo(
    () =>
      themeData.sections.filter(
        (s) =>
          s.primaryKind !== ThemeTokenKind.COLOR &&
          s.primaryKind !== ThemeTokenKind.SPACING &&
          s.primaryKind !== ThemeTokenKind.HEIGHT,
      ),
    [themeData.sections],
  );

  const totalThemeTokens = useMemo(
    () => themeData.sections.reduce((sum, s) => sum + s.tokens.length, 0),
    [themeData.sections],
  );
  const totalUtilities =
    themeData.typographyPresets.length +
    themeData.focusUtilities.length +
    themeData.otherUtilities.length +
    themeData.neonUtilities.length;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <OverviewHeader
        icon={<Palette className="h-4 w-4 shrink-0 text-violet-400" />}
        title="Theme & Design Tokens"
        metrics={[
          <span key="tokens" className="text-zinc-400 whitespace-nowrap tabular-nums">
            {totalThemeTokens} @theme tokens
          </span>,
          <span key="utilities" className="text-zinc-400 whitespace-nowrap tabular-nums">
            {totalUtilities} @utility classes
          </span>,
          <span key="z" className="text-zinc-400 whitespace-nowrap tabular-nums">
            {themeData.zIndexTokens.length} z-layers
          </span>,
        ]}
      />

      <div className="min-h-0 flex-1 overflow-auto px-6 py-8">
        <div className="mx-auto max-w-7xl space-y-20">
          {/* 1. COLORS */}
          {themeData.colorGroups.length > 0 ? (
            <div className="space-y-8">
              <CategoryDivider label="01 · Colors" subtitle="Surfaces, ink, borders, and semantic status palettes" />
              <div className="space-y-6">
                {themeData.colorGroups.map((group) => (
                  <TouchingSwatchGrid key={group.id} tokens={group.tokens} />
                ))}
              </div>
            </div>
          ) : undefined}

          {/* 2. SPACING & SIZING */}
          {spacingSizingSections.length > 0 ? (
            <div className="space-y-14">
              <CategoryDivider label="02 · Spacing & Sizing" subtitle="Layout rhythm, gutters, and control heights" />
              <SpacingAndSizingShowcase />
              {spacingSizingSections.map((section) => (
                <section key={section.id} className="space-y-4">
                  <SectionHeading
                    title={section.title}
                    utilityHint={section.utilityHint}
                    description={SECTION_DESCRIPTIONS_BY_KIND[section.primaryKind]}
                    count={section.tokens.length}
                  />
                  <ThemeSectionBody section={section} />
                </section>
              ))}
            </div>
          ) : undefined}

          {/* 3. TYPOGRAPHY, RADII, MOTION & UTILITIES */}
          {otherSections.length > 0 || totalUtilities > 0 ? (
            <div className="space-y-14">
              <CategoryDivider
                label="03 · Typography, Radii, Motion & Neon"
                subtitle="Type hierarchy, corner geometry, motion curves, and light emission"
              />
              {otherSections.map((section) => (
                <React.Fragment key={section.id}>
                  <section className="space-y-4">
                    <SectionHeading
                      title={section.title}
                      utilityHint={section.utilityHint}
                      description={SECTION_DESCRIPTIONS_BY_KIND[section.primaryKind]}
                      count={section.tokens.length}
                    />
                    <ThemeSectionBody section={section} />
                  </section>
                  {(section.primaryKind === ThemeTokenKind.FONT || section.primaryKind === ThemeTokenKind.TEXT) &&
                  themeData.typographyPresets.length > 0 ? (
                    <section className="space-y-4">
                      <SectionHeading
                        title="Typography Presets"
                        description="Semantic size, weight, and ink bundles composed from the scale above."
                        count={themeData.typographyPresets.length}
                      />
                      <TypographyPresetList presets={themeData.typographyPresets} />
                    </section>
                  ) : undefined}
                </React.Fragment>
              ))}

              {themeData.focusUtilities.length > 0 ? (
                <section className="space-y-4">
                  <SectionHeading
                    title="Focus Rings"
                    description="Shared pink focus-ring utilities for keyboard navigation and active form controls."
                    count={themeData.focusUtilities.length}
                  />
                  <FocusRingShowcaseGrid utilities={themeData.focusUtilities} />
                </section>
              ) : undefined}

              {themeData.otherUtilities.length > 0 ? (
                <section className="space-y-4">
                  <SectionHeading
                    title="Additional Theme Utilities"
                    description="Custom @utility classes defined in src/styles/theme.css."
                    count={themeData.otherUtilities.length}
                  />
                  <OtherUtilitiesTable utilities={themeData.otherUtilities} />
                </section>
              ) : undefined}

              {themeData.neonUtilities.length > 0 ? (
                <section className="space-y-4">
                  <SectionHeading
                    title="Neon Light Emission & Atmosphere Utilities"
                    utilityHint="src/styles/neon.css"
                    description="Hot-core tube glows, specular card sheen, fading dual-tone hairlines, and wet-asphalt textures previewed on pure black."
                    count={themeData.neonUtilities.length}
                  />
                  <NeonUtilityGrid utilities={themeData.neonUtilities} />
                </section>
              ) : undefined}
            </div>
          ) : undefined}

          {/* 4. Z-INDEX LADDER & RUNTIME VARIABLES */}
          {themeData.zIndexTokens.length > 0 || themeData.runtimeOffsetTokens.length > 0 ? (
            <div className="space-y-14">
              <CategoryDivider
                label="04 · Layering & Runtime Variables"
                subtitle="Global z-index stacking ladder and dynamic :root layout offsets"
              />

              {themeData.zIndexTokens.length > 0 ? (
                <section className="space-y-4">
                  <SectionHeading
                    title="Z-Index Ladder"
                    description="Ordered stacking layers from sticky header up to portaled tooltips."
                    count={themeData.zIndexTokens.length}
                  />
                  <ZIndexTable tokens={themeData.zIndexTokens} />
                </section>
              ) : undefined}

              {themeData.runtimeOffsetTokens.length > 0 ? (
                <section className="space-y-4">
                  <SectionHeading
                    title="Runtime Layout Offsets"
                    utilityHint=":root in src/styles/theme.css"
                    description="Dynamic CSS variables computed at runtime or adjusted across breakpoints."
                    count={themeData.runtimeOffsetTokens.length}
                  />
                  <RuntimeOffsetsTable tokens={themeData.runtimeOffsetTokens} />
                </section>
              ) : undefined}
            </div>
          ) : undefined}
        </div>
      </div>
    </div>
  );
}

const meta: Meta<typeof ThemeOverviewDashboard> = {
  title: 'Overview/Theme & Tokens',
  component: ThemeOverviewDashboard,
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    a11y: { disable: true },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof ThemeOverviewDashboard>;

export const ThemeTokens: Story = {
  name: 'Theme & Tokens',
};
