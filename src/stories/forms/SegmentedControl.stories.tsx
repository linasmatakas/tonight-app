import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Globe, Users, Sparkles } from 'lucide-react';
import {
  SegmentedControl,
  type SegmentedControlOption,
  type SegmentedControlProps,
} from '#shared/ui';
import { SegmentedControlSize, SegmentedControlRole } from '#shared/types';
import {
  SnippetBox,
  useStorybookForm,
  type DocVariantItem,
} from '../storybookDocs';
import { playSegmentedControl } from './SegmentedControl.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const scopeOptions: SegmentedControlOption<string>[] = [
  { value: 'all', label: 'All Plans', icon: <Globe className="h-3.5 w-3.5" /> },
  { value: 'friends', label: 'Friends', icon: <Users className="h-3.5 w-3.5" /> },
  { value: 'curated', label: 'Top Picks', icon: <Sparkles className="h-3.5 w-3.5" /> },
];

const InteractiveSegmentedControlPreview: React.FC<Partial<SegmentedControlProps<string>>> = (
  args
) => {
  const { form, controlProps } = useStorybookForm(args, {
    defaultValue: 'all',
  });

  return (
    <SegmentedControl
      {...form.getField('field')}
      {...controlProps}
      options={controlProps.options ?? scopeOptions}
    />
  );
};
InteractiveSegmentedControlPreview.displayName = 'SegmentedControl';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const segmentedControlVariants: DocVariantItem[] = [
  {
    title: 'Form Radiogroup Switcher (SegmentedControlRole.RADIOGROUP)',
    description:
      'Renders `role="radiogroup"` with `role="radio"` items and `aria-checked`, ready for `{...form.getField(\'field\')}`.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveSegmentedControlPreview
          label="Discovery Scope"
          options={scopeOptions}
          value="all"
          size={SegmentedControlSize.SM}
          role={SegmentedControlRole.RADIOGROUP}
          fullWidth
          hint="Switch between public city plans and friend-only invites."
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Compact Toolbar Tablist (SegmentedControlRole.TABLIST)',
    description:
      'Renders `role="tablist"` with `role="tab"` and `aria-selected` for header view switchers.',
    render: () => (
      <SnippetBox>
        <InteractiveSegmentedControlPreview
          aria-label="Feed view mode"
          options={[
            { value: 'all', label: 'Live Feed' },
            { value: 'friends', label: 'Map View' },
            { value: 'curated', label: 'Saved (3)' },
          ]}
          size={SegmentedControlSize.XS}
          role={SegmentedControlRole.TABLIST}
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: Partial<SegmentedControlProps<string>> = {
  label: 'Discovery Scope',
  options: scopeOptions,
  value: 'all',
  size: SegmentedControlSize.SM,
  role: SegmentedControlRole.RADIOGROUP,
  fullWidth: true,
  hint: 'Switch between public city plans and friend-only invites.',
};

const meta: Meta<typeof SegmentedControl<string>> = {
  title: 'Forms/SegmentedControl',
  component: SegmentedControl,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: segmentedControlVariants,
    },
  },
  argTypes: {
    options: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof SegmentedControl<string>>;

export const Playground: Story = {
  render: (args) => <InteractiveSegmentedControlPreview {...args} />,
  args: playgroundArgs,
  play: playSegmentedControl,
};

