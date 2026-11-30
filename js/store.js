/* Project Roadmap: saving. The master Excel file is the only store. A local draft protects against closing the tab by mistake. */
(function(){
"use strict";
var PR=window.PR,ST=PR.store={fh:null,fileName:"",dirty:false,saving:false,lastSaved:null,needPerm:false,conflict:false,ver:0,sinceSave:0,hasDraft:false};
ST.fsa=!!(window.showSaveFilePicker&&window.showOpenFilePicker);
ST.onchange=function(){};
var kvdb=null;
function idb(){if(kvdb)return kvdb;kvdb=new Promise(function(res,rej){try{var q=indexedDB.open("project-roadmap-app",1);q.onupgradeneeded=function(){q.result.createObjectStore("kv")};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}}catch(e){rej(e)}});return kvdb}
function kv(mode,fn){return idb().then(function(d){return new Promise(function(res,rej){var t=d.transaction("kv",mode),s=t.objectStore("kv"),r=fn(s);t.oncomplete=function(){res(r&&r.result)};t.onerror=function(){rej(t.error)};t.onabort=function(){rej(t.error)}})})}
ST.kvGet=function(k){return kv("readonly",function(s){return s.get(k)}).catch(function(){return null})};
ST.kvSet=function(k,v){return kv("readwrite",function(s){return s.put(v,k)}).catch(function(){return null})};
ST.kvDel=function(k){return kv("readwrite",function(s){return s.delete(k)}).catch(function(){return null})};
function emit(){try{ST.onchange(ST.status())}catch(e){}}
function hhmm(t){var d=new Date(t);return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}

ST.status=function(){
  if(ST.saving)return {kind:"saving",text:"Saving..."};
  if(ST.conflict)return {kind:"conflict",text:"The Excel file changed outside the app"};
  if(ST.needPerm)return {kind:"perm",text:"Reconnect to "+(ST.fileName||"the Excel file")};
  if(ST.fh){return ST.dirty?{kind:"dirty",text:"Changes not saved yet"}:{kind:"saved",text:"Saved to "+ST.fileName+(ST.lastSaved?" at "+hhmm(ST.lastSaved):"")}}
  if(!ST.fsa)return ST.dirty?{kind:"dirty",text:"Changes not saved yet (this browser downloads the file)"}:{kind:ST.lastSaved?"saved":"nofile",text:ST.lastSaved?"Downloaded at "+hhmm(ST.lastSaved):"No master Excel file yet"};
  return ST.dirty?{kind:"nofile",text:"Not saved to a file yet. Press Save."}:{kind:"nofile",text:"No master Excel file yet"}};

/* called after every edit */
var draftTimer=null;
ST.touch=function(){ST.ver++;ST.dirty=true;ST.sinceSave=0;emit();clearTimeout(draftTimer);draftTimer=setTimeout(ST.saveDraft,700)};
ST.saveDraft=function(){try{return ST.kvSet("draft",{at:Date.now(),json:JSON.stringify(PR.db),dirty:ST.dirty}).then(function(){ST.hasDraft=true})}catch(e){}};

async function perm(request){
  if(!ST.fh)return "none";if(!ST.fh.queryPermission)return "granted";var o={mode:"readwrite"};
  var p=await ST.fh.queryPermission(o);if(p==="granted")return p;if(request)p=await ST.fh.requestPermission(o);return p}
function download(blob,name){var url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},8000)}
PR.download=download;
function safeName(){var n=(PR.db.projects[0]&&PR.db.projects.length===1?PR.db.projects[0].name:"Project_Roadmap").replace(/[^\w\- ]+/g,"").trim().replace(/\s+/g,"_");return (n||"Project_Roadmap")+"_Master.xlsx"}

/* write the master file. opts.interactive: allowed to open pickers and ask for permission (a user click) */
ST.save=async function(opts){
  opts=opts||{};if(ST.saving)return false;
  var ver=ST.ver;
  try{
    PR.db.projects.forEach(function(p){if(!p.updated)p.updated=TODAY});
    ST.saving=true;emit();var blob=await PR.xlsx.write(PR.db);
    if(ST.fsa){
      if(!ST.fh||opts.pick){
        if(!opts.interactive){ST.saving=false;emit();return false}
        var h=await window.showSaveFilePicker({suggestedName:ST.fileName||safeName(),types:[{description:"Excel workbook",accept:{"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[".xlsx"]}}]});
        ST.fh=h;ST.fileName=h.name;ST.needPerm=false;ST.conflict=false;ST.kvSet("fh",h)}
      else{var p=await perm(!!opts.interactive);if(p!=="granted"){ST.needPerm=true;ST.saving=false;emit();return false}
        if(!opts.force&&ST.lastMod){var f0=await ST.fh.getFile();if(f0.lastModified>ST.lastMod+1500){ST.conflict=true;ST.saving=false;emit();return false}}}
      var w=await ST.fh.createWritable();await w.write(blob);await w.close();
      var f=await ST.fh.getFile();ST.lastMod=f.lastModified;ST.fileName=ST.fh.name;ST.needPerm=false;ST.conflict=false}
    else{if(!opts.interactive){ST.saving=false;emit();return false}download(blob,ST.fileName||safeName());ST.fileName=ST.fileName||safeName()}
    ST.saving=false;ST.lastSaved=Date.now();if(ver===ST.ver){ST.dirty=false}ST.sinceSave=0;ST.saveDraft();emit();return true}
  catch(e){ST.saving=false;emit();if(e&&e.name==="AbortError")return false;ST.lastError=e;throw e}};

ST.openPicker=async function(){
  var hs=await window.showOpenFilePicker({types:[{description:"Excel workbook",accept:{"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[".xlsx",".xlsm"]}}],multiple:false});
  return ST.attach(hs[0])};
ST.attach=async function(h){var f=await h.getFile(),buf=await f.arrayBuffer(),r=await PR.xlsx.parse(buf);
  ST.fh=h;ST.fileName=h.name;ST.lastMod=f.lastModified;ST.needPerm=false;ST.conflict=false;ST.kvSet("fh",h);return r};
ST.readHandle=async function(){var f=await ST.fh.getFile(),buf=await f.arrayBuffer(),r=await PR.xlsx.parse(buf);ST.lastMod=f.lastModified;return r};
ST.detach=function(){ST.fh=null;ST.fileName="";ST.needPerm=false;ST.conflict=false;ST.kvDel("fh");emit()};

/* page start: bring back the last file (if the browser still allows it) or the local draft */
ST.init=async function(){
  var h=await ST.kvGet("fh"),d=await ST.kvGet("draft");ST.hasDraft=!!d;var out={draft:d||null,handle:h||null,file:null};
  if(h&&ST.fsa){ST.fh=h;ST.fileName=h.name;
    try{var p=await perm(false);
      if(p==="granted"){var r=await ST.readHandle();out.file=r}
      else ST.needPerm=true}catch(e){ST.fh=null;ST.fileName="";out.handle=null}}
  emit();return out};
ST.reconnect=async function(){var p=await perm(true);if(p!=="granted")return null;ST.needPerm=false;var r=await ST.readHandle();emit();return r};

/* once a second: autosave when dirty, and watch for the file being changed by someone else (Excel) */
var checking=false;
var tk=0;
ST.tick=async function(){
  ST.sinceSave++;tk++;var sec=Math.max(5,PR.db&&PR.db.settings.autosaveSec||20);
  if(ST.dirty&&!ST.saving&&!ST.conflict&&ST.sinceSave>=sec&&ST.fh&&!ST.needPerm){try{await ST.save({})}catch(e){}}
  if(ST.fh&&!ST.needPerm&&!ST.saving&&!checking&&tk%5===0){checking=true;
    try{if(await perm(false)==="granted"){var f=await ST.fh.getFile();if(ST.lastMod&&f.lastModified>ST.lastMod+1500){ST.conflict=true;emit()}}}catch(e){}checking=false}};
setInterval(function(){ST.tick()},1000);
})();
