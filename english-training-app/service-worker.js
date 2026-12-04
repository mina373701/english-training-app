// service-worker.js
// 一度開いたあと、基本ファイルをブラウザに覚えさせるための簡単な設定です。
// なくてもアプリは動きますが、スマホで使う時に少し便利になります。


const CACHE_NAME = "star-english-trainer-rescue-v5";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key => key.startsWith("star-english-trainer"))
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request, { cache: "no-store" })
  );
});
