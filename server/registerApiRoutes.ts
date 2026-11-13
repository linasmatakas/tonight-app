import type { Express } from 'express';
import { activitiesContracts } from '#shared/schemas/activities';
import { authContracts } from '#shared/schemas/auth';
import { notificationsContracts } from '#shared/schemas/notifications';
import { placesContracts } from '#shared/schemas/places';
import { suggestionsContracts } from '#shared/schemas/suggestions';
import { systemContracts } from '#shared/schemas/system';
import { authRouter } from './routes/authRoutes';
import { activityRouter } from './routes/activityRoutes';
import { placesRouter } from './routes/placesRoutes';
import { suggestionRouter } from './routes/suggestionRoutes';
import { notificationRouter } from './routes/notificationRoutes';
import { systemRouter } from './routes/systemRoutes';

export function registerApiRoutes(app: Express): void {
  app.use(systemContracts.mountPath, systemRouter);
  app.use(authContracts.mountPath, authRouter);
  app.use(activitiesContracts.mountPath, activityRouter);
  app.use(placesContracts.mountPath, placesRouter);
  app.use(suggestionsContracts.mountPath, suggestionRouter);
  app.use(notificationsContracts.mountPath, notificationRouter);
}
