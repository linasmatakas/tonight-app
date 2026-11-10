import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Coffee, Music, Utensils, Compass } from 'lucide-react';
import { SelectableGroup, type SelectableOption, type SelectableGroupProps } from '#shared/ui';
import { SelectableItemVariant } from '#shared/types';
import {
  SnippetBox,
  useStorybookForm,
  type DocVariantItem,
} from '../storybookDocs';
import { playSelectableGroup } from './SelectableGroup.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const categoryOptions: SelectableOption<string>[] = [
  {
    value: 'music',
    label: 'Live Music',
    sublabel: 'Jazz & acoustic sets',
    icon: <Music className="h-4 w-4" />,
  },
  {
    value: 'dining',
    label: 'Late Dining',
    sublabel: 'Izakaya & tapas',
    icon: <Utensils className="h-4 w-4" />,
  },
  {
    value: 'cafe',
    label: 'Night Café',
    sublabel: 'Espresso & board games',
    icon: <Coffee className="h-4 w-4" />,
  },
  {
    value: 'walk',
    label: 'City Stroll',
    sublabel: 'Waterfront & parks',
    icon: <Compass className="h-4 w-4" />,
  },
];

const InteractiveSelectableGroupPreview: React.FC<Partial<SelectableGroupProps<string>>> = (
  args
) => {
  const { form, controlProps } = useStorybookForm(args, {
    defaultValue: 'music',
  });

  return (
    <SelectableGroup
      {...form.getField('field')}
      {...controlProps}
      options={controlProps.options ?? categoryOptions}
      allowDeselect={controlProps.allowDeselect as true}
    />
  );
};
InteractiveSelectableGroupPreview.displayName = 'SelectableGroup';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const selectableGroupVariants: DocVariantItem[] = [
  {
    title: '4-Column Card Radiogroup (SelectableItemVariant.CARD)',
    description:
      'Grid of vertical category cards with roving `tabIndex` and `ArrowLeft`/`ArrowRight` navigation.',
    render: () => (
      <SnippetBox className="max-w-xl">
        <InteractiveSelectableGroupPreview
          label="Activity Category"
          options={categoryOptions}
          value="music"
          variant={SelectableItemVariant.CARD}
          columns={4}
          allowDeselect
          hint="Use ArrowLeft / ArrowRight keys to navigate options with roving focus."
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Inline Chip Radiogroup (SelectableItemVariant.CHIP)',
    description:
      'Compact horizontal chip layout (`variant={SelectableItemVariant.CHIP}`) for filter bars and tags.',
    render: () => (
      <SnippetBox className="max-w-xl">
        <InteractiveSelectableGroupPreview
          label="Evening Vibe"
          options={categoryOptions}
          value="cafe"
          variant={SelectableItemVariant.CHIP}
        />
      </SnippetBox>
    ),
  },
  {
    title: '2-Column Horizontal Tile Radiogroup (SelectableItemVariant.TILE)',
    description:
      '`SelectableItemVariant.TILE` arranges icon, label, and sublabel in a 2-column horizontal grid.',
    render: () => (
      <SnippetBox className="max-w-xl">
        <InteractiveSelectableGroupPreview
          label="Preferred Setting"
          options={categoryOptions}
          value="dining"
          variant={SelectableItemVariant.TILE}
          columns={2}
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: Partial<SelectableGroupProps<string>> = {
  label: 'Activity Category',
  options: categoryOptions,
  value: 'music',
  variant: SelectableItemVariant.CARD,
  columns: 4,
  allowDeselect: true,
  hint: 'Use ArrowLeft / ArrowRight keys to navigate options with roving focus.',
};

const meta: Meta<typeof SelectableGroup<string>> = {
  title: 'Forms/SelectableGroup',
  component: SelectableGroup,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: selectableGroupVariants,
    },
  },
  argTypes: {
    options: { control: false },
    columns: {
      options: [2, 3, 4],
      control: { type: 'select' },
      table: {
        type: { summary: 'SelectableGroupColumns (2 | 3 | 4)' },
        defaultValue: { summary: '4' },
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof SelectableGroup<string>>;

export const Playground: Story = {
  render: (args) => <InteractiveSelectableGroupPreview {...args} />,
  args: playgroundArgs,
  play: playSelectableGroup,
};

