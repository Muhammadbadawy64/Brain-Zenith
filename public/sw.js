self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Minimal fetch handler required by Chrome for PWA installability.
});

// Tapping a notification opens (or focuses) the app directly on the relevant section.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "dismiss") return;

  const rawUrl = (event.notification.data && event.notification.data.url) || "/app";
  const targetUrl = rawUrl === "brief:today" ? "/app?brief=1" : rawUrl;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ("focus" in w) {
          w.focus();
          if ("navigate" in w) return w.navigate(targetUrl);
          return;
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});

// Server-sent Web Push handler (works even when the app is completely closed / screen locked).
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let p = {};
  try {
    p = event.data.json();
  } catch {
    p = { title: "Brain Zenith", message: event.data.text() };
  }

  const title = p.title || "Brain Zenith";
  const options = {
    body: p.message || "",
    icon: "/icon-192",
    badge: "/icon-192",
    tag: p.tag || p.key || "bz-notification",
    renotify: Boolean(p.renotify),
    vibrate: [120, 60, 120],
    dir: "rtl",
    lang: "ar",
    data: {
      url: p.url || p.actionUrl || "/app",
    },
    actions: [
      { action: "open", title: "فتح" },
      { action: "dismiss", title: "إغلاق" },
    ],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});
