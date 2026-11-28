const VERSION = "ss-v1";
const CORE = [
  "./", "index.html", "css/style.css", "css/live.css", "js/config.js", "js/app.js", "js/live.js", "js/chat.js",
  "manifest.webmanifest", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/img/hero.jpg"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.headers.has("range")) return;
  if (/script\.google(usercontent)?\.com|onesignal\.com|googleapis\.com\/drive|drive\.google\.com|lh3\.googleusercontent/.test(url.hostname + url.pathname)) return;
  if (url.pathname.endsWith("control.html") || url.pathname.includes("/push/onesignal/")) return;

  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === "opaque") c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;

  const html = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  const fresh = html || /\.(js|css|webmanifest)$/.test(url.pathname);
  if (fresh) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(html ? "index.html" : req, copy)); }
      return res;
    }).catch(() => caches.match(html ? "index.html" : req, { ignoreSearch: true })));
    return;
  }
  if (/\.(mp3|mp4|webm)$/.test(url.pathname)) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
