import type { StorybookConfig } from '@storybook/react-vite';
import { storybookMetricsPlugin } from '../build-metrics/metricsHelper';
import { projectOverviewPlugin } from './overview/projectOverviewPlugin';

const config: StorybookConfig = {
  stories: ['../src/stories/**/*.stories.@(ts|tsx)'],
  addons: [
    {
      name: '@storybook/addon-essentials',
      options: {
        actions: false,
      },
    },
    '@storybook/addon-a11y',
    '@storybook/addon-interactions',
  ],
  typescript: {
    reactDocgen: 'react-docgen-typescript',
    reactDocgenTypescriptOptions: {
      include: ['src/components/ui/**/*.tsx'],
      exclude: [
        '**/CharacterCount.tsx',
        '**/DropdownListbox.tsx',
        '**/FieldError.tsx',
        '**/FormFieldWrapper.tsx',
      ],
      shouldExtractLiteralValuesFromEnum: false,
      shouldRemoveUndefinedFromOptional: true,
      shouldIncludePropTagMap: true,
      propFilter: (prop) => (prop.parent ? !/node_modules/.test(prop.parent.fileName) : true),
    },
  },
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  docs: {
    autodocs: 'tag',
  },
  viteFinal: async (viteConfig, { configType }) => {
    viteConfig.plugins = [
      ...(viteConfig.plugins ?? []),
      projectOverviewPlugin(),
      storybookMetricsPlugin(),
    ];
    viteConfig.server = {
      ...viteConfig.server,
      allowedHosts: true,
    };
    if (configType === 'PRODUCTION') {
      viteConfig.base = '/storybook/';
    }
    return viteConfig;
  },
};

export default config;
