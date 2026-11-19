import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Row, Badge, Button, type RowProps } from '#shared/ui';
import {
  LayoutGap,
  LayoutAlign,
  LayoutJustify,
  BadgeVariant,
  ButtonVariant,
  ButtonSize,
} from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playRow } from './Row.play';

const rowVariants: DocVariantItem[] = [
  {
    title: 'Header Split & Wrapping Tag Groups',
    description:
      'Pairs boolean gap shorthands (`sm`, `md`) with `between` and `wrap` for clean action rows.',
    render: () => (
      <SnippetBox className="space-y-4">
        <Row between md fullWidth>
          <span className="text-body-strong">Section Heading</span>
          <Button size={ButtonSize.XS} variant={ButtonVariant.SECONDARY}>
            Edit
          </Button>
        </Row>
        <Row sm wrap>
          <Badge variant={BadgeVariant.ACCENT}>Live Music</Badge>
          <Badge variant={BadgeVariant.SUCCESS}>Rooftop</Badge>
          <Badge variant={BadgeVariant.WARNING}>Late Night</Badge>
        </Row>
      </SnippetBox>
    ),
  },
];

const playgroundArgs: RowProps & { 'data-testid'?: string } = {
  'data-testid': 'row-playground',
  gap: LayoutGap.SM,
  align: LayoutAlign.CENTER,
  justify: LayoutJustify.BETWEEN,
  fullWidth: true,
  children: (
    <>
      <span className="text-body-strong">Left Title</span>
      <Badge variant={BadgeVariant.DEFAULT}>Right Action</Badge>
    </>
  ),
};

const meta: Meta<typeof Row> = {
  title: 'Presentation/Row',
  component: Row,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: rowVariants,
    },
  },
  argTypes: {
    children: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Row>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playRow,
};
