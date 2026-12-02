import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider, Stack, Row, Card, type DividerProps } from '#shared/ui';
import { DividerTone, CardVariant } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playDivider } from './Divider.play';

const dividerVariants: DocVariantItem[] = [
  {
    title: 'Horizontal Line Tones (SUBTLE, DEFAULT, STRONG)',
    description:
      'Three contrast levels backed by semantic line tokens (`border-line-subtle`, `border-line-default`, `border-line-strong`).',
    render: () => (
      <SnippetBox>
        <Card variant={CardVariant.DEFAULT} padded className="max-w-md">
          <Stack md>
            <span className="text-body-small text-content-secondary">Subtle</span>
            <Divider tone={DividerTone.SUBTLE} />
            <span className="text-body-small text-content-secondary">Default</span>
            <Divider tone={DividerTone.DEFAULT} />
            <span className="text-body-small text-content-secondary">Strong</span>
            <Divider tone={DividerTone.STRONG} />
          </Stack>
        </Card>
      </SnippetBox>
    ),
  },
  {
    title: 'Centered Label, Decorative & Vertical Modes',
    description:
      'Supports centered labels, `decorative` mode (`aria-hidden`) for repeating cards, and `vertical` hairlines inside `Row` toolbars.',
    render: () => (
      <SnippetBox>
        <Stack lg className="max-w-md">
          <Divider tone={DividerTone.DEFAULT} label="or continue with" />
          <Divider decorative />
          <Card variant={CardVariant.SUBTLE} compact>
            <Row sm className="h-5">
              <span className="text-body-small text-content-secondary">Tonight</span>
              <Divider vertical />
              <span className="text-body-small text-content-secondary">Active Feed</span>
              <Divider vertical tone={DividerTone.STRONG} />
              <span className="text-body-small text-content-secondary">Map</span>
            </Row>
          </Card>
        </Stack>
      </SnippetBox>
    ),
  },
];

const playgroundArgs: DividerProps = {
  tone: DividerTone.DEFAULT,
  vertical: false,
};

const meta: Meta<typeof Divider> = {
  title: 'Presentation/Divider',
  component: Divider,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: dividerVariants,
    },
  },
};

export default meta;
type Story = StoryObj<typeof Divider>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playDivider,
};
