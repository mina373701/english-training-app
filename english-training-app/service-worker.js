// service-worker.js
// 一度開いたあと、基本ファイルをブラウザに覚えさせるための簡単な設定です。
// なくてもアプリは動きますが、スマホで使う時に少し便利になります。

const CACHE_NAME = "star-english-trainer-v1";
const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./storage.js",
  "./app.js",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES))
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
