import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

import { registerApiRoutes } from './server/registerApiRoutes';
import { storybookRouter } from './server/routes/storybookRoutes';
import {
  startNotificationScheduler,
  stopNotificationScheduler,
} from './server/services/notificationScheduler';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON request body parser
  app.use(express.json());

  // Modular API Route Handlers
  registerApiRoutes(app);

  // Serve static Storybook build at /storybook/ on Port 3000
  app.use('/storybook', storybookRouter);

  // Vite Middleware (development) vs Static Assets (production)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tonight server running cleanly on http://localhost:${PORT}`);
    startNotificationScheduler();
  });

  const shutdown = () => {
    stopNotificationScheduler();
    httpServer.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
