import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

import { authRouter } from './server/routes/authRoutes';
import { activityRouter } from './server/routes/activityRoutes';
import { placesRouter } from './server/routes/placesRoutes';
import { suggestionRouter } from './server/routes/suggestionRoutes';
import { notificationRouter } from './server/routes/notificationRoutes';
import { storybookRouter } from './server/routes/storybookRoutes';
import { startNotificationScheduler } from './server/services/notificationScheduler';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON request body parser
  app.use(express.json());

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Modular API Route Handlers
  app.use('/api/auth', authRouter);
  app.use('/api/activities', activityRouter);
  app.use('/api/places', placesRouter);
  app.use('/api/suggestions', suggestionRouter);
  app.use('/api/notifications', notificationRouter);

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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tonight server running cleanly on http://localhost:${PORT}`);
    startNotificationScheduler();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
