// Service worker: shows reminders even when the app is closed
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: "הלוח שלנו", body: event.data && event.data.text() }; }
  const opts = {
    body: data.body || "",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: data.tag || undefined,
    renotify: true,
    requireInteraction: !!data.strong,
    vibrate: data.strong ? [400, 150, 400, 150, 400, 150, 800] : [200],
    data: { item_id: data.item_id || null },
    dir: "rtl",
    lang: "he",
  };
  event.waitUntil(self.registration.showNotification(data.title || "הלוח שלנו", opts));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const id = event.notification.data && event.notification.data.item_id;
  const base = self.registration.scope;
  const url = id ? `${base}?item=${id}` : base;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if ("focus" in c) { await c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
