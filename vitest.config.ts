import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';
import { projectOverviewPlugin } from './.storybook/overview/projectOverviewPlugin';

export default defineConfig((configEnv) =>
  mergeConfig(
    viteConfig(configEnv),
    defineConfig({
      plugins: [projectOverviewPlugin()],
      esbuild: {
        jsx: 'automatic',
      },
      test: {
        environment: 'jsdom',
        include: [
          'src/stories/**/*.test.{ts,tsx}',
          'src/domains/**/*.test.{ts,tsx}',
          'src/hooks/**/*.test.{ts,tsx}',
          'src/store/**/*.test.{ts,tsx}',
          'server/**/*.test.ts',
        ],
        restoreMocks: true,
        reporters: ['default', 'json'],
        outputFile: {
          json: 'src/stories/overview/vitest-results.json',
        },
      },
    }),
  ),
);
