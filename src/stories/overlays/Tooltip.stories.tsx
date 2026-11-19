import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { HelpCircle } from 'lucide-react';
import { Tooltip, Button } from '#shared/ui';
import { TooltipPlacement, ButtonVariant, ButtonSize } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playTooltip } from './Tooltip.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const tooltipVariants: DocVariantItem[] = [
  {
    title: 'Directional Placements (TOP, BOTTOM, LEFT, RIGHT)',
    description:
      'Hover or focus any trigger to preview all four anchor directions with automatic viewport collision flipping.',
    render: () => (
      <SnippetBox className="py-4 flex flex-wrap items-center justify-center gap-4">
        <Tooltip
          content="Anchored above trigger (TOP)"
          placement={TooltipPlacement.TOP}
          delayMs={0}
        >
          <Button
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.SM}
            leftIcon={<HelpCircle className="h-3.5 w-3.5" />}
          >
            Top
          </Button>
        </Tooltip>
        <Tooltip
          content="Anchored below trigger (BOTTOM)"
          placement={TooltipPlacement.BOTTOM}
          delayMs={0}
        >
          <Button variant={ButtonVariant.SECONDARY} size={ButtonSize.SM}>
            Bottom
          </Button>
        </Tooltip>
        <Tooltip
          content="Anchored left of trigger (LEFT)"
          placement={TooltipPlacement.LEFT}
          delayMs={0}
        >
          <Button variant={ButtonVariant.SECONDARY} size={ButtonSize.SM}>
            Left
          </Button>
        </Tooltip>
        <Tooltip
          content="Anchored right of trigger (RIGHT)"
          placement={TooltipPlacement.RIGHT}
          delayMs={0}
        >
          <Button variant={ButtonVariant.SECONDARY} size={ButtonSize.SM}>
            Right
          </Button>
        </Tooltip>
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const meta: Meta<typeof Tooltip> = {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: tooltipVariants,
    },
  },
  argTypes: {
    content: { control: 'text' },
    children: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Tooltip>;

export const Playground: Story = {
  decorators: [
    (Story) => (
      <div className="py-10 flex justify-center">
        <Story />
      </div>
    ),
  ],
  args: {
    content: 'Verified neighborhood hosts can pin up to 3 nooks.',
    placement: TooltipPlacement.TOP,
    delayMs: 100,
    children: (
      <Button
        variant={ButtonVariant.SECONDARY}
        size={ButtonSize.SM}
        leftIcon={<HelpCircle className="h-3.5 w-3.5" />}
      >
        Hover or Focus Trigger
      </Button>
    ),
  },
  play: playTooltip,
};
