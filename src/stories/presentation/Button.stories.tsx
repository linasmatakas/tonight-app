import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Sparkles, ArrowRight, Plus } from 'lucide-react';
import { Button, type ButtonProps } from '#shared/ui';
import { ButtonVariant, ButtonSize, ButtonAsTag } from '#shared/types';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playButton } from './Button.play';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const buttonVariants: DocVariantItem[] = [
  {
    title: 'Visual Variants',
    description:
      'Semantic palettes ranging from high-emphasis primary, warning, contrast, and gradient CTAs to soft status tints, ghost, link, and destructive actions.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-3">
        <Button variant={ButtonVariant.PRIMARY}>Primary</Button>
        <Button variant={ButtonVariant.CONTRAST}>Contrast</Button>
        <Button variant={ButtonVariant.ACCENT_SOFT}>Accent Soft</Button>
        <Button variant={ButtonVariant.WARNING}>Warning</Button>
        <Button variant={ButtonVariant.WARNING_SOFT}>Warning Soft</Button>
        <Button variant={ButtonVariant.SUCCESS_SOFT}>Success Soft</Button>
        <Button variant={ButtonVariant.SECONDARY}>Secondary</Button>
        <Button variant={ButtonVariant.OUTLINE}>Outline</Button>
        <Button variant={ButtonVariant.GHOST}>Ghost</Button>
        <Button variant={ButtonVariant.ACCENT_GHOST}>Accent Ghost</Button>
        <Button variant={ButtonVariant.LINK}>Link</Button>
        <Button variant={ButtonVariant.DANGER}>Danger</Button>
        <Button variant={ButtonVariant.DANGER_GHOST}>Danger Ghost</Button>
        <Button variant={ButtonVariant.GRADIENT}>Gradient</Button>
      </SnippetBox>
    ),
  },
  {
    title: 'Size Scale (XS to LG)',
    description:
      'Four proportional height scales for compact utility bars through prominent call-to-actions.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-3">
        <Button size={ButtonSize.XS} variant={ButtonVariant.SECONDARY}>
          Extra Small (XS)
        </Button>
        <Button size={ButtonSize.SM} variant={ButtonVariant.SECONDARY}>
          Small (SM)
        </Button>
        <Button size={ButtonSize.MD} variant={ButtonVariant.SECONDARY}>
          Medium (MD)
        </Button>
        <Button size={ButtonSize.LG} variant={ButtonVariant.SECONDARY}>
          Large (LG)
        </Button>
      </SnippetBox>
    ),
  },
  {
    title: 'Interactive & Pseudo States',
    description:
      'Clear visual feedback across active clickable buttons, disabled non-interactive locks, and accessible loading spinners (`aria-busy="true"`).',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-3">
        <Button variant={ButtonVariant.PRIMARY}>Active Action</Button>
        <Button variant={ButtonVariant.PRIMARY} disabled>
          Disabled
        </Button>
        <Button variant={ButtonVariant.PRIMARY} isLoading>
          Publishing...
        </Button>
      </SnippetBox>
    ),
  },
  {
    title: 'Icon Accessories (Leading & Trailing)',
    description:
      'Pairs leading (`leftIcon`), trailing (`rightIcon`), or dual icons with button labels.',
    render: () => (
      <SnippetBox className="flex flex-wrap items-center gap-3">
        <Button
          variant={ButtonVariant.SECONDARY}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
        >
          Add Plan
        </Button>
        <Button
          variant={ButtonVariant.SECONDARY}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
        >
          Continue
        </Button>
        <Button
          variant={ButtonVariant.GRADIENT}
          leftIcon={<Sparkles className="h-3.5 w-3.5" />}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
        >
          Curated Experience
        </Button>
      </SnippetBox>
    ),
  },
  {
    title: 'Polymorphic Anchor Link (as="a")',
    description:
      'Renders a semantic HTML `<a>` tag styled with Button visuals when navigating to external URLs.',
    render: () => (
      <SnippetBox>
        <Button
          as={ButtonAsTag.A}
          href="https://example.com"
          target="_blank"
          rel="noopener noreferrer"
          variant={ButtonVariant.OUTLINE}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
        >
          External Venue Link
        </Button>
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: ButtonProps = {
  children: 'Explore Tonight',
};

const meta: Meta<typeof Button> = {
  title: 'Presentation/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: buttonVariants,
    },
  },
  argTypes: {
    href: { control: 'text' },
    leftIcon: { control: false },
    rightIcon: { control: false },
    onClick: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playButton,
};
