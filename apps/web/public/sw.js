/* CampusOS service worker: displays push notifications only. */
self.addEventListener("push", (event) => {
  let payload = { title: "CampusOS", body: "", url: "/", tag: "campusos-deadline" };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch {
    // Ignore malformed payloads.
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      data: { url: payload.url || "/" },
      tag: payload.tag || "campusos-deadline",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).toString();
  event.waitUntil(clients.openWindow(target));
});
