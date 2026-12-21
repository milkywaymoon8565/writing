/* 오프라인에서도 열리도록 앱 파일을 기기에 보관해요 */
const V = 'novelpad-v18';
const FILES = ['./', './index.html', './checker.js', './checker-worker.js', './hunspell.js', './ko.aff.txt', './ko.dic.txt', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // 앱 화면은 인터넷이 되면 새 것을 먼저 받고(3초 안에), 안 되면 기기에 보관한 것을 보여 줘요
    if (e.request.mode === 'navigate') {
      const net = fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put('./index.html', c)); } return r; });
      const late = new Promise(res => setTimeout(res, 3000));
      e.respondWith(Promise.race([net.catch(() => null), late]).then(r => r || caches.match('./index.html').then(hit => hit || net)));
      return;
    }
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(V + '-fonts').then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }))));
  }
});
