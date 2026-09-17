// Production Service Worker for Tonight
// Handles background push notifications and system action clicks

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  try {
    const payload = event.data.json();
    const title = payload.title || "Tonight 🌙";
    const tag = payload.tag || "tonight-reminder";
    const options = {
      body: payload.body || "See what people are doing tonight in your city.",
      icon: payload.icon || "/favicon.ico",
      badge: payload.badge || "/favicon.ico",
      data: payload.data || { url: "/" },
      tag: tag,
      renotify: false,
    };

    const showNotificationPromise = self.registration.showNotification(title, options);
    event.waitUntil(showNotificationPromise);
  } catch {
    event.waitUntil(
      self.registration.showNotification("Tonight 🌙", {
        body: event.data.text(),
        icon: "/favicon.ico",
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
