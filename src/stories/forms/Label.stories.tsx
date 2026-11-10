import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Sparkles } from 'lucide-react';
import { Label } from '#shared/ui';
import { LabelVariant, LabelSize, LabelAsTag } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playLabel } from './Label.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const labelVariants: DocVariantItem[] = [
  {
    title: 'Typography Variants (DEFAULT, SECONDARY, UPPERCASE)',
    description:
      'Compare high-contrast default labels, muted secondary descriptions, and tracked uppercase headers.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-6">
        <Label variant={LabelVariant.DEFAULT} size={LabelSize.SM}>
          Standard Field Label
        </Label>
        <Label variant={LabelVariant.SECONDARY} size={LabelSize.SM}>
          Muted Secondary Label
        </Label>
        <Label variant={LabelVariant.UPPERCASE} size={LabelSize.XS}>
          Section Tracking Header
        </Label>
      </SnippetBox>
    ),
  },
  {
    title: 'Icon-Accented Label (UPPERCASE_ACCENT)',
    description:
      'Pairs a leading 12px indicator icon with tracked uppercase typography for featured sections.',
    render: () => (
      <SnippetBox>
        <Label
          variant={LabelVariant.UPPERCASE_ACCENT}
          icon={<Sparkles className="h-3 w-3 text-violet-400" />}
        >
          Curated Vibe Filter
        </Label>
      </SnippetBox>
    ),
  },
  {
    title: 'Optional Field Indicator (optional)',
    description:
      'Appends an accessible, muted `(Optional)` annotation suffix without manual string formatting.',
    render: () => (
      <SnippetBox>
        <Label variant={LabelVariant.DEFAULT} size={LabelSize.SM} optional>
          Meeting Notes &amp; Landmark
        </Label>
      </SnippetBox>
    ),
  },
  {
    title: 'Polymorphic Element (as="span")',
    description:
      'Renders a semantic non-label `<span>` element when using Label visuals outside of form control associations.',
    render: () => (
      <SnippetBox>
        <Label variant={LabelVariant.SECONDARY} size={LabelSize.SM} as={LabelAsTag.SPAN}>
          Non-Form Section Header (as=&quot;span&quot;)
        </Label>
      </SnippetBox>
    ),
  },
  {
    title: 'Size Scale (TWO_XS – MD)',
    description: 'Four typographic scales from micro badge annotations (`2XS`) to section headers (`MD`).',
    render: () => (
      <SnippetBox className="flex flex-wrap items-baseline gap-6">
        <Label size={LabelSize.TWO_XS} variant={LabelVariant.DEFAULT}>
          2X Small (2XS)
        </Label>
        <Label size={LabelSize.XS} variant={LabelVariant.DEFAULT}>
          Extra Small (XS)
        </Label>
        <Label size={LabelSize.SM} variant={LabelVariant.DEFAULT}>
          Small (SM)
        </Label>
        <Label size={LabelSize.MD} variant={LabelVariant.DEFAULT}>
          Medium (MD)
        </Label>
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const meta: Meta<typeof Label> = {
  title: 'Forms/Label',
  component: Label,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: labelVariants,
    },
  },
  argTypes: {
    icon: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Label>;

export const Playground: Story = {
  args: {
    children: 'Activity Location',
  },
  play: playLabel,
};
