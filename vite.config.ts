import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        { find: /^#shared\/ui$/, replacement: path.resolve(__dirname, 'src/components/ui/index.ts') },
        { find: /^#shared\/ui\/(.*)$/, replacement: path.resolve(__dirname, 'src/components/ui/$1') },
        { find: /^#shared\/types$/, replacement: path.resolve(__dirname, 'src/types/index.ts') },
        { find: /^#shared\/types\/(.*)$/, replacement: path.resolve(__dirname, 'src/types/$1') },
        { find: /^#shared\/utils\/(.*)$/, replacement: path.resolve(__dirname, 'src/utils/$1') },
        { find: /^#shared\/services$/, replacement: path.resolve(__dirname, 'src/services/index.ts') },
        { find: /^#shared\/services\/(.*)$/, replacement: path.resolve(__dirname, 'src/services/$1') },
        { find: /^#shared\/hooks$/, replacement: path.resolve(__dirname, 'src/hooks/index.ts') },
        { find: /^#shared\/hooks\/(.*)$/, replacement: path.resolve(__dirname, 'src/hooks/$1') },
        { find: /^#shared\/data\/(.*)$/, replacement: path.resolve(__dirname, 'src/data/$1') },
        { find: /^#shared\/schemas\/(.*)$/, replacement: path.resolve(__dirname, 'src/schemas/$1') },
        { find: /^#shared\/styles\/(.*)$/, replacement: path.resolve(__dirname, 'src/styles/$1') },
        { find: /^#features\/(.*)$/, replacement: path.resolve(__dirname, 'src/components/features/$1') },
        { find: /^#shell$/, replacement: path.resolve(__dirname, 'src/components/shell/index.ts') },
        { find: /^#shell\/(.*)$/, replacement: path.resolve(__dirname, 'src/components/shell/$1') },
        { find: /^#context$/, replacement: path.resolve(__dirname, 'src/context/index.ts') },
        { find: /^#context\/(.*)$/, replacement: path.resolve(__dirname, 'src/context/$1') },
        { find: /^#storybook\/(.*)$/, replacement: path.resolve(__dirname, 'src/stories/$1') },
        { find: '@', replacement: path.resolve(__dirname, '.') },
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
});
