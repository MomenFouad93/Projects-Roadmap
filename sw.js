/* Offline support: network first (so a new version shows as soon as it is published), cache when offline. */
var V="roadmap-v2";
var ASSETS=["./","index.html","css/app.css","css/ui.css","js/lib/pptxgen.bundle.js","js/icons.js","js/core.js","js/xlsx.js","js/store.js","js/views.js","js/editor.js","js/export.js","js/main.js","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/apple-touch-icon.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(ASSETS)}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(function(res){if(res&&res.ok){var c=res.clone();caches.open(V).then(function(cc){cc.put(r,c)})}return res}).catch(function(){return caches.match(r).then(function(m){return m||caches.match("index.html")})}))});
