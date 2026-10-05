self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // A dummy fetch event handler is required by Chrome to trigger PWA install prompt.
  // We don't intercept anything so Next.js handles routing normally.
});

// Tapping a reminder opens (or focuses) the app on the related section.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/app';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ('focus' in w) {
          w.focus();
          if ('navigate' in w) return w.navigate(url);
          return;
        }
      }
      return self.clients.openWindow(url);
    })
  );
});

// Ready for server-sent Web Push (phase 2): payload = { title, message, url }.
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let p = {};
  try { p = event.data.json(); } catch (e) { p = { title: 'Brain Zenith', message: event.data.text() }; }
  event.waitUntil(
    self.registration.showNotification(p.title || 'Brain Zenith', {
      body: p.message || '',
      icon: '/icon-192',
      badge: '/icon-192',
      dir: 'rtl',
      lang: 'ar',
      data: { url: p.url || '/app' },
    })
  );
});
