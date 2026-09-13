import { Router, Request, Response } from 'express';

export const notificationRouter = Router();

// Push notification test simulation
notificationRouter.post('/test', (req: Request, res: Response) => {
  const city = (req.body.city as string) || 'your city';

  res.json({
    notification: {
      title: "What's the move tonight? 🌙",
      body: `3 activity slots are open for tonight. See what others are doing in ${city} or lock in your plans!`,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'tonight-reminder',
      data: { url: '/' },
      timestamp: Date.now(),
    },
  });
});
