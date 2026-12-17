// Service worker: permite instalar la app y recibir avisos (notificaciones). Siempre pide los datos frescos a internet.
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Taxi 380mil', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Taxi 380mil', {
    body: d.body || '', icon: '/icono-192.png', badge: '/icono-192.png', tag: d.tag || 'aviso', renotify: true,
    requireInteraction: d.tag === 'oferta', vibrate: [400, 150, 400, 150, 400], data: { url: d.url || '/' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if (w.url.startsWith(url) && 'focus' in w) return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
