/* Project Roadmap service worker. Code and data: network first (always the newest version when online), cache only when offline.
   Icons: cache first. VERSION must equal version.json and BUILD in js/update.js (tools/bump.js sets all three). */
var VERSION="2026.12.31.1";
var V="roadmap-v"+VERSION;
var ASSETS=["./","index.html","css/app.css","css/ui.css","css/shell.css","js/lib/pptxgen.bundle.js","js/icons.js","js/sched.js","js/reg.js","js/sync.js","js/site.js","js/alerts.js","js/docs.js","js/planimp.js","js/meeting.js","js/show.js","js/lib/pdf.min.js","js/lib/pdf.worker.min.js","js/core.js","js/i18n-zh.js","js/i18n.js","js/update.js","js/suite.js","suite-bar.js","js/xlsx.js","js/store.js","js/views.js","js/kind.js","js/editor.js","js/export.js","js/shell.js","js/main.js","manifest.webmanifest","version.json","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/apple-touch-icon.png"];
var SCOPE=new URL(self.registration.scope).pathname;
self.addEventListener("install",function(e){e.waitUntil(caches.open(V).then(function(c){return Promise.all(ASSETS.map(function(u){return fetch(new Request(u,{cache:"reload"})).then(function(r){if(r.ok)return c.put(u==="./"?"index.html":u,r)})}))}).then(function(){return self.skipWaiting()}))});
/* delete only this app's old caches (the team version under team/ keeps its own) */
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V&&k.indexOf("roadmap-v")===0}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var r=e.request;if(r.method!=="GET")return;var u=new URL(r.url);if(u.origin!==location.origin)return;
  if(/^(team|ai|next)\//.test(u.pathname.slice(SCOPE.length)))return;/* the other versions have their own service workers and must not land in this cache */
  var nav=r.mode==="navigate",key=nav?"index.html":u.pathname.slice(SCOPE.length)||"index.html";
  if(/\.(png|svg|ico|woff2?)$/i.test(u.pathname)){e.respondWith(caches.match(key,{ignoreSearch:true}).then(function(m){return m||fetch(r)}));return}
  e.respondWith(fetch(r,{cache:"no-store"}).then(function(res){if(res&&res.ok&&!u.search){var c=res.clone();caches.open(V).then(function(cc){cc.put(key,c)})}return res})
    .catch(function(){return caches.match(key,{ignoreSearch:true}).then(function(m){return m||(nav?caches.match("index.html"):Response.error())})}))});
self.addEventListener("notificationclick",function(e){e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){for(var i=0;i<cs.length;i++){if("focus" in cs[i])return cs[i].focus()}if(self.clients.openWindow)return self.clients.openWindow("./")}))});
