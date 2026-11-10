import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Avatar, type AvatarProps } from '#shared/ui';
import { AvatarSize, AvatarColor } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playAvatar } from './Avatar.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const avatarVariants: DocVariantItem[] = [
  {
    title: 'Identity, Presence & Privacy Modes',
    description: (
      <ul className="list-disc pl-4 mt-1 space-y-1">
        <li>
          <strong>Online Presence</strong> (<code>isOnline={'{true}'}</code>): Renders an emerald active indicator dot on the lower-right border.
        </li>
        <li>
          <strong>Offline Presence</strong> (<code>isOnline={'{false}'}</code>): Renders a muted neutral indicator dot.
        </li>
        <li>
          <strong>Anonymous Privacy</strong> (<code>isAnonymous</code>): Replaces initials with the privacy shield emblem for masked hosts.
        </li>
      </ul>
    ),
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-4">
        <Avatar name="Elena Rostova" size={AvatarSize.LG} color={AvatarColor.VIOLET} isOnline />
        <Avatar
          name="Julian Vance"
          size={AvatarSize.LG}
          color={AvatarColor.AMBER}
          isOnline={false}
        />
        <Avatar isAnonymous size={AvatarSize.LG} color={AvatarColor.INDIGO} isOnline />
      </SnippetBox>
    ),
  },
  {
    title: 'Size Scale (XS – XL)',
    description: 'Five circular scales from 24px inline badges (`XS`) to 56px profile headers (`XL`).',
    render: () => (
      <SnippetBox className="flex flex-wrap items-end gap-4">
        <Avatar name="Maya Lin" size={AvatarSize.XS} color={AvatarColor.VIOLET} />
        <Avatar name="Julian Vance" size={AvatarSize.SM} color={AvatarColor.EMERALD} />
        <Avatar name="Elena Rostova" size={AvatarSize.MD} color={AvatarColor.AMBER} />
        <Avatar name="Marcus Chen" size={AvatarSize.LG} color={AvatarColor.INDIGO} />
        <Avatar name="Aria Stark" size={AvatarSize.XL} color={AvatarColor.ROSE} />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: AvatarProps = {
  name: 'Elena Rostova',
  color: AvatarColor.VIOLET,
  isOnline: true,
};

const meta: Meta<typeof Avatar> = {
  title: 'Presentation/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: avatarVariants,
    },
  },
};

export default meta;
type Story = StoryObj<typeof Avatar>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playAvatar,
};
