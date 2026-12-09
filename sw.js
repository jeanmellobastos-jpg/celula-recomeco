// Mantém o app funcionando sem internet. Ao mudar o app, aumente a versão.
const CACHE = 'recomeco-v6';
const FILES = ['./', 'index.html', 'membros.html', 'app.css', 'biblia.js', 'relatorio.js', 'fb.js', 'lider-dev.js', 'membros.js', 'manifest.json', 'manifest-membros.json', 'icons/icon-192.png', 'icons/icon-256.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // rede primeiro (pega atualizações), cache se estiver sem internet
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match(e.request.mode === 'navigate' && e.request.url.includes('membros') ? 'membros.html' : 'index.html'))));
});
