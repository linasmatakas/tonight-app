import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Skeleton, type SkeletonProps } from '#shared/ui';
import { SkeletonVariant } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playSkeleton } from './Skeleton.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const skeletonVariants: DocVariantItem[] = [
  {
    title: 'Composed Card Loading Placeholder',
    description:
      'Combine `CIRCULAR`, `TEXT`, and `ROUNDED` shimmers to mirror the exact layout of an incoming activity card.',
    render: () => (
      <SnippetBox>
        <div className="max-w-md rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton variant={SkeletonVariant.CIRCULAR} width={40} height={40} />
            <div className="space-y-2 flex-1">
              <Skeleton variant={SkeletonVariant.TEXT} width="60%" />
              <Skeleton variant={SkeletonVariant.TEXT} width="40%" />
            </div>
          </div>
          <Skeleton variant={SkeletonVariant.ROUNDED} width="100%" height={64} />
        </div>
      </SnippetBox>
    ),
  },
  {
    title: 'Shape Geometries (ROUNDED, CIRCULAR, TEXT, RECTANGULAR)',
    description:
      'Four geometric primitives for matching avatars, typography lines, and media containers.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-6">
        <Skeleton variant={SkeletonVariant.ROUNDED} width={140} height={64} />
        <Skeleton variant={SkeletonVariant.CIRCULAR} width={48} height={48} />
        <Skeleton variant={SkeletonVariant.TEXT} width={160} />
        <Skeleton variant={SkeletonVariant.RECTANGULAR} width={140} height={64} />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: SkeletonProps = {
  width: 280,
  height: 88,
};

const meta: Meta<typeof Skeleton> = {
  title: 'Presentation/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: skeletonVariants,
    },
  },
  argTypes: {
    style: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Skeleton>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playSkeleton,
};
