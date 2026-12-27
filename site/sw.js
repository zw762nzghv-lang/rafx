const CACHE = 'rafx-v51';
// Şarkılar ayrı önbellekte: site sürümü değişince yeniden indirilmesin.
// Şarkı dosyaları değişirse bu adı artır.
const MUSIC_CACHE = 'rafx-music-v1';
const ASSETS = [
  './',
  './index.html',
  './game.html',
  './map.html',
  './settings.html',
  './profile.html',
  './achievements.html',
  './stats.html',
  './dist/style.min.css',
  './dist/game.bundle.min.js',
  './dist/core.bundle.min.js',
  './dist/settings.bundle.min.js',
  './ahsap/yatay.webp',
  './ahsap/dikey.webp',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/apple-touch-icon.png',
  './manifest.json',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE && k !== MUSIC_CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  // Sadece GET isteklerini önbellekle
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  // Şarkılar: ilk çalındığında tamamı bir kez indirilip saklanır, sonra (internetsiz de) buradan çalınır.
  // <audio> parça parça (Range) ister; parçayı saklanan dosyadan biz keseriz.
  if (url.pathname.includes('/sarki/')) {
    e.respondWith(serveMusic(e.request, url));
    return;
  }

  // Google Fonts: ağdan çek, önbelleğe kaydet (offline için)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match(e.request).then(cached => {
          if (cached) return cached;
          return fetch(e.request).then(response => {
            if (response.ok) cache.put(e.request, response.clone());
            return response;
          }).catch(() => cached || new Response('', { status: 503 }));
        })
      )
    );
    return;
  }

  // Sayfalar sorgu dizesiyle açılır (game.html?d=easy…): önbellekte sorgusuz kayıtla eşleşsin
  const isPage = e.request.mode === 'navigate';
  e.respondWith(
    caches.match(e.request, { ignoreSearch: isPage }).then(cached => cached || fetch(e.request))
  );
});

/* ── Şarkı: önbellekten (gerekirse ilk seferde indirerek) parça parça sun ── */
async function serveMusic(request, url) {
  const key = url.origin + url.pathname;          // sorgu/Range fark etmeksizin tek kayıt
  const cache = await caches.open(MUSIC_CACHE);
  let full = await cache.match(key);
  if (!full) {
    try {
      const res = await fetch(key, { cache: 'no-store' });   // Range'siz, tam dosya
      if (!res.ok || res.status !== 200) return res;
      await cache.put(key, res.clone());
      full = res;
    } catch (err) {
      return new Response('', { status: 503, statusText: 'Çevrimdışı' });
    }
  }
  const range = request.headers.get('range');
  const type = full.headers.get('content-type') || 'audio/mpeg';
  if (!range) {
    const blob = await full.blob();
    return new Response(blob, { status: 200, headers: { 'Content-Type': type, 'Content-Length': String(blob.size), 'Accept-Ranges': 'bytes' } });
  }
  const blob = await full.blob();
  const size = blob.size;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = m && m[1] !== '' ? parseInt(m[1], 10) : NaN;
  let end   = m && m[2] !== '' ? parseInt(m[2], 10) : NaN;
  if (isNaN(start)) { start = Math.max(0, size - (isNaN(end) ? size : end)); end = size - 1; }   // bytes=-N
  if (isNaN(end) || end >= size) end = size - 1;
  if (start >= size || start > end) {
    return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': type,
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

/* ── Sayfa isteğiyle verilen şarkıları önbelleğe al (zaten olanları atla) ── */
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'cache-music' || !Array.isArray(e.data.urls)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(MUSIC_CACHE);
    for (const u of e.data.urls) {
      const url = new URL(u);
      if (url.origin !== self.location.origin || !url.pathname.includes('/sarki/')) continue;
      const key = url.origin + url.pathname;
      if (await cache.match(key)) continue;
      try {
        const res = await fetch(key, { cache: 'no-store' });
        if (res.ok && res.status === 200) await cache.put(key, res);
      } catch (err) { break; }   // ağ yok: sonra tekrar denenir
    }
  })());
});
