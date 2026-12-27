// Guarda la app para abrirla sin internet. Con internet, siempre la última versión. El detector (pesa unos 43 MB) se guarda la primera vez que se usa.
const C = 'salto-0.4.2', D = 'salto-detector-1', F = ['./', 'estilo.css', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'camara.js?v=0.4.2', 'tec_motor.js?v=0.4.2', 'pas_video.js?v=0.4.2', 'pas_modelo.js?v=0.4.2', 'motor.js?v=0.4.2', 'suelo.js?v=0.4.2', 'mira.js?v=0.4.2', 'enlace.js?v=0.4.2', 'informe.js?v=0.4.2', 'app.js?v=0.4.2', 'largo.js?v=0.4.2', 'repasa.js?v=0.4.2', 'informe/jspdf.umd.min.js', 'informe/barlow-r.ttf', 'informe/barlow-s.ttf', 'informe/barlow-b.ttf', 'informe/barlow-c.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('salto-') && x !== C && x !== D).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/pasos\/[\w.-]+$/.test(u.pathname) && !/modelo\.json$/.test(u.pathname)) { e.respondWith(caches.open(D).then(k => k.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => { if (n.ok) k.put(e.request, n.clone()).catch(() => {}); return n; })))); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)).catch(() => {}); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
