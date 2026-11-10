import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    esbuild: {
      jsx: 'automatic',
    },
    test: {
      environment: 'jsdom',
      include: ['src/stories/**/*.test.{ts,tsx}'],
      restoreMocks: true,
      reporters: ['default', 'json'],
      outputFile: {
        json: 'src/stories/vitest-results.json',
      },
    },
  })
);
