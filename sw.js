/* Mode hors ligne : réseau d'abord, copie locale si le réseau manque. Rien n'est envoyé nulle part. */
var V = "minuteur-v39";
var BASE = ["/", "/chronometre/", "/horloge/", "/compte-a-rebours/", "/suivi/", "/assets/app.js", "/assets/todo.js", "/assets/app.css", "/assets/pages.css", "/assets/suivi.js", "/pause-concentration/", "/assets/regard.js", "/assets/regard.css", "/temps-ecoule/", "/assets/flip-digits-bold.woff", "/assets/enluminure.woff", "/assets/favicon.svg"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return Promise.all(BASE.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.indexOf("/embed/") === 0) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); }
    return res;
  }).catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match("/"); }); }));
});
