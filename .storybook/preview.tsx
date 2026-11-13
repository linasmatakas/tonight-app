import React from 'react';
import type { Preview, Decorator } from '@storybook/react';
import { themes } from 'storybook/internal/theming';
import {
  CustomDocsPage,
  PlaygroundCodeWrapper,
} from './docsPage';
import { ToastProvider } from '#context';
import { ToastContainer } from '#shell';
import { enhanceUiArgTypes } from './argTypesEnhancer';
import '../src/index.css';

const withToast: Decorator = (Story) => (
  <ToastProvider>
    <ToastContainer />
    <Story />
  </ToastProvider>
);

const withPlaygroundCode: Decorator = (Story, context) => {
  if (context.viewMode !== 'story' || context.parameters?.controls?.disable) {
    return <Story />;
  }

  const transformFn = context.parameters?.docs?.source?.transform as
    | ((code: string, ctx: { args: Record<string, unknown> }) => string)
    | undefined;

  const customCode = transformFn ? transformFn('', { args: context.args }) : undefined;

  return (
    <PlaygroundCodeWrapper
      storyId={context.id}
      argTypes={context.argTypes}
      customCode={customCode}
    >
      <Story />
    </PlaygroundCodeWrapper>
  );
};

const preview: Preview = {
  argTypesEnhancers: [enhanceUiArgTypes],
  decorators: [withToast, withPlaygroundCode],
  parameters: {
    a11y: {
      element: '[data-story-a11y-root="true"]',
    },
    backgrounds: {
      default: 'Carbon Obsidian',
      values: [
        { name: 'Carbon Obsidian', value: '#09090b' },
        { name: 'Elevated Slate', value: '#121215' },
      ],
    },
    controls: {
      expanded: true,
      sort: 'requiredFirst',
      matchers: {
        date: /Date$/i,
      },
    },
    docs: {
      theme: themes.dark,
      page: CustomDocsPage,
      source: {
        type: 'dynamic',
        excludeDecorators: true,
      },
    },
    options: {
      bottomPanelHeight: 280,
      rightPanelWidth: 400,
      panelPosition: 'bottom',
      selectedPanel: 'storybook/controls/panel',
      storySort: {
        order: [
          'Overview',
          ['Dependency Map', 'API Contracts', 'UI Health'],
          'Presentation',
          'Forms',
          'Overlays',
        ],
      },
    },
  },
};

export default preview;
