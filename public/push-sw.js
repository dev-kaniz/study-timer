self.addEventListener("push", (event) => {
  let payload = { title: "FocusFlow", body: "তোমার ফোকাস সেশনের আপডেট এসেছে।", url: "/" };
  if (event.data) { try { payload = { ...payload, ...event.data.json() }; } catch { payload.body = event.data.text(); } }
  event.waitUntil(self.registration.showNotification(payload.title, { body: payload.body, icon: "/favicon.svg", badge: "/favicon.svg", data: { url: payload.url || "/" }, tag: "focusflow-update", renotify: false }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    for (const client of clients) { if (client.url === target && "focus" in client) return client.focus(); }
    return self.clients.openWindow(target);
  }));
});