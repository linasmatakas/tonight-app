import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Bell, Settings, Trash2, Share2 } from 'lucide-react';
import { IconButton, type IconButtonProps } from '#shared/ui';
import { ButtonVariant, ButtonSize } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playIconButton } from './IconButton.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const iconButtonVariants: DocVariantItem[] = [
  {
    title: 'Visual Variants',
    description:
      'Semantic color treatments (`SECONDARY`, `GHOST`, `OUTLINE`, `PRIMARY`, `DANGER`) with standardized touch target hitboxes.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-3">
        <IconButton
          icon={<Bell className="h-4 w-4" />}
          aria-label="Notifications"
          variant={ButtonVariant.SECONDARY}
        />
        <IconButton
          icon={<Settings className="h-4 w-4" />}
          aria-label="Preferences"
          variant={ButtonVariant.GHOST}
        />
        <IconButton
          icon={<Share2 className="h-4 w-4" />}
          aria-label="Share activity"
          variant={ButtonVariant.OUTLINE}
        />
        <IconButton
          icon={<Bell className="h-4 w-4" />}
          aria-label="Enable alerts"
          variant={ButtonVariant.PRIMARY}
        />
        <IconButton
          icon={<Trash2 className="h-4 w-4" />}
          aria-label="Delete activity"
          variant={ButtonVariant.DANGER}
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Interactive & Pseudo States',
    description:
      'Clear accessibility affordances for active buttons, loading spinners (`aria-busy="true"`), and disabled controls.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-3">
        <IconButton
          icon={<Bell className="h-4 w-4" />}
          aria-label="Active notifications"
          variant={ButtonVariant.SECONDARY}
        />
        <IconButton
          icon={<Bell className="h-4 w-4" />}
          aria-label="Syncing notifications"
          variant={ButtonVariant.SECONDARY}
          isLoading
        />
        <IconButton
          icon={<Settings className="h-4 w-4" />}
          aria-label="Disabled settings"
          variant={ButtonVariant.SECONDARY}
          disabled
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Size Scale (XS – LG)',
    description:
      'Square aspect-ratio dimensions from compact 28px (`XS`) to 48px (`LG`) touch targets.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-3">
        <IconButton
          icon={<Bell className="h-3 w-3" />}
          aria-label="Extra small alerts"
          size={ButtonSize.XS}
          variant={ButtonVariant.SECONDARY}
        />
        <IconButton
          icon={<Bell className="h-4 w-4" />}
          aria-label="Small alerts"
          size={ButtonSize.SM}
          variant={ButtonVariant.SECONDARY}
        />
        <IconButton
          icon={<Bell className="h-4 w-4" />}
          aria-label="Medium alerts"
          size={ButtonSize.MD}
          variant={ButtonVariant.SECONDARY}
        />
        <IconButton
          icon={<Bell className="h-5 w-5" />}
          aria-label="Large alerts"
          size={ButtonSize.LG}
          variant={ButtonVariant.SECONDARY}
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: IconButtonProps = {
  icon: <Bell className="h-4 w-4" />,
  'aria-label': 'Notifications',
  title: 'View notifications',
};

const meta: Meta<typeof IconButton> = {
  title: 'Presentation/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: iconButtonVariants,
    },
  },
  argTypes: {
    icon: { control: false },
    onClick: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof IconButton>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playIconButton,
};
