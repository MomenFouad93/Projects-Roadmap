/* Project Roadmap: keeps every open or installed copy on the newest version.
   BUILD must equal "version" in version.json and the version in sw.js (tools/bump.js sets all three). */
(function(){
"use strict";
var BUILD="2026.12.30.1";
var PR=window.PR=window.PR||{};PR.build=BUILD;
var KEY="pr-next-update-tries",last=Date.now(),pending=null,reg=null,bar=null,hadCtrl=false,reloading=false;
["pointerdown","keydown","wheel","touchstart"].forEach(function(t){addEventListener(t,function(){last=Date.now()},{passive:true,capture:true})});
/* idle = nothing would be lost or interrupted by a reload */
function idle(){
  var a=document.activeElement,typing=a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable);
  if(typing)return false;if(document.querySelector(".modal"))return false;
  var pb=document.getElementById("presentBox");if(pb&&pb.classList.contains("on"))return false;
  var pn=document.getElementById("panel");if(pn&&pn.classList.contains("on"))return false;
  if(PR.dragging)return false;if(PR.store&&PR.store.saving)return false;
  return Date.now()-last>8000||document.visibilityState!=="visible"};
/* at most 2 automatic reloads per new version in one tab session, so a stale server copy can never loop */
function tries(v){try{var o=JSON.parse(sessionStorage.getItem(KEY)||"{}");return o[v]||0}catch(e){return 0}}
function addTry(v){try{var o=JSON.parse(sessionStorage.getItem(KEY)||"{}");o[v]=(o[v]||0)+1;sessionStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
function reloadNow(){if(reloading)return;reloading=true;PR._updating=true;
  var go=function(){location.reload()};
  try{var p=PR.store&&PR.store.dirty&&PR.store.saveDraft&&PR.store.saveDraft();if(p&&p.then){p.then(go,go);setTimeout(go,1500);return}}catch(e){}go()}
function showBar(){
  if(!bar){bar=document.createElement("div");bar.className="updbar";bar.setAttribute("role","status");
    bar.innerHTML='<span>A new version is ready.</span><button type="button" class="ub-go">Update now</button><button type="button" class="ub-x" aria-label="Later">Later</button>';
    bar.addEventListener("click",function(e){if(e.target.classList.contains("ub-go")){if(pending)addTry(pending);reloadNow()}else if(e.target.classList.contains("ub-x")){bar.hidden=true}});
    document.body.appendChild(bar)}
  bar.hidden=false}
function apply(){if(!pending||reloading)return;
  if(idle()&&tries(pending)<2){addTry(pending);reloadNow()}else showBar()}
PR.checkUpdate=function(){
  return fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j||!j.version||j.version===BUILD)return false;pending=j.version;
    var done=false,fin=function(){if(!done){done=true;apply()}};
    if(reg){try{reg.update().then(function(){var w=reg.installing||reg.waiting;if(!w)return fin();w.addEventListener("statechange",function(){if(w.state==="activated")fin()});setTimeout(fin,6000)},fin)}catch(e){fin()}}else fin();
    return true}).catch(function(){return false})};
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")PR.checkUpdate()});
addEventListener("focus",function(){PR.checkUpdate()});
setInterval(function(){PR.checkUpdate()},20*60*1000);
/* an update bar that is waiting becomes an automatic reload once the user is idle */
setInterval(function(){if(pending&&!reloading&&bar&&!bar.hidden&&idle()&&tries(pending)<2&&document.visibilityState==="visible"&&Date.now()-last>60000){addTry(pending);reloadNow()}},15000);
function label(){var e=document.getElementById("verLbl");if(e)e.textContent="Version "+BUILD}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",label);else label();
PR.registerSW=function(){
  if(!("serviceWorker" in navigator)||!(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){PR.checkUpdate();return}
  /* the main app's worker also covers the folders under it: being controlled by that one is still a first visit here */
  var ctl=navigator.serviceWorker.controller;hadCtrl=!!ctl&&ctl.scriptURL===new URL("sw.js",location.href).href;
  navigator.serviceWorker.addEventListener("controllerchange",function(){
    if(!hadCtrl){hadCtrl=true;return}/* first install: nothing old on screen */
    if(reloading)return;var v=pending||"sw";if(idle()&&tries(v)<2){addTry(v);reloadNow()}else{pending=pending||v;showBar()}});
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(r){reg=r;PR.checkUpdate()}).catch(function(){PR.checkUpdate()})};
})();
