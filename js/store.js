/* Project Roadmap: saving. The master Excel file is the only store, and it can be shared (SharePoint or OneDrive folder synced on each computer).
   Before writing, the app reads the file; if someone else saved since, their changes are merged in first (see sync.js). A local draft protects against closing the tab by mistake. */
(function(){
"use strict";
var PR=window.PR,Y=PR.sync,ST=PR.store={fh:null,fileName:"",dirty:false,saving:false,lastSaved:null,needPerm:false,conflict:false,ver:0,sinceSave:0,hasDraft:false,
  BR:null,W:null,WM:"",PV:{},marks:[],readOnly:false,oldWriter:false,writeErr:"",readErr:0,lastBy:"",lastAt:null};
ST.fsa=!!(window.showSaveFilePicker&&window.showOpenFilePicker);
ST.onchange=function(){};
ST.onRemote=function(){return true};   /* set by main.js: puts a merged database on screen; returns false while the user is busy */
ST.busy=function(){return false};ST.busySince=0;
var kvdb=null;
function idb(){if(kvdb)return kvdb;kvdb=new Promise(function(res,rej){try{var q=indexedDB.open("project-roadmap-app",1);q.onupgradeneeded=function(){q.result.createObjectStore("kv")};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}}catch(e){rej(e)}});return kvdb}
function kv(mode,fn){return idb().then(function(d){return new Promise(function(res,rej){var t=d.transaction("kv",mode),s=t.objectStore("kv"),r=fn(s);t.oncomplete=function(){res(r&&r.result)};t.onerror=function(){rej(t.error)};t.onabort=function(){rej(t.error)}})})}
ST.kvGet=function(k){return kv("readonly",function(s){return s.get(k)}).catch(function(){return null})};
ST.kvSet=function(k,v){return kv("readwrite",function(s){return s.put(v,k)}).catch(function(){return null})};
ST.kvDel=function(k){return kv("readwrite",function(s){return s.delete(k)}).catch(function(){return null})};
function emit(){try{ST.onchange(ST.status())}catch(e){}}
ST.emit=emit;
function hhmm(t){var d=new Date(t);return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
PR.hhmm=hhmm;

ST.status=function(){
  if(ST.saving)return {kind:"saving",text:"Saving..."};
  if(ST.readOnly)return {kind:"conflict",text:"Read only: the file is from a newer version"};
  if(ST.oldWriter)return {kind:"conflict",text:"Saved by an older version of the app"};
  if(ST.needPerm)return {kind:"perm",text:"Reconnect to "+(ST.fileName||"the Excel file")};
  if(ST.writeErr)return {kind:"conflict",text:"Could not save, retrying"};
  if(ST.fh){return ST.dirty?{kind:"dirty",text:"Changes not saved yet"}:{kind:"saved",text:"Saved to "+ST.fileName+(ST.lastSaved?" at "+hhmm(ST.lastSaved):"")}}
  if(!ST.fsa)return ST.dirty?{kind:"dirty",text:"Changes not saved yet (this browser downloads the file)"}:{kind:ST.lastSaved?"saved":"nofile",text:ST.lastSaved?"Downloaded at "+hhmm(ST.lastSaved):"No master Excel file yet"};
  return ST.dirty?{kind:"nofile",text:"Not saved to a file yet. Press Save."}:{kind:"nofile",text:"No master Excel file yet"}};

/* called after every edit */
var draftTimer=null;
ST.touch=function(){ST.ver++;ST.dirty=true;ST.sinceSave=0;emit();clearTimeout(draftTimer);draftTimer=setTimeout(ST.saveDraft,700)};
ST.saveDraft=function(){try{return ST.kvSet("draft",{at:Date.now(),json:JSON.stringify(PR.db),dirty:ST.dirty,file:ST.fileName}).then(function(){ST.hasDraft=true})}catch(e){}};
function saveBases(){ST.kvSet("bases",{file:ST.fileName,BR:ST.BR,W:ST.W,WM:ST.WM,PV:ST.PV})}

async function perm(request){
  if(!ST.fh)return "none";if(!ST.fh.queryPermission)return "granted";var o={mode:"readwrite"};
  var p=await ST.fh.queryPermission(o);if(p==="granted")return p;if(request)p=await ST.fh.requestPermission(o);return p}
function download(blob,name){var url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},8000)}
PR.download=download;
function safeName(){return "Project_Roadmap_Master.xlsx"}
function changed(f){return ST.lastMod==null||f.lastModified!==ST.lastMod||f.size!==ST.lastSize}
function mark(f){ST.lastMod=f.lastModified;ST.lastSize=f.size}
function lastSaver(db){var l=db.log||[],e=l[l.length-1];ST.lastBy=e?e.by:"";ST.lastAt=e?e.at:null}

/* the base used for each record: what the file held when we last read or wrote it.
   If the file still holds the value from before our last write, our write was lost (for example a sync clash), so our change is kept. */
function effBase(T,marks){var BR=ST.BR||{},W=ST.W;if(!W)return BR;
  /* every save leaves its own mark in the file (Settings, saveMarks). A file that carries marks but not ours was written over our save. */
  /* our write carried new activity-log entries; if the file has none of them, our write never arrived (a sync clash), so our changes are still ours to keep.
     otherwise the other person saw our write, and anything they removed since was removed on purpose */
  var mine=Object.keys(W).filter(function(k){return k.indexOf("L:")===0&&!(k in BR)}),lost=ST.WM&&marks&&marks.length?marks.indexOf(ST.WM)<0:mine.length>0&&mine.every(function(k){return !(k in T)});
  if(!lost)return W;
  /* the file holds a value we had there earlier (the last read, or one of our own saves since): nobody else touched that record, only our newer save is missing */
  var b={},PV=ST.PV||{},z=function(x){return x==null?null:x};Object.keys(Object.assign({},BR,W,T)).forEach(function(k){var t=z(T[k]),v=t!==z(W[k])&&(t===z(BR[k])||(PV[k]||[]).indexOf(t)>=0)?t:z(W[k]);if(v!=null)b[k]=v});return b}
/* remember what our own earlier saves held, for each record the new save changes */
function keepOld(W2){var W=ST.W;if(!W)return;Object.keys(Object.assign({},W,W2)).forEach(function(k){if(W[k]===W2[k])return;var v=W[k]==null?null:W[k],a=ST.PV[k]||(ST.PV[k]=[]);if(a.indexOf(v)<0)a.push(v);if(a.length>30)a.shift()})}
/* merge the file's content into the screen. union:true when there is no shared history (merging another file by hand) */
ST.mergeIn=function(r,o){o=o||{};var T=Y.flat(r.db),M=Y.flat(PR.db),B=o.union?{}:effBase(T,r.marks),res=Y.merge(B,M,T);
  var db=Y.unflat(res.map,PR.db),theyChanged=Y.diff(B,T).length,same=Y.same(res.map,M);
  if(!o.union){ST.BR=T;ST.W=T;ST.WM="";ST.PV={};lastSaver(r.db);saveBases()}
  return {db:db,clash:res.clash,changed:!same,theyChanged:theyChanged,dirty:!Y.same(res.map,T),map:res.map}};
async function readNow(f){var r=await PR.xlsx.parse(await f.arrayBuffer());ST.marks=r.marks||[];return r}
/* is what lies in the file what we just wrote? (a colleague can save in the same second) */
async function sameBytes(f,blob){if(f.size!==blob.size)return false;var a=new Uint8Array(await f.arrayBuffer()),b=new Uint8Array(await blob.arrayBuffer());for(var i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}
/* check the file; if someone else changed it, merge. returns "same", "merged", "busy", "error", "newer" or "old" */
ST.pull=async function(f,interactive){
  var r;try{r=await readNow(f)}catch(e){ST.readErr++;ST.lastReadError=e;console.warn("read failed",e);if(ST.readErr>=3)emit();return "error"}ST.readErr=0;
  if(r.fv>PR.FORMAT){ST.readOnly=true;emit();return "newer"}ST.readOnly=false;
  if(r.format==="master"&&r.fv<2&&ST.BR&&ST.BR.set&&!ST.ignoreOld){ST.oldWriter=true;ST.oldFile=r;emit();return "old"}
  if(document.querySelector(".modal")){ST.why="dialog";return "busy"}
  if(!interactive&&ST.busy()){if(!ST.busySince)ST.busySince=Date.now();if(Date.now()-ST.busySince<60000)return "busy"}
  ST.busySince=0;var ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&ae.closest&&ae.closest("#main,#panel")){try{ae.blur()}catch(e){}}
  var m=ST.mergeIn(r);mark(f);ST.lastClash=m.clash;
  if(m.changed)ST.onRemote(m,r);
  ST.dirty=m.dirty;if(m.dirty)ST.sinceSave=Math.max(ST.sinceSave,0);
  emit();return "merged"};

/* write the master file. opts.interactive: allowed to open pickers and ask for permission (a user click) */
ST.save=async function(opts){
  opts=opts||{};if(ST.saving)return false;
  if(ST.readOnly){if(opts.interactive)throw new Error("This file was saved by a newer version of the app. Refresh the page (Ctrl+Shift+R) to update, then save.");return false}
  if(ST.oldWriter&&!opts.force){return false}
  try{
    PR.db.projects.forEach(function(p){if(!p.updated)p.updated=TODAY});
    ST.saving=true;emit();var fresh=false;
    if(ST.fsa){
      if(!ST.fh||opts.pick){
        if(!opts.interactive){ST.saving=false;emit();return false}
        var h=await window.showSaveFilePicker({suggestedName:ST.fileName||safeName(),types:[{description:"Excel workbook",accept:{"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[".xlsx"]}}]});
        ST.fh=h;ST.fileName=h.name;ST.needPerm=false;ST.conflict=false;ST.kvSet("fh",h);ST.lastMod=null;
        try{var fx=await h.getFile();if(fx.size>0){var rx=await readNow(fx);if(rx&&rx.format==="master"){ST.BR=null;ST.W=null;ST.joined=rx.db.projects.length;var mm=ST.mergeIn(rx,{union:true});PR.setDbKeep(mm.db);ST.BR=Y.flat(rx.db);ST.W=ST.BR;ST.WM="";ST.PV={}}}else fresh=true}catch(e){fresh=true}}
      else{var p=await perm(!!opts.interactive);if(p!=="granted"){ST.needPerm=true;ST.saving=false;emit();return false}
        var f0=await ST.fh.getFile();
        if(changed(f0)){ST.saving=false;var pr=await ST.pull(f0,!!opts.interactive);ST.saving=true;
          if(pr==="busy"||pr==="error"||pr==="newer"||pr==="old"){ST.saving=false;emit();if(opts.interactive&&pr==="error")throw new Error("The shared file could not be read just now (it may still be syncing). Try again in a moment.");if(opts.interactive&&pr==="busy")throw new Error("Close the open dialog first; a colleague saved meanwhile and their changes are merged before saving.");return false}}}
      var wm=PR.uid(),marks=(ST.marks||[]).concat(wm).slice(-200),ver=ST.ver,flatW=Y.flat(PR.db),blob=await PR.xlsx.write(PR.db,marks);
      try{var w=await ST.fh.createWritable();await w.write(blob);await w.close()}
      catch(e){if(e&&e.name==="AbortError")throw e;ST.writeErr=(e&&e.name==="NoModificationAllowedError"||/lock|in use|busy|modif/i.test(e&&e.message||""))?"The file is locked. If it is open in Excel on this computer, close it there.":(e&&e.message)||String(e);ST.saving=false;ST.sinceSave=0;emit();if(opts.interactive)throw new Error(ST.writeErr);return false}
      var f=await ST.fh.getFile();if(await sameBytes(f,blob).catch(function(){return true}))mark(f);else{ST.lastMod=null;ST.lastSize=null}/* someone wrote over it: the next check reads and merges it */ST.marks=marks;ST.fileName=ST.fh.name;ST.needPerm=false;ST.conflict=false;ST.writeErr="";
      keepOld(flatW);ST.W=flatW;ST.WM=wm;if(fresh||!ST.BR)ST.BR=ST.W;saveBases();lastSaver(PR.db)}
    else{if(!opts.interactive){ST.saving=false;emit();return false}var blob2=await PR.xlsx.write(PR.db);download(blob2,ST.fileName||safeName());ST.fileName=ST.fileName||safeName()}
    ST.saving=false;ST.lastSaved=Date.now();if(ver===undefined||ver===ST.ver){ST.dirty=false}ST.sinceSave=0;ST.saveDraft();emit();return true}
  catch(e){ST.saving=false;emit();if(e&&e.name==="AbortError")return false;ST.lastError=e;throw e}};

ST.openPicker=async function(){
  var hs=await window.showOpenFilePicker({types:[{description:"Excel workbook",accept:{"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[".xlsx",".xlsm"]}}],multiple:false});
  return ST.attach(hs[0])};
ST.attach=async function(h){var f=await h.getFile();ST.lastPicked=f;var r=await readNow(f);
  ST.fh=h;ST.fileName=h.name;mark(f);ST.needPerm=false;ST.conflict=false;ST.oldWriter=false;ST.readOnly=r.fv>PR.FORMAT;ST.writeErr="";ST.kvSet("fh",h);
  ST.BR=Y.flat(r.db);ST.W=ST.BR;ST.WM="";ST.PV={};saveBases();lastSaver(r.db);return r};
ST.readHandle=async function(){var f=await ST.fh.getFile(),r=await readNow(f);mark(f);ST.BR=Y.flat(r.db);ST.W=ST.BR;ST.WM="";ST.PV={};ST.oldWriter=false;ST.readOnly=r.fv>PR.FORMAT;saveBases();lastSaver(r.db);return r};
ST.detach=function(){ST.fh=null;ST.fileName="";ST.needPerm=false;ST.conflict=false;ST.oldWriter=false;ST.readOnly=false;ST.writeErr="";ST.BR=null;ST.W=null;ST.WM="";ST.PV={};ST.marks=[];ST.kvDel("fh");ST.kvDel("bases");emit()};

/* page start: bring back the last file (if the browser still allows it) and the local draft */
ST.init=async function(){
  var h=await ST.kvGet("fh"),d=await ST.kvGet("draft"),b=await ST.kvGet("bases");ST.hasDraft=!!d;var out={draft:d||null,handle:h||null,file:null};
  if(h&&ST.fsa){ST.fh=h;ST.fileName=h.name;if(b&&b.file===h.name){ST.BR=b.BR;ST.W=b.W;ST.WM=b.WM||"";ST.PV=b.PV||{}}
    try{var p=await perm(false);
      if(p==="granted"){var f=await h.getFile();out.file=await readNow(f);out.f=f}
      else ST.needPerm=true}catch(e){ST.fh=null;ST.fileName="";out.handle=null}}
  emit();return out};
ST.markFile=mark;
ST.reconnect=async function(){var p=await perm(true);if(p!=="granted")return null;ST.needPerm=false;var f=await ST.fh.getFile(),r=await readNow(f);emit();return {r:r,f:f}};

/* once a second: autosave when dirty; every 5 seconds look for changes saved by someone else */
var checking=false,tk=0;
ST.tick=async function(){
  ST.sinceSave++;tk++;var sec=Math.max(5,PR.db&&PR.db.settings.autosaveSec||20);
  if(ST.dirty&&!ST.saving&&!checking&&ST.sinceSave>=sec&&ST.fh&&!ST.needPerm&&!ST.readOnly&&!ST.oldWriter){try{await ST.save({})}catch(e){}}
  if(ST.fh&&!ST.needPerm&&!ST.saving&&!checking&&tk%5===0){checking=true;
    try{if(await perm(false)==="granted"){var f=await ST.fh.getFile();if(changed(f))await ST.pull(f,false)}}catch(e){}checking=false}};
setInterval(function(){ST.tick()},1000);
})();
