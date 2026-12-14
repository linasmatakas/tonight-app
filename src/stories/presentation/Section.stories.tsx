import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card, Section, type SectionProps } from '#shared/ui';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playSection } from './Section.play';

const sectionVariants: DocVariantItem[] = [
  {
    title: 'Static Section',
    description: 'Always-visible titled section for grouping related settings or details.',
    render: () => (
      <SnippetBox className="max-w-md">
        <Section title="Identity">
          <Card compact>
            <p className="text-body-small text-content-secondary">Manage your public display name and alias.</p>
          </Card>
        </Section>
      </SnippetBox>
    ),
  },
  {
    title: 'Collapsible Divided Section',
    description: 'Disclosure section separated by a top divider for secondary or destructive actions.',
    render: () => (
      <SnippetBox className="max-w-md">
        <Section title="Account & Access" collapsible divided open>
          <Card compact>
            <p className="text-body-small text-content-secondary">member@tonite.app</p>
          </Card>
        </Section>
      </SnippetBox>
    ),
  },
];

const playgroundArgs: SectionProps = {
  title: 'Account & Access',
  collapsible: true,
  divided: true,
  className: 'max-w-md',
  children: (
    <Card compact>
      <p className="text-body-small text-content-secondary">Secondary account email and deletion controls.</p>
    </Card>
  ),
};

const meta: Meta<typeof Section> = {
  title: 'Presentation/Section',
  component: Section,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: sectionVariants,
    },
  },
  argTypes: {
    children: { control: false },
    onOpenChange: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Section>;

export const Playground: Story = {
  args: playgroundArgs,
  play: playSection,
};
