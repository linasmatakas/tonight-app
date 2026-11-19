import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { ShieldAlert } from 'lucide-react';
import { Notice, Stack, Icon, type NoticeProps } from '#shared/ui';
import { NoticeVariant, IconSize, IconTone } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playNotice } from './Notice.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const noticeVariants: DocVariantItem[] = [
  {
    title: 'Semantic Callout Variants',
    description:
      'Four semantic status tones driven by `@theme` surface, border, and text tokens.',
    render: () => (
      <SnippetBox>
        <Stack md>
          <Notice variant={NoticeVariant.INFO} title="Verification Required">
            Check your inbox for a 6-digit code to unlock posting tonight.
          </Notice>
          <Notice variant={NoticeVariant.SUCCESS} title="Profile Updated">
            Display name and historic posts synchronized across your active activities.
          </Notice>
          <Notice variant={NoticeVariant.WARNING} title="Email Delivery Note">
            Verification emails may take up to a minute to arrive depending on your provider.
          </Notice>
          <Notice variant={NoticeVariant.DANGER} title="Action Blocked">
            Your session expired. Please sign in again before submitting changes.
          </Notice>
        </Stack>
      </SnippetBox>
    ),
  },
  {
    title: 'Compact Inline Size & Custom Icon',
    description:
      'Use `compact` inside forms and cards or pass a custom leading `icon` for domain callouts.',
    render: () => (
      <SnippetBox>
        <Stack md>
          <Notice
            variant={NoticeVariant.WARNING}
            title="Registration Required to Post Plans"
            icon={<Icon icon={ShieldAlert} size={IconSize.LG} tone={IconTone.WARNING} className="mt-0.5" />}
          >
            Creating new plans is reserved for verified registered accounts.
          </Notice>
          <Notice variant={NoticeVariant.SUCCESS} compact>
            Verification code confirmed.
          </Notice>
        </Stack>
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: NoticeProps = {
  variant: NoticeVariant.WARNING,
  title: 'Email Delivery Note',
  children: 'Check your spam folder if the 6-digit code does not arrive within 60 seconds.',
};

const meta: Meta<typeof Notice> = {
  title: 'Presentation/Notice',
  component: Notice,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: noticeVariants,
    },
  },
  argTypes: {
    icon: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Notice>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playNotice,
};
