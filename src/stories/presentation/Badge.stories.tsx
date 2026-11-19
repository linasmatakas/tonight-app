import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Sparkles, Flame, CheckCircle2 } from 'lucide-react';
import { Badge, type BadgeProps } from '#shared/ui';
import { BadgeVariant, BadgeSize } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playBadge } from './Badge.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const SingleRemovableBadgeDemo: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const actionRemoveTag = () => {
    setVisible(false);
  };
  const actionReset = () => {
    setVisible(true);
  };

  if (!visible) {
    return (
      <button
        type="button"
        onClick={actionReset}
        className="text-xs text-violet-400 hover:underline cursor-pointer"
      >
        Reset Rooftop filter tag
      </button>
    );
  }

  return (
    <SnippetBox>
      <Badge
        variant={BadgeVariant.ACCENT}
        onRemove={actionRemoveTag}
        removeLabel="Remove Rooftop tag"
      >
        Rooftop
      </Badge>
    </SnippetBox>
  );
};

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const badgeVariants: DocVariantItem[] = [
  {
    title: 'Semantic Color Palettes',
    description:
      'Six semantic tint and border treatments across dark neutral backgrounds.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-2.5">
        <Badge variant={BadgeVariant.DEFAULT}>Default</Badge>
        <Badge variant={BadgeVariant.MUTED}>Muted</Badge>
        <Badge variant={BadgeVariant.ACCENT}>Accent</Badge>
        <Badge variant={BadgeVariant.SUCCESS}>Success</Badge>
        <Badge variant={BadgeVariant.WARNING}>Warning</Badge>
        <Badge variant={BadgeVariant.DANGER}>Danger</Badge>
      </SnippetBox>
    ),
  },
  {
    title: 'Status Indicator Dots (dot)',
    description:
      'Pulsing or static circular indicator dot (`dot`) signaling live availability, urgency, or active events.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-2.5">
        <Badge variant={BadgeVariant.ACCENT} dot>
          Happening Now
        </Badge>
        <Badge variant={BadgeVariant.SUCCESS} dot>
          Spots Open
        </Badge>
        <Badge variant={BadgeVariant.DANGER} dot>
          Closing in 30m
        </Badge>
        <Badge variant={BadgeVariant.DEFAULT} dot>
          Archived
        </Badge>
      </SnippetBox>
    ),
  },
  {
    title: 'Icon Badges (Leading Icons)',
    description:
      'Pairs compact 12px leading icons (`leftIcon`) with badge labels for metadata categorization.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-2.5">
        <Badge variant={BadgeVariant.WARNING} leftIcon={<Flame className="h-3 w-3" />}>
          Trending Tonight
        </Badge>
        <Badge variant={BadgeVariant.SUCCESS} leftIcon={<CheckCircle2 className="h-3 w-3" />}>
          Verified Host
        </Badge>
        <Badge variant={BadgeVariant.ACCENT} leftIcon={<Sparkles className="h-3 w-3" />}>
          Curated Vibe
        </Badge>
      </SnippetBox>
    ),
  },
  {
    title: 'Size Scale (XS, SM, MD)',
    description:
      'Three compact typography scales for inline metadata, card headers, and filter bars.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-2.5">
        <Badge size={BadgeSize.XS} variant={BadgeVariant.ACCENT}>
          Extra Small (XS)
        </Badge>
        <Badge size={BadgeSize.SM} variant={BadgeVariant.ACCENT}>
          Small (SM)
        </Badge>
        <Badge size={BadgeSize.MD} variant={BadgeVariant.ACCENT}>
          Medium (MD)
        </Badge>
      </SnippetBox>
    ),
  },
  {
    title: 'Removable Filter Chip (onRemove)',
    description:
      'Supplying `onRemove` appends an accessible dismiss button for active search or category tags.',
    render: () => <SingleRemovableBadgeDemo />,
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: BadgeProps = {
  children: 'Happening Now',
  variant: BadgeVariant.ACCENT,
  dot: true,
};

const meta: Meta<typeof Badge> = {
  title: 'Presentation/Badge',
  component: Badge,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: badgeVariants,
    },
  },
  argTypes: {
    leftIcon: { control: false },
    rightIcon: { control: false },
    onRemove: { control: false },
    onClick: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Badge>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playBadge,
};
