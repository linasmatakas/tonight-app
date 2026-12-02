import React from 'react';
import type { Preview, Decorator } from '@storybook/react-vite';
import { themes } from 'storybook/theming';
import { CustomDocsPage, PlaygroundCodeWrapper } from './docsPage';
import { ToastContainer } from '#shell';
import { enhanceUiArgTypes, getComponentDisplayName, getEnhancedArgTypes } from './argTypesEnhancer';
import '../src/index.css';

const withToast: Decorator = (Story) => (
  <>
    <ToastContainer />
    <Story />
  </>
);

const withPlaygroundCode: Decorator = (Story, context) => {
  if (context.viewMode !== 'story' || context.parameters?.controls?.disable) {
    return <Story />;
  }

  const transformFn = context.parameters?.docs?.source?.transform as
    ((code: string, ctx: { args: Record<string, unknown> }) => string) | undefined;

  const customCode = transformFn ? transformFn('', { args: context.args }) : undefined;
  const componentName = getComponentDisplayName(context.component);

  return (
    <PlaygroundCodeWrapper
      componentName={componentName}
      args={context.args}
      argTypes={getEnhancedArgTypes(context.id)}
      customCode={customCode}
    >
      <Story />
    </PlaygroundCodeWrapper>
  );
};

const preview: Preview = {
  argTypesEnhancers: [enhanceUiArgTypes],
  decorators: [withPlaygroundCode, withToast],
  initialGlobals: {
    backgrounds: {
      value: 'surface-primary',
    },
  },
  parameters: {
    actions: {
      disable: true,
    },
    a11y: {
      context: '[data-story-a11y-root="true"]',
    },
    backgrounds: {
      options: {
        'wet-asphalt': { name: 'Wet Asphalt', value: '#000000' },
        'surface-primary': { name: 'Surface Primary', value: '#04060c' },
        'surface-secondary': { name: 'Surface Secondary', value: '#080c17' },
      },
    },
    controls: {
      expanded: true,
      disableSaveFromUI: true,
      sort: 'requiredFirst',
      matchers: {
        date: /Date$/i,
      },
    },
    docs: {
      codePanel: false,
      theme: themes.dark,
      page: CustomDocsPage,
      source: {
        type: 'dynamic',
        excludeDecorators: true,
      },
    },
  },
};

export default preview;
