import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { appMetricsPlugin } from './build-metrics/metricsHelper';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    appMetricsPlugin(),
  ],
    resolve: {
      alias: [
        { find: /^#shared\/ui$/, replacement: path.resolve(__dirname, 'src/ui/index.ts') },
        { find: /^#shared\/ui\/(.*)$/, replacement: path.resolve(__dirname, 'src/ui/$1') },
        { find: /^#shared\/types$/, replacement: path.resolve(__dirname, 'src/types/index.ts') },
        { find: /^#shared\/utils\/(.*)$/, replacement: path.resolve(__dirname, 'src/utils/$1') },
        { find: /^#shared\/services\/(.*)$/, replacement: path.resolve(__dirname, 'src/services/$1') },
        { find: /^#shared\/store\/ui$/, replacement: path.resolve(__dirname, 'src/store/ui/index.ts') },
        { find: /^#shared\/store\/(.*)$/, replacement: path.resolve(__dirname, 'src/store/$1') },
        { find: /^#shared\/hooks\/ui$/, replacement: path.resolve(__dirname, 'src/hooks/ui/index.ts') },
        { find: /^#shared\/hooks\/(.*)$/, replacement: path.resolve(__dirname, 'src/hooks/$1') },
        { find: /^#shared\/data\/(.*)$/, replacement: path.resolve(__dirname, 'src/data/$1') },
        { find: /^#shared\/schemas\/(.*)$/, replacement: path.resolve(__dirname, 'src/schemas/$1') },
        { find: /^#domains\/(.*)$/, replacement: path.resolve(__dirname, 'src/domains/$1') },
        { find: /^#shell$/, replacement: path.resolve(__dirname, 'src/shell/index.ts') },
        { find: /^#storybook\/(.*)$/, replacement: path.resolve(__dirname, 'src/stories/$1') },
        { find: '@', replacement: path.resolve(__dirname, '.') },
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: [
                '**/data/**',
                '**/build-metrics/**',
                '**/storybook-static/**',
                '**/dist/**',
              ],
            },
    },
});
