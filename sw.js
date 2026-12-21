/* Offline Service Worker for Reference Reader.
   Caches only the empty app shell so it opens 100% offline from the home screen.
   Your imported library stays privately in IndexedDB on your device. */
var CACHE = "reference-reader-v1.0.1";
var FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./icon-180.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "skipWaiting") self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  /* Only remove older caches of this app. Other apps on the same web address
     (such as My Witnessing Notes) keep their own offline copies. */
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k.indexOf("reference-reader-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isAppPage(url) {
  var base = new URL("./", self.registration.scope).pathname;
  return url.pathname === base || url.pathname === base + "index.html";
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  var url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  var app = req.mode === "navigate" && isAppPage(url);
  var key = app ? "./index.html" : req;
  e.respondWith(
    caches.open(CACHE).then(function (c) {
      return c.match(key, { ignoreSearch: app }).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok && res.type === "basic") c.put(key, res.clone());
          return res;
        }).catch(function () {
          return Response.error();
        });
      });
    })
  );
});
