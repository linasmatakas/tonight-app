/// <reference types="vite/client" />
import type { AppEnv } from './types/env';

declare global {
  interface ImportMetaEnv {
    readonly APP_ENV: AppEnv;
    readonly ENABLE_DEV_TOOLS: boolean;
    readonly ENABLE_QUICK_LOGIN: boolean;
  }
}
