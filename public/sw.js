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
