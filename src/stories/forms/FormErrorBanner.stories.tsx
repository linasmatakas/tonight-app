import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { FormErrorBanner, type FormErrorBannerProps } from '#shared/ui';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playFormErrorBanner } from './FormErrorBanner.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const formErrorBannerVariants: DocVariantItem[] = [
  {
    title: 'Form-Level Alert Banner',
    description:
      'Renders a rose alert banner (`role="alert"`, `aria-live="polite"`) when `message` is a non-empty string, and collapses to `undefined` when empty.',
    render: () => (
      <SnippetBox className="max-w-md">
        <FormErrorBanner message="Unable to publish evening plan: rate limit exceeded. Please wait 10 seconds." />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: FormErrorBannerProps = {
  message: 'Unable to publish evening plan: rate limit exceeded. Please wait 10 seconds.',
};

const meta: Meta<typeof FormErrorBanner> = {
  title: 'Forms/FormErrorBanner',
  component: FormErrorBanner,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: formErrorBannerVariants,
    },
  },
};

export default meta;
type Story = StoryObj<typeof FormErrorBanner>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playFormErrorBanner,
};
