import type { StorybookConfig } from '@storybook/react-vite';
import { storybookMetricsPlugin } from '../build-metrics/metricsHelper.ts';
import { projectOverviewPlugin } from './overview/projectOverviewPlugin.ts';

const config: StorybookConfig = {
  stories: ['../src/stories/**/*.stories.@(ts|tsx)'],
  staticDirs: ['./public'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  storySorts: [
    {
      method: 'alphabetical',
      order: ['Overview', ['Dependency Map', 'API Contracts', '*'], 'Presentation', 'Forms', 'Overlays'],
    },
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: async (viteConfig, { configType }) => {
    viteConfig.plugins = [...(viteConfig.plugins ?? []), projectOverviewPlugin(), storybookMetricsPlugin()];
    viteConfig.server = {
      ...viteConfig.server,
      allowedHosts: true,
    };
    if (configType === 'PRODUCTION') {
      viteConfig.base = process.env.STORYBOOK_BASE_PATH || '/storybook/';
      viteConfig.esbuild = {
        ...viteConfig.esbuild,
        keepNames: true,
      };
    }
    return viteConfig;
  },
};

export default config;
