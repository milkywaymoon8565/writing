/* 오프라인에서도 열리도록 앱 파일을 기기에 보관해요 */
const V = 'novelpad-v13';
const FILES = ['./', './index.html', './checker.js', './checker-worker.js', './hunspell.js', './ko.aff.txt', './ko.dic.txt', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // 앱 화면은 기기에 보관한 것을 바로 보여 주고, 뒤에서 새 버전을 받아 다음에 열 때 써요
    if (e.request.mode === 'navigate') {
      const net = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put('./index.html', c)); } return r; });
      e.respondWith(caches.match('./index.html').then(hit => { if (hit) { e.waitUntil(net.catch(() => { })); return hit; } return net; }));
      return;
    }
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(V + '-fonts').then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }))));
  }
});
