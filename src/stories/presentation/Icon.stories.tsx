import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Clock, Sparkles, Check, AlertTriangle, Loader2, MapPin } from 'lucide-react';
import { Icon, Row, type IconProps } from '#shared/ui';
import { IconSize, IconTone } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playIcon } from './Icon.play';

const iconVariants: DocVariantItem[] = [
  {
    title: 'Size Scale (2XS to XL)',
    description:
      'Consistent square vector scales (`2xs` 10px, `xs` 12px, `sm` 14px, `md` 16px, `lg` 20px, `xl` 24px) with `shrink-0` enabled by default.',
    render: () => (
      <SnippetBox>
        <Row lg wrap>
          <Icon icon={Clock} size={IconSize.TWO_XS} tone={IconTone.MUTED} />
          <Icon icon={Clock} size={IconSize.XS} tone={IconTone.MUTED} />
          <Icon icon={Clock} size={IconSize.SM} tone={IconTone.MUTED} />
          <Icon icon={Clock} size={IconSize.MD} tone={IconTone.MUTED} />
          <Icon icon={Clock} size={IconSize.LG} tone={IconTone.MUTED} />
          <Icon icon={Clock} size={IconSize.XL} tone={IconTone.MUTED} />
        </Row>
      </SnippetBox>
    ),
  },
  {
    title: 'Semantic Color Tones & Motion',
    description:
      'Pre-wired `@theme` content tones (`muted`, `accent`, `success`, `warning`, `danger`) plus `spin` for active loaders.',
    render: () => (
      <SnippetBox>
        <Row lg wrap>
          <Icon icon={MapPin} tone={IconTone.DANGER} />
          <Icon icon={AlertTriangle} tone={IconTone.WARNING} />
          <Icon icon={Check} tone={IconTone.SUCCESS} />
          <Icon icon={Sparkles} tone={IconTone.ACCENT} />
          <Icon icon={Loader2} tone={IconTone.ACCENT} spin />
        </Row>
      </SnippetBox>
    ),
  },
];

const playgroundArgs: IconProps & { 'data-testid'?: string } = {
  'data-testid': 'icon-playground',
  icon: Sparkles,
  size: IconSize.MD,
  tone: IconTone.ACCENT,
  label: 'Featured plan',
};

const meta: Meta<typeof Icon> = {
  title: 'Presentation/Icon',
  component: Icon,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: iconVariants,
    },
  },
  argTypes: {
    icon: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Icon>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playIcon,
};
