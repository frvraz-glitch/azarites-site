// AZR Coach service worker: the app works offline; the Bible and fonts are cached on first use.
const VERSION = 'azr-coach-v1.21.2';
const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/app.css",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "img/azarites-mark.png",
  "img/azarites-wordmark.svg",
  "js/ambient.js",
  "js/depth.js",
  "js/library.js",
  "js/modules.js",
  "js/ringtimer.js",
  "js/views/modules.js",
  "js/wall.js",
  "js/ai.js",
  "js/app.js",
  "js/bible.js",
  "js/cloud.js",
  "js/connect.js",
  "js/keys.js",
  "js/nexus-coach.js",
  "js/nexus.js",
  "js/progress.js",
  "js/rhythm.js",
  "js/views/speak.js",
  "js/views/writeword.js",
  "js/store.js",
  "js/timer.js",
  "js/ui.js",
  "js/data/body.js",
  "js/data/faith.js",
  "js/data/field.js",
  "js/data/growth.js",
  "js/data/life.js",
  "js/data/programme.js",
  "js/data/refs.js",
  "js/data/stones.js",
  "js/data/truth.js",
  "js/data/vision.js",
  "js/views/audit.js",
  "js/views/checkin.js",
  "js/views/coach.js",
  "js/views/connect.js",
  "js/views/evening.js",
  "js/views/faith.js",
  "js/views/faithroom.js",
  "js/views/family.js",
  "js/views/feedback.js",
  "js/views/field.js",
  "js/views/firstweek.js",
  "js/views/rites30.js",
  "js/views/profess.js",
  "js/views/reset.js",
  "js/data/profess.js",
  "js/data/rites30.js",
  "js/views/fitness.js",
  "js/views/frame.js",
  "js/views/growth.js",
  "js/views/guided.js",
  "js/views/home.js",
  "js/views/journey.js",
  "js/views/me.js",
  "js/views/sabbath.js",
  "js/views/temple.js",
  "js/views/welcome.js",
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'azr-coach-runtime').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(url.hostname) || /data\/(kjv|bsb)\.json$/.test(url.pathname)) {
    e.respondWith(caches.open('azr-coach-runtime').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
  }
});
