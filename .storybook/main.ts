import type { StorybookConfig } from '@storybook/react-vite';
import { dependencyGraphPlugin } from './overview/dependencyGraphPlugin';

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
      include: ['src/components/**/*.tsx', 'src/types/**/*.ts'],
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
    viteConfig.plugins = [...(viteConfig.plugins ?? []), dependencyGraphPlugin()];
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
