const CACHE = 'nibble-v1';

const ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/src/main.js',
  '/src/module/calculator.js',
  '/src/module/vlsm.js',
  '/src/module/overlap.js',
  '/src/module/ipv6.js',
  '/src/module/history.js',
  '/src/module/quiz.js',
  '/src/module/utils.js',
  'https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap',
];

// instala e cacheia todos os assets
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// limpa caches antigos ao ativar
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// cache-first: serve do cache, tenta rede se não encontrar
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        // cacheia recursos novos dinamicamente (só GET)
        if (e.request.method === 'GET' && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE).then(cache => cache.put(e.request, clone));
        }
        return response;
      }).catch(() => {
        // fallback offline para navegação
        if (e.request.mode === 'navigate') {
          return caches.match('/index.html');
        }
      });
    })
  );
});