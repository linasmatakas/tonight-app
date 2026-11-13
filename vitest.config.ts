import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';
import { dependencyGraphPlugin } from './.storybook/overview/dependencyGraphPlugin';

export default mergeConfig(
  viteConfig,
  defineConfig({
    plugins: [dependencyGraphPlugin()],
    esbuild: {
      jsx: 'automatic',
    },
    test: {
      environment: 'jsdom',
      include: ['src/stories/**/*.test.{ts,tsx}'],
      restoreMocks: true,
      reporters: ['default', 'json'],
      outputFile: {
        json: 'src/stories/overview/vitest-results.json',
      },
    },
  })
);
