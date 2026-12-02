import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Compass, Plus, RotateCcw } from 'lucide-react';
import { EmptyState, type EmptyStateProps } from '#shared/ui';
import { ButtonVariant } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playEmptyState } from './EmptyState.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const actionNoopClick = () => undefined;

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const emptyStateVariants: DocVariantItem[] = [
  {
    title: 'Full Empty State with Primary & Secondary CTAs',
    description:
      'Standard zero-results view featuring a gradient icon emblem, title, description, primary CTA, and secondary reset action.',
    render: () => (
      <SnippetBox>
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="No evening plans match your filters"
          description="Try broadening your category selection or be the first to host a plan tonight."
          action={{
            label: 'Create Plan',
            onClick: actionNoopClick,
            icon: <Plus className="h-3.5 w-3.5" />,
            variant: ButtonVariant.PRIMARY,
          }}
          secondaryAction={{
            label: 'Reset Filters',
            onClick: actionNoopClick,
            icon: <RotateCcw className="h-3.5 w-3.5" />,
          }}
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Compact Inline Empty State',
    description: 'Enable `compact` to reduce vertical padding inside sidebars, popovers, or cards.',
    render: () => (
      <SnippetBox>
        <EmptyState
          compact
          title="No saved nooks yet"
          description="Bookmark your favorite cozy spots to reuse them in one tap."
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: EmptyStateProps = {
  icon: <Compass className="h-6 w-6" />,
  title: 'No evening plans match your filters',
  description: 'Try broadening your category selection or be the first to host a plan tonight.',
  action: {
    label: 'Create Plan',
    onClick: actionNoopClick,
    icon: <Plus className="h-3.5 w-3.5" />,
    variant: ButtonVariant.PRIMARY,
  },
  secondaryAction: {
    label: 'Reset Filters',
    onClick: actionNoopClick,
    icon: <RotateCcw className="h-3.5 w-3.5" />,
  },
};

const meta: Meta<typeof EmptyState> = {
  title: 'Presentation/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: emptyStateVariants,
    },
  },
  argTypes: {
    icon: { control: false },
    action: { control: false },
    secondaryAction: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof EmptyState>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playEmptyState,
};
