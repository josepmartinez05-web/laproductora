'use strict';
/* Service worker de la versión web de LaProductora.
   Guarda una copia de la app (no de los datos: esos los guarda Firebase) para que abra
   rápido y sin conexión. Cada versión publicada cambia VERSION, así el móvil descarga
   la nueva, la instala y la app se recarga sola. */
const VERSION = '__VERSION__';
const CACHE = 'laproductora-' + VERSION;
const ARCHIVOS = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'cloud.js',
  'web.js',
  'firebase-config.js',
  'logo-data.js',
  'logo.png',
  'vendor/firebase.js',
  'manifest.webmanifest',
  'version.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('laproductora-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Firebase y demás: directo a internet
  if (url.pathname.endsWith('/version.json')) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match(req)));
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((r) => {
      if (r) return r;
      if (req.mode === 'navigate') return caches.match('index.html').then((i) => i || fetch(req, { cache: 'no-cache' }));
      return fetch(req, { cache: 'no-cache' });
    })
  );
});

// ---------- Avisos (notificaciones push) ----------
// Los envía el ordenador de la oficina el día antes de cada trabajo del calendario.
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (_) {
    d = { titulo: 'LaProductora', cuerpo: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    self.registration.showNotification(d.titulo || 'LaProductora', {
      body: d.cuerpo || '',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: d.tag || undefined,
      data: { dia: d.dia || '' },
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const dia = (e.notification.data && e.notification.data.dia) || '';
  const url = new URL('./' + (dia ? '#calendario=' + dia : '#calendario'), self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
      for (const w of ws) {
        if ('focus' in w) {
          w.postMessage({ abrirDia: dia });
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
