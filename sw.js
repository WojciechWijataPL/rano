// Dane zawsze z sieci (fallback: ostatnia kopia); powłoka z cache.
const C = 'rano-v8', SHELL = ['./', 'index.html', 'app.js', 'rano.css', 'wyglad/lekki.css', 'icon.svg', 'tv.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x))))));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(u.pathname, k)); } return r; }).catch(() => caches.match(u.pathname)));
});
