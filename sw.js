// Service worker: shows reminders even when the app is closed,
// and always loads the newest version of the app (no stale copies on iPhone).
const VERSION = "2026-12-29-2";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await self.clients.claim();
    // reload any open window that might still be showing an old version
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { try { await c.navigate(c.url); } catch (e) {} }
  })());
});

// Only the app page itself goes through here: fetch it fresh so the phone never shows an old copy.
// Anything that fails falls straight back to the browser's normal loading (never a blank error page).
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.mode !== "navigate") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const res = await fetch(url.href, { cache: "no-store", credentials: "same-origin", redirect: "follow" });
      if (res.redirected) return Response.redirect(res.url, 302); // Safari refuses redirected responses from a service worker
      if (!res.ok) return fetch(req);
      return res;
    } catch (e) {
      return fetch(req);
    }
  })());
});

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
