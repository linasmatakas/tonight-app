import React, { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Music, Sparkles, Compass } from 'lucide-react';
import { SelectableItem, Badge, type SelectableItemProps } from '#shared/ui';
import { SelectableItemVariant, SelectableItemRole, BadgeVariant, BadgeSize } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playSelectableItem } from './SelectableItem.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const InteractiveSelectableItemPreview: React.FC<Partial<SelectableItemProps>> = (args) => {
  const [selected, setSelected] = useState<boolean>(Boolean(args.isSelected));

  useEffect(() => {
    setSelected(Boolean(args.isSelected));
  }, [args.isSelected]);

  const actionToggleSelection = () => {
    setSelected((prev) => !prev);
  };

  return (
    <SelectableItem
      {...args}
      label={args.label ?? 'Rooftop Lounge'}
      isSelected={selected}
      onClick={actionToggleSelection}
    />
  );
};
InteractiveSelectableItemPreview.displayName = 'SelectableItem';

const actionNoopClick = () => undefined;

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const selectableItemVariants: DocVariantItem[] = [
  {
    title: 'Card & Tile Geometries (TILE, CARD)',
    description:
      'Compare full-width horizontal `TILE` with metadata badge and vertical multi-column `CARD` layout.',
    render: () => (
      <SnippetBox className="space-y-4 max-w-lg">
        <SelectableItem
          variant={SelectableItemVariant.TILE}
          isSelected
          onClick={actionNoopClick}
          icon={<Compass className="h-4 w-4 text-violet-400" />}
          label="Spontaneous Walk (TILE)"
          sublabel="Open to neighborhood detours"
          badge={
            <Badge variant={BadgeVariant.ACCENT} size={BadgeSize.XS}>
              Popular
            </Badge>
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <SelectableItem
            variant={SelectableItemVariant.CARD}
            isSelected
            onClick={actionNoopClick}
            icon={<Music className="h-4 w-4" />}
            label="Live Music (CARD)"
            sublabel="Concerts & DJs"
          />
          <SelectableItem
            variant={SelectableItemVariant.CARD}
            isSelected={false}
            onClick={actionNoopClick}
            icon={<Compass className="h-4 w-4" />}
            label="Gallery Crawl"
            sublabel="Exhibitions & Open Studios"
          />
        </div>
      </SnippetBox>
    ),
  },
  {
    title: 'Standalone Multi-Select Filter Chip (CHIP)',
    description:
      '`SelectableItemVariant.CHIP` defaults to `role="checkbox"` (`aria-checked`) for standalone filter bars.',
    render: () => (
      <SnippetBox>
        <InteractiveSelectableItemPreview
          variant={SelectableItemVariant.CHIP}
          role={SelectableItemRole.CHECKBOX}
          isSelected
          icon={<Sparkles className="h-3 w-3" />}
          label="Low-Key Vibe"
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Disabled State',
    description:
      'Locked non-interactive state with muted opacity preventing click selection and key focus.',
    render: () => (
      <SnippetBox className="max-w-xs">
        <SelectableItem
          variant={SelectableItemVariant.CARD}
          isSelected={false}
          disabled
          onClick={actionNoopClick}
          label="Private Speakeasy"
          sublabel="Invite-only lock"
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const actionToggleSelection = () => undefined;

const playgroundArgs: Partial<SelectableItemProps> = {
  label: 'Rooftop Lounge',
  sublabel: 'Panoramic skyline views',
  variant: SelectableItemVariant.TILE,
  role: SelectableItemRole.RADIO,
  isSelected: true,
  icon: <Sparkles className="h-4 w-4 text-violet-400" />,
  onClick: actionToggleSelection,
};

const meta: Meta<typeof SelectableItem> = {
  title: 'Forms/SelectableItem',
  component: SelectableItem,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: selectableItemVariants,
    },
  },
  argTypes: {
    icon: { control: false },
    badge: { control: false },
    children: { control: false },
    onClick: { control: false },
    onKeyDown: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof SelectableItem>;

export const Playground: Story = {
  render: (args) => <InteractiveSelectableItemPreview {...args} />,
  args: playgroundArgs,
  play: playSelectableItem,
};
