import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { MapPin, Sparkles } from 'lucide-react';
import { InputField, type InputFieldProps } from '#shared/ui';
import {
  SnippetBox,
  useStorybookForm,
  type DocVariantItem,
} from '../storybookDocs';
import { playInputField } from './InputField.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const InteractiveInputFieldPreview: React.FC<InputFieldProps> = (args) => {
  const { form, controlProps } = useStorybookForm(args, {
    defaultValue: '',
    requiredMessage: 'Plan title is required.',
    maxLengthMessage: (max) => `Plan title cannot exceed ${max} characters.`,
  });

  return <InputField {...form.getField('field')} {...controlProps} />;
};
InteractiveInputFieldPreview.displayName = 'InputField';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const inputFieldVariants: DocVariantItem[] = [
  {
    title: 'Standard Input with Helper Text',
    description: 'Text field paired with header label, placeholder prompt, and contextual hint.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveInputFieldPreview
          label="Meeting Spot"
          placeholder="e.g. Blue Note Jazz Club"
          hint="Include neighborhood or cross-street for easier meetup."
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Icon Accessories (Leading & Trailing Elements)',
    description:
      'Prefix (`leftElement`) and suffix (`rightElement`) accessories for search icons, actions, or status indicators.',
    render: () => (
      <SnippetBox className="max-w-md space-y-4">
        <InteractiveInputFieldPreview
          label="Location Search"
          placeholder="Search by neighborhood..."
          value="Shibuya, Tokyo"
          leftElement={<MapPin className="h-3.5 w-3.5 text-zinc-400" />}
        />
        <InteractiveInputFieldPreview
          label="Special Access Code"
          placeholder="Enter VIP pass code..."
          rightElement={<Sparkles className="h-3.5 w-3.5 text-zinc-400" />}
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Character Limit & Live Counter (maxLength)',
    description:
      'Derived from the Zod schema (`z.string().max(35)`) via `form.getField(\'field\')`. The live countdown appears automatically once input reaches ≥80% of `maxLength`.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveInputFieldPreview
          label="Evening Plan Title"
          value="Midnight Vinyl Listening Session"
          maxLength={35}
          hint="Approaching limit: character counter appears automatically."
          required
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Validation Error State',
    description:
      'Validation failures apply crimson border accents, set `aria-invalid="true"`, and announce message via `role="alert"`.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveInputFieldPreview
          label="Host Contact"
          value="not-an-email"
          error="Please enter a valid contact email or handle."
          required
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Disabled State',
    description:
      'Non-interactive locked presentation preventing user focus and input editing.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveInputFieldPreview
          label="Landmark Note"
          labelOptional
          value="Second floor above the record shop"
          disabled
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: InputFieldProps = {
  label: 'Plan Title',
  value: 'Midnight Vinyl Session',
  placeholder: 'e.g. Late-night ramen run',
  hint: 'Type at least 32 characters (80% of 40) to preview the live counter.',
  maxLength: 40,
  required: true,
  leftElement: <MapPin className="h-3.5 w-3.5" />,
};

const meta: Meta<typeof InputField> = {
  title: 'Forms/InputField',
  component: InputField,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: inputFieldVariants,
    },
  },
  argTypes: {
    leftElement: { control: false },
    rightElement: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof InputField>;

export const Playground: Story = {
  render: (args) => <InteractiveInputFieldPreview {...args} />,
  args: playgroundArgs,
  play: playInputField,
};

