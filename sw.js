/* MarkGoong 오프라인 지원
   - 앱 파일(같은 사이트)만 다룸: 인터넷이 되면 항상 최신을 받고, 끊기면 저장해 둔 것을 씀
   - GitHub API(즐겨찾기 데이터)와 썸네일 이미지는 건드리지 않음 */
const CACHE = "mg-v2";
const SHELL = ["MarkGoong.html", "vault.json", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((r) => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === "navigate" ? caches.match("MarkGoong.html") : Response.error())))
  );
});
