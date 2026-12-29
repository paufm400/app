// Guarda la carcasa para que la app abra aunque no haya conexión. Siempre intenta primero la red.
const CACHE = 'ent-carcasa-70';
const BASE = ['./', './index.html', './manifest.webmanifest', './icono-192.png', './icono-512.png', './icono-180.png', './tests.js', './entrenos.js', './diarios.js', './antropo.js', './lesion.js','./salud.js','./carga.js','./reloj.js','./tiempo.js','./camara.js','./informe.js', './crono.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // el almacén de Google no pasa por aquí
  // la página y sus módulos se piden siempre comprobando si hay algo nuevo (así un arreglo llega al momento y nunca se mezclan versiones)
  const pedir = e.request.mode === 'navigate' || /\.js$/.test(u.pathname) ? fetch(new Request(e.request.url, { cache: 'no-cache' })) : fetch(e.request);
  e.respondWith(pedir.then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
