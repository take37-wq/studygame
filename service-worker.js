const CACHE = 'study-quest-v2';
const FILES = ['./','index.html','manifest.json','css/style.css',...['main','storage','player','timer','quest','game','extra'].map(f => `js/${f}.js`),...['icon-192','icon-512','icon-maskable-512','apple-touch-icon'].map(f => `assets/icons/${f}.png`)];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('study-quest-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', e => e.data === 'skip' && skipWaiting());
addEventListener('fetch', e => e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
