// Copia sin internet de la app "Reporte diario de obra".
// Si cambias index.html u otro archivo, sube también este archivo con un número de VERSION nuevo.
const VERSION = 'reporte-obra-v6';
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.json',
  './jspdf.umd.min.js',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Página: primero internet (para tener la versión más nueva), si no hay señal usa la copia guardada.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => { const copia = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copia)); return r; })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')).then(r => r || Response.error()))
    );
    return;
  }

  // Letras de Google: se guardan la primera vez que hay internet.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(r => {
        const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)); return r;
      }).catch(() => new Response('', { status: 503 })))
    );
    return;
  }

  // Resto de archivos propios: primero internet (siempre la versión nueva), si no hay señal usa la copia guardada.
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req).then(r => {
        if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
        return r;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || Response.error()))
    );
  }
});
