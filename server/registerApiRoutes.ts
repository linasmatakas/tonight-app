import type { Express } from 'express';
import { activitiesContracts } from '#shared/schemas/activities';
import { authContracts } from '#shared/schemas/auth';
import { notificationsContracts } from '#shared/schemas/notifications';
import { placesContracts } from '#shared/schemas/places';
import { suggestionsContracts } from '#shared/schemas/suggestions';
import { systemContracts } from '#shared/schemas/system';
import {
  aiSuggestionsRateLimiter,
  authCredentialsRateLimiter,
  authVerificationRateLimiter,
  placesRateLimiter,
} from './middleware/rateLimitMiddleware';
import { authRouter } from './routes/authRoutes';
import { activityRouter } from './routes/activityRoutes';
import { placesRouter } from './routes/placesRoutes';
import { suggestionRouter } from './routes/suggestionRoutes';
import { notificationRouter } from './routes/notificationRoutes';
import { systemRouter } from './routes/systemRoutes';

export function registerApiRoutes(app: Express): void {
  // Tailored per-IP rate limits on expensive/abuse-prone route groups
  app.use(`${authContracts.mountPath}/send-verification`, authVerificationRateLimiter);
  app.use(`${authContracts.mountPath}/login`, authCredentialsRateLimiter);
  app.use(`${authContracts.mountPath}/login-code`, authCredentialsRateLimiter);
  app.use(`${authContracts.mountPath}/reset-password`, authCredentialsRateLimiter);
  app.use(`${authContracts.mountPath}/register`, authCredentialsRateLimiter);
  app.use(`${authContracts.mountPath}/delete-account`, authCredentialsRateLimiter);
  app.use(`${suggestionsContracts.mountPath}/generate`, aiSuggestionsRateLimiter);
  app.use(placesContracts.mountPath, placesRateLimiter);

  app.use(systemContracts.mountPath, systemRouter);
  app.use(authContracts.mountPath, authRouter);
  app.use(activitiesContracts.mountPath, activityRouter);
  app.use(placesContracts.mountPath, placesRouter);
  app.use(suggestionsContracts.mountPath, suggestionRouter);
  app.use(notificationsContracts.mountPath, notificationRouter);
}
