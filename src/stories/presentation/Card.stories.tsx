import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Card, Badge, type CardProps } from '#shared/ui';
import { CardVariant, BadgeVariant } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playCard } from './Card.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const InteractiveClickableCardDemo: React.FC = () => {
  const [clickCount, setClickCount] = React.useState(0);
  const actionCardClick = () => {
    setClickCount((c) => c + 1);
  };

  return (
    <SnippetBox>
      <Card
        variant={CardVariant.INTERACTIVE}
        onClick={actionCardClick}
        className="p-4 max-w-md space-y-2 select-none"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-zinc-100">Clickable Interactive Surface</p>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-violet-500/20 text-violet-300">
            Clicks: {clickCount}
          </span>
        </div>
        <p className="text-xs text-zinc-400">
          Click or press <kbd className="px-1 py-0.5 rounded bg-zinc-800 text-zinc-300">Enter</kbd>{' '}
          / <kbd className="px-1 py-0.5 rounded bg-zinc-800 text-zinc-300">Space</kbd> to trigger.
          Automatically equips WAI-ARIA <code>role="button"</code> and <code>tabIndex={0}</code>.
        </p>
      </Card>
    </SnippetBox>
  );
};

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const cardVariants: DocVariantItem[] = [
  {
    title: 'Surface Variants (DEFAULT, SUBTLE, ELEVATED, ACCENT, HIGHLIGHT, GLASS, DASHED)',
    description:
      'Semantic surface presets for standard cards, subtle base containers, accent/highlight states, glass surfaces, and dashed empty-slot triggers.',
    render: () => (
      <SnippetBox className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant={CardVariant.DEFAULT} className="p-4 space-y-1.5">
          <p className="text-xs font-bold text-zinc-100">Default Surface</p>
          <p className="text-xs text-zinc-400">Standard container for lists and metric tiles.</p>
        </Card>
        <Card variant={CardVariant.SUBTLE} className="p-4 space-y-1.5">
          <p className="text-xs font-bold text-zinc-100">Subtle Surface</p>
          <p className="text-xs text-zinc-400">Primary low-contrast card container.</p>
        </Card>
        <Card variant={CardVariant.ELEVATED} className="p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-white">Elevated Surface</p>
            <Badge variant={BadgeVariant.VIOLET} dot>
              Live
            </Badge>
          </div>
          <p className="text-xs text-zinc-300">Violet-tinted border and deep ambient shadow.</p>
        </Card>
        <Card variant={CardVariant.ACCENT} className="p-4 space-y-1.5">
          <p className="text-xs font-bold text-zinc-100">Accent Surface</p>
          <p className="text-xs text-zinc-300">Selected or active violet-tinted card.</p>
        </Card>
        <Card variant={CardVariant.HIGHLIGHT} className="p-4 space-y-1.5">
          <p className="text-xs font-bold text-zinc-100">Highlight Surface</p>
          <p className="text-xs text-zinc-300">Warning-bordered picked or featured card.</p>
        </Card>
        <Card variant={CardVariant.DASHED} className="p-4 space-y-1.5">
          <p className="text-xs font-bold text-zinc-100">Dashed Trigger</p>
          <p className="text-xs text-zinc-400">Interactive dashed empty-slot surface.</p>
        </Card>
      </SnippetBox>
    ),
  },
  {
    title: 'Interactive Clickable Card (with onClick)',
    description:
      'When `onClick` is supplied, Card automatically assigns `role="button"`, `tabIndex={0}`, and `Enter`/`Space` keyboard activation.',
    render: () => <InteractiveClickableCardDemo />,
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: CardProps = {
  variant: CardVariant.ELEVATED,
  className: 'p-5 max-w-md space-y-2',
  children: (
    <>
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-white">Midnight Vinyl Listening</h4>
        <Badge variant={BadgeVariant.VIOLET} dot>
          Tonight
        </Badge>
      </div>
      <p className="text-xs text-zinc-400 leading-relaxed">
        Hi-fi analog lounge session in Shibuya with craft espresso tonics and rare city-pop pressings.
      </p>
    </>
  ),
};

const meta: Meta<typeof Card> = {
  title: 'Presentation/Card',
  component: Card,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: cardVariants,
    },
  },
  argTypes: {
    children: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playCard,
};
