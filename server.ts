import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import type { ViteDevServer } from 'vite';

import { closeDatabase, initDatabase } from './server/db';
import { registerApiRoutes } from './server/registerApiRoutes';
import { apiNotFoundMiddleware, globalErrorMiddleware } from './server/middleware/errorMiddleware';
import { apiRequestLogger } from './server/middleware/requestLogger';
import { securityHeadersMiddleware, strictCorsMiddleware } from './server/middleware/securityMiddleware';
import { storybookRouter } from './server/routes/storybookRoutes';
import { startNotificationScheduler, stopNotificationScheduler } from './server/services/notificationScheduler';
import { getServerAppEnv } from './server/utils/appEnv';
import { REVALIDATE_CACHE_CONTROL, resolveStaticCacheControl } from './server/utils/staticCacheHeaders';

dotenv.config();
dotenv.config({ path: '.env.local', override: true });

async function startServer() {
  await initDatabase();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Hide Express fingerprint and trust Render/reverse-proxy forwarded headers
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Hardened security headers & strict CORS for /api/*
  app.use(securityHeadersMiddleware);
  app.use(strictCorsMiddleware);

  // Structured request logging for /api/* routes
  app.use(apiRequestLogger);

  // JSON request body parser
  app.use(express.json());

  // Modular API Route Handlers
  registerApiRoutes(app);

  // Consistent JSON 404 for unknown /api/* paths
  app.use(apiNotFoundMiddleware);

  // Serve static Storybook build at /storybook/ on Port 3000
  app.use('/storybook', storybookRouter);

  // Vite Middleware (development) vs Static Assets (production)
  let viteServerPromise: Promise<ViteDevServer> | undefined;
  if (process.env.NODE_ENV !== 'production') {
    const vitePromise = import('vite').then(({ createServer }) =>
      createServer({
        server: { middlewareMode: true },
        appType: 'spa',
      }),
    );
    viteServerPromise = vitePromise;
    app.use((req, res, next) => {
      vitePromise
        .then((vite) => {
          vite.middlewares(req, res, next);
        })
        .catch(next);
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          res.setHeader('Cache-Control', resolveStaticCacheControl(filePath, distPath));
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', REVALIDATE_CACHE_CONTROL);
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Global error handler (must be registered last in Express)
  app.use(globalErrorMiddleware);

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tonight server running cleanly on http://localhost:${PORT} (APP_ENV=${getServerAppEnv()})`);
    startNotificationScheduler();
  });

  if (viteServerPromise) {
    await viteServerPromise;
  }

  const shutdown = () => {
    stopNotificationScheduler();
    void viteServerPromise?.then((vite) => vite.close()).catch(() => undefined);
    void closeDatabase().finally(() => {
      httpServer.close(() => {
        process.exit(0);
      });
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
