import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Globe } from 'lucide-react';
import { Select, type SelectOption, type SelectProps } from '#shared/ui';
import {
  SnippetBox,
  useStorybookForm,
  type DocVariantItem,
} from '../storybookDocs';
import { playSelect } from './Select.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const cityOptions: SelectOption<string>[] = [
  { value: 'nyc', label: 'New York City', sublabel: 'EST · 42 active plans' },
  { value: 'tokyo', label: 'Tokyo', sublabel: 'JST · 38 active plans' },
  { value: 'london', label: 'London', sublabel: 'GMT · 29 active plans' },
  { value: 'berlin', label: 'Berlin', sublabel: 'CET · Coming soon', disabled: true },
];

const InteractiveSelectPreview: React.FC<Partial<SelectProps<string>>> = (args) => {
  const { form, controlProps } = useStorybookForm(args, {
    requiredMessage: 'Please choose a city for your plan.',
  });

  return (
    <Select
      {...form.getField('field')}
      {...controlProps}
      options={controlProps.options ?? cityOptions}
    />
  );
};
InteractiveSelectPreview.displayName = 'Select';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const selectVariants: DocVariantItem[] = [
  {
    title: 'Clearable Select with Option Sublabels',
    description:
      'Supports option `sublabel` metadata, `headerLabel` inside the portaled listbox, and `allowClear` reset button.',
    render: () => (
      <SnippetBox className="max-w-sm">
        <InteractiveSelectPreview
          label="Active City"
          options={cityOptions}
          value="tokyo"
          placeholder="Select a city..."
          headerLabel="Metropolitan Hubs"
          hint="Determines local tonight feed and venue coordinates."
          allowClear
          required
          leftIcon={<Globe className="h-3.5 w-3.5" />}
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Validation Error State',
    description:
      'Unselected required state showing validation error message announced via `role="alert"`.',
    render: () => (
      <SnippetBox className="max-w-sm">
        <InteractiveSelectPreview
          label="Target City"
          options={cityOptions}
          value={undefined}
          placeholder="Select a city..."
          error="Please choose a city for your plan."
          required
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Disabled State',
    description:
      'Locked non-interactive dropdown preventing user selection and menu expansion.',
    render: () => (
      <SnippetBox className="max-w-sm">
        <InteractiveSelectPreview
          label="Locked Region"
          options={cityOptions}
          value="nyc"
          disabled
          hint="Region cannot be changed after publishing."
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: Partial<SelectProps<string>> = {
  label: 'Active City',
  options: cityOptions,
  value: 'tokyo',
  placeholder: 'Select a city...',
  headerLabel: 'Metropolitan Hubs',
  hint: 'Determines local tonight feed and venue coordinates.',
  allowClear: true,
  required: true,
  leftIcon: <Globe className="h-3.5 w-3.5" />,
};

const meta: Meta<typeof Select<string>> = {
  title: 'Forms/Select',
  component: Select,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: selectVariants,
    },
  },
  argTypes: {
    options: { control: false },
    leftIcon: { control: false },
    emptyStateMessage: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof Select<string>>;

export const Playground: Story = {
  render: (args) => <InteractiveSelectPreview {...args} />,
  args: playgroundArgs,
  play: playSelect,
};

