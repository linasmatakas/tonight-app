import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stack, Card, type StackProps } from '#shared/ui';
import { LayoutGap, LayoutAlign, LayoutJustify, CardVariant } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playStack } from './Stack.play';

const stackVariants: DocVariantItem[] = [
  {
    title: 'Layout Gap Scale (XS to XL)',
    description:
      'Vertical rhythm driven by typed spacing shorthands (`xs` 4px, `sm` 8px, `md` 12px, `lg` 16px, `xl` 24px).',
    render: () => (
      <SnippetBox className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant={CardVariant.DEFAULT} className="p-card">
          <Stack xs>
            <span className="text-body-small font-semibold text-content-muted">XS (4px)</span>
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
          </Stack>
        </Card>
        <Card variant={CardVariant.DEFAULT} className="p-card">
          <Stack md>
            <span className="text-body-small font-semibold text-content-muted">MD (12px)</span>
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
          </Stack>
        </Card>
        <Card variant={CardVariant.DEFAULT} className="p-card">
          <Stack xl>
            <span className="text-body-small font-semibold text-content-muted">XL (24px)</span>
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
          </Stack>
        </Card>
      </SnippetBox>
    ),
  },
  {
    title: 'Semantic Rhythm Shorthands (form & section)',
    description:
      'Role-scoped spacing shorthands (`form` `--spacing-form`, `section` `--spacing-section`) align Stack rhythm with theme cadence tokens.',
    render: () => (
      <SnippetBox className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card variant={CardVariant.DEFAULT} className="p-card">
          <Stack form>
            <span className="text-body-small font-semibold text-content-muted">Form (--spacing-form)</span>
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
          </Stack>
        </Card>
        <Card variant={CardVariant.DEFAULT} className="p-card">
          <Stack section>
            <span className="text-body-small font-semibold text-content-muted">Section (--spacing-section)</span>
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
            <div className="h-6 rounded-control bg-surface-secondary border border-line-default" />
          </Stack>
        </Card>
      </SnippetBox>
    ),
  },
];

const playgroundArgs: StackProps & { 'data-testid'?: string } = {
  'data-testid': 'stack-playground',
  gap: LayoutGap.MD,
  align: LayoutAlign.STRETCH,
  justify: LayoutJustify.START,
  children: (
    <>
      <Card variant={CardVariant.DEFAULT} className="px-3 py-2 text-body-small text-content-primary">
        Primary Field
      </Card>
      <Card variant={CardVariant.DEFAULT} className="px-3 py-2 text-body-muted">
        Secondary Field
      </Card>
    </>
  ),
};

const meta: Meta<typeof Stack> = {
  title: 'Presentation/Stack',
  component: Stack,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: stackVariants,
    },
  },
  argTypes: {
    children: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Stack>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playStack,
};
