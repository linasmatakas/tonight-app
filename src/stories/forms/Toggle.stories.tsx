import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Toggle, type ToggleProps } from '#shared/ui';
import {
  SnippetBox,
  useStorybookForm,
  type DocVariantItem,
} from '../storybookDocs';
import { playToggle } from './Toggle.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const InteractiveTogglePreview: React.FC<Partial<ToggleProps>> = (args) => {
  const { form, controlProps } = useStorybookForm(args, {
    isBoolean: true,
    defaultValue: false,
  });

  return <Toggle {...form.getField('field')} {...controlProps} />;
};
InteractiveTogglePreview.displayName = 'Toggle';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const toggleVariants: DocVariantItem[] = [
  {
    title: 'Form Boolean Switch',
    description:
      'Card-wrapped boolean switch (`role="switch"`, `aria-checked`) bound via `{...form.getField(\'field\')}`.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveTogglePreview
          label="Host Anonymously"
          hint="Hide your profile name until guests are approved."
          value={true}
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Custom Track Badges (activeText / inactiveText)',
    description:
      'Replaces default ON/OFF indicator pills with custom domain labels such as `AUTO` / `MANUAL`.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveTogglePreview
          label="Instant RSVP Approval"
          hint="Custom activeText and inactiveText track indicators."
          value={false}
          activeText="AUTO"
          inactiveText="MANUAL"
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Accessible Switch Without Visible Header (aria-label)',
    description:
      'Compact toggle using `aria-label` when a visible header label is omitted.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveTogglePreview
          aria-label="Toggle anonymous host mode"
          value={true}
          hint="Switch with aria-label and no visible header label."
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Disabled State',
    description:
      'Locked non-interactive toggle preventing state changes across form submissions.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveTogglePreview
          label="Locked Host Setting"
          value={true}
          disabled
          hint="Host privileges are locked after verification."
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: Partial<ToggleProps> = {
  label: 'Host Anonymously',
  hint: 'Hide your profile name until guests are approved.',
  value: true,
};

const meta: Meta<typeof Toggle> = {
  title: 'Forms/Toggle',
  component: Toggle,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: toggleVariants,
    },
  },
};

export default meta;
type Story = StoryObj<typeof Toggle>;

export const Playground: Story = {
  render: (args) => <InteractiveTogglePreview {...args} />,
  args: playgroundArgs,
  play: playToggle,
};

