import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { appMetricsPlugin } from './build-metrics/metricsHelper';
import { AppEnv } from './src/types/env';

function resolveAppEnv(command: 'serve' | 'build', rawValue: string | undefined): AppEnv {
  const normalized = rawValue?.trim().toLowerCase();
  if (normalized === AppEnv.LOCAL || normalized === AppEnv.DEVELOPMENT || normalized === AppEnv.PRODUCTION) {
    return normalized;
  }
  return command === 'serve' ? AppEnv.LOCAL : AppEnv.PRODUCTION;
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const appEnv = resolveAppEnv(command, process.env.APP_ENV || env.APP_ENV);
  const enableDevTools = appEnv === AppEnv.LOCAL;
  const enableQuickLogin = appEnv !== AppEnv.PRODUCTION;

  return {
    plugins: [react(), tailwindcss(), ...(appEnv === AppEnv.PRODUCTION ? [appMetricsPlugin()] : [])],
    define: {
      'import.meta.env.APP_ENV': JSON.stringify(appEnv),
      'import.meta.env.ENABLE_DEV_TOOLS': JSON.stringify(enableDevTools),
      'import.meta.env.ENABLE_QUICK_LOGIN': JSON.stringify(enableQuickLogin),
    },
    resolve: {
      alias: [
        { find: /^#shared\/ui$/, replacement: path.resolve(__dirname, 'src/ui/index.ts') },
        { find: /^#shared\/ui\/(.*)$/, replacement: path.resolve(__dirname, 'src/ui/$1') },
        { find: /^#shared\/types$/, replacement: path.resolve(__dirname, 'src/types/index.ts') },
        { find: /^#shared\/utils\/(.*)$/, replacement: path.resolve(__dirname, 'src/utils/$1') },
        {
          find: /^#shared\/services\/(.*)$/,
          replacement: path.resolve(__dirname, 'src/services/$1'),
        },
        {
          find: /^#shared\/store\/ui$/,
          replacement: path.resolve(__dirname, 'src/store/ui/index.ts'),
        },
        { find: /^#shared\/store\/(.*)$/, replacement: path.resolve(__dirname, 'src/store/$1') },
        {
          find: /^#shared\/hooks\/ui$/,
          replacement: path.resolve(__dirname, 'src/hooks/ui/index.ts'),
        },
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
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: ['**/data/**', '**/build-metrics/**', '**/storybook-static/**', '**/dist/**'],
            },
    },
  };
});
