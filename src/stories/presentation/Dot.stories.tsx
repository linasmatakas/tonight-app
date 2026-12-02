import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Dot, Card, Row, Stack, type DotProps } from '#shared/ui';
import { DotSize, DotTone, CardVariant } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playDot } from './Dot.play';

const dotVariants: DocVariantItem[] = [
  {
    title: 'Semantic Tones & Size Scale (MICRO to MD)',
    description:
      'Circular dots scaled from 4px (`MICRO`) inline separators up to 10px (`MD`) status indicators across theme line, muted, accent, and status fill tokens.',
    render: () => (
      <SnippetBox>
        <Card variant={CardVariant.DEFAULT} padded className="max-w-md">
          <Stack md>
            <Row md>
              <Dot size={DotSize.MICRO} tone={DotTone.LINE} />
              <Dot size={DotSize.XS} tone={DotTone.MUTED} />
              <Dot size={DotSize.SM} tone={DotTone.ACCENT} />
              <Dot size={DotSize.MD} tone={DotTone.SUCCESS} />
              <Dot size={DotSize.MD} tone={DotTone.WARNING} />
              <Dot size={DotSize.MD} tone={DotTone.DANGER} />
            </Row>
          </Stack>
        </Card>
      </SnippetBox>
    ),
  },
  {
    title: 'Animated Live Indicators (pulse & ping)',
    description:
      'Optional `pulse` shimmer for passive activity or `ping` halo for active loading/live telemetry badges.',
    render: () => (
      <SnippetBox>
        <Card variant={CardVariant.SUBTLE} compact className="max-w-md">
          <Row lg>
            <Row xs>
              <Dot size={DotSize.SM} tone={DotTone.SUCCESS} pulse />
              <span className="text-body-small text-content-secondary">Pulse live</span>
            </Row>
            <Row xs>
              <Dot size={DotSize.SM} tone={DotTone.ACCENT} ping />
              <span className="text-body-small text-content-secondary">Ping beacon</span>
            </Row>
          </Row>
        </Card>
      </SnippetBox>
    ),
  },
];

const playgroundArgs: DotProps = {
  size: DotSize.SM,
  tone: DotTone.ACCENT,
  pulse: false,
  ping: false,
};

const meta: Meta<typeof Dot> = {
  title: 'Presentation/Dot',
  component: Dot,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: dotVariants,
    },
  },
};

export default meta;
type Story = StoryObj<typeof Dot>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playDot,
};
