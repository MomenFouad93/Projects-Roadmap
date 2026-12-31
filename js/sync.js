/* Project Roadmap: two or more people saving into one shared master file.
   Before every save and every few seconds, the app reads the file. If someone else changed it, their changes are merged with yours record by record:
   what only they changed is taken, what only you changed is kept, and when you both changed the same field yours wins and is reported. */
(function(){
"use strict";
var PR=window.PR,num=PR.num,Y=PR.sync={};
var SET=["itemLabel","currency","style","autosaveSec","teams","companies","stages","fields","weekend","holidays","durUnit","autoLink","remindDays","siteWarn","siteViews"];
var PF=["name","company","site","owner","notes","updated","rag","ragNote","ragAt","kind","folder","highlights","size","program","rows"],PHF=["name","short","stage","crit","after","lag"];
var IF=["name","loc","vendor","budget","spent","lead","out","stopFrom","stopTo","notes","cf","stops"],TF=["s","e","status","pct","exec","co","teams","ref","notes","bs","be","link"];
function n(v){if(v==null)return null;if(typeof v==="string"){v=v.trim();return v===""?null:v}if(typeof v==="number")return isNaN(v)?null:v;if(typeof v==="boolean")return v;if(Array.isArray(v))return v.length?v.map(n):null;
  var o={},k=Object.keys(v).sort(),any=false;k.forEach(function(x){var y=n(v[x]);if(y!=null){o[x]=y;any=true}});return any?o:null}
function pick(o,F){var r={};F.forEach(function(k){r[k]=n(o[k])});return r}
function phx(ph){var r=pick(ph,PHF);if(!r.short)r.short=n(ph.name);if(!r.after)r.lag=0;return r}
function recF(g){return ["item","phase","notes"].concat(PR.REG[g].cols.filter(function(c){return !c.calc}).map(function(c){return c.k}))}
/* the whole database as flat records: key -> JSON text */
Y.flat=function(db){var o={},J=JSON.stringify;
  o.set=J(pick(db.settings,SET));o.PO=J(db.projects.map(function(p){return p.id}));
  db.projects.forEach(function(P){o["P:"+P.id]=J(pick(P,PF));o["PH:"+P.id]=J(P.phases.map(function(x){return x.id}));o["IO:"+P.id]=J(P.items.map(function(x){return x.id}));
    P.phases.forEach(function(ph){o["F:"+P.id+":"+ph.id]=J(phx(ph))});
    P.items.forEach(function(m){var r=pick(m,IF);r.proj=P.id;o["I:"+m.id]=J(r);m.ph.forEach(function(q,k){var ph=P.phases[k];if(!ph)return;var t=pick(q,TF);if(Object.keys(t).some(function(x){return t[x]!=null}))o["T:"+m.id+":"+ph.id]=J(t)})});
    PR.REGS.forEach(function(g){PR.list(P,g).forEach(function(r){var x=pick(r,recF(g));x.proj=P.id;o["R:"+g+":"+r.id]=J(x)})})});
  (db.assets||[]).forEach(function(a){o["A:"+a.id]=J(pick(a,["name","bld","line","code","notes","retire"]))});o.AO=J((db.assets||[]).map(function(a){return a.id}));
  (db.astops||[]).forEach(function(x){o["AS:"+x.id]=J(pick(x,["a","s","e","why"]))});
  (db.log||[]).forEach(function(e){o["L:"+e.id]=J({at:Math.floor(e.at/60000)*60000,by:n(e.by),proj:n(e.proj),what:n(e.what)})});
  return o};
function isOrder(k){return k==="PO"||k==="AO"||k.indexOf("PH:")===0||k.indexOf("IO:")===0}
/* lists (teams, holidays, saved views, linked machines): keep what either side added, drop what either side removed */
function ekey(x){return x&&typeof x==="object"?(x.id!=null?"i"+x.id:x.d!=null?"d"+x.d:x.name!=null?"n"+String(x.name).toLowerCase():JSON.stringify(x)):JSON.stringify(x)}
function setMerge(b,m,t){b=Array.isArray(b)?b:[];m=Array.isArray(m)?m:[];t=Array.isArray(t)?t:[];var bk=b.map(ekey),mk=m.map(ekey),tk=t.map(ekey),out=[],seen={};
  m.forEach(function(x,i){var k=mk[i];if(bk.indexOf(k)>=0&&tk.indexOf(k)<0)return;seen[k]=1;out.push(x)});
  t.forEach(function(x,i){var k=tk[i];if(seen[k])return;if(bk.indexOf(k)>=0&&mk.indexOf(k)<0)return;seen[k]=1;out.push(x)});return out.length?out:null}
/* the record a key belongs to */
function parentOf(k,rec){var p=k.split(":");if(p[0]==="T")return "I:"+p[1];if(p[0]==="I"||p[0]==="R")return rec&&rec.proj?"P:"+rec.proj:null;if(p[0]==="F")return "P:"+p[1];if(p[0]==="AS")return rec&&rec.a?"A:"+rec.a:null;return null}
function childrenOf(k,map){var p=k.split(":"),out=[];if(p[0]==="P"){var pid=p[1];Object.keys(map).forEach(function(x){if(x==="PH:"+pid||x==="IO:"+pid||x.indexOf("F:"+pid+":")===0)out.push(x);else if(/^(I|R):/.test(x)){try{if(JSON.parse(map[x]).proj===pid)out.push(x)}catch(e){}}})}
  if(p[0]==="I")Object.keys(map).forEach(function(x){if(x.indexOf("T:"+p[1]+":")===0)out.push(x)});
  if(p[0]==="A")Object.keys(map).forEach(function(x){if(x.indexOf("AS:")===0){try{if(JSON.parse(map[x]).a===p[1])out.push(x)}catch(e){}}});
  return out}
/* three-way merge of flat maps. base = the file as last read, mine = this screen, theirs = the file now */
Y.merge=function(B,M,T){var out={},clash=[],keys={},kept=[];[B,M,T].forEach(function(x){Object.keys(x).forEach(function(k){keys[k]=1})});
  Object.keys(keys).forEach(function(k){var b=B[k],m=M[k],t=T[k],r;
    if(m===t)r=m;else if(m===b)r=t;else if(t===b)r=m;
    else if(m==null||t==null){r=m==null?t:m;if(b!=null)kept.push(k)}          /* deleted on one side, edited on the other: keep the edit */
    else if(isOrder(k)){var a=JSON.parse(m),c=JSON.parse(t);c.forEach(function(id){if(a.indexOf(id)<0)a.push(id)});r=JSON.stringify(a)}
    else{var bo=b?JSON.parse(b):{},mo=JSON.parse(m),to=JSON.parse(t),ro={};Object.keys(Object.assign({},bo,mo,to)).forEach(function(f){var bf=JSON.stringify(bo[f]),mf=JSON.stringify(mo[f]),tf=JSON.stringify(to[f]);
        if(mf===tf||tf===bf)ro[f]=mo[f];else if(mf===bf)ro[f]=to[f];else if(Array.isArray(mo[f])||Array.isArray(to[f]))ro[f]=setMerge(bo[f],mo[f],to[f]);else{ro[f]=mo[f];clash.push({k:k,f:f})}});r=JSON.stringify(ro)}
    if(r!=null)out[k]=r});
  /* an edit wins over a delete: when something is kept because one person edited it, the record it belongs to comes back with everything under it */
  function restore(k,d){if(d>3)return;[B,M,T].forEach(function(S){childrenOf(k,S).forEach(function(c){if(out[c]==null&&S[c]!=null){out[c]=S[c];if(/^(I|P|A):/.test(c))restore(c,d+1)}})})}
  kept.forEach(function(k){if(/^(I|P|A):/.test(k)){restore(k,0);clash.push({k:k,f:"restored"})}});
  var guard=0,again=true;while(again&&guard++<6){again=false;Object.keys(out).forEach(function(k){var rec;try{rec=JSON.parse(out[k])}catch(e){return}var pk=parentOf(k,rec);if(!pk||out[pk]!=null)return;
    var src=M[pk]!=null?M:T[pk]!=null?T:B[pk]!=null?B:null;if(!src)return;out[pk]=src[pk];again=true;
    restore(pk,0);
    if(pk.indexOf("P:")===0){var ord=JSON.parse(out.PO||"[]");if(ord.indexOf(pk.slice(2))<0){ord.push(pk.slice(2));out.PO=JSON.stringify(ord)}}
    if(pk.indexOf("A:")===0){var ao=JSON.parse(out.AO||"[]");if(ao.indexOf(pk.slice(2))<0){ao.push(pk.slice(2));out.AO=JSON.stringify(ao)}}
    clash.push({k:pk,f:"restored"})})}
  return {map:out,clash:clash}};
/* flat records back into a database */
Y.unflat=function(o,like){var db={settings:Object.assign(PR.defaultSettings(),JSON.parse(o.set||"{}")),projects:[],log:[],assets:[],astops:[]},J=function(k){return o[k]?JSON.parse(o[k]):null};
  ["teams","companies","fields","weekend","holidays"].forEach(function(k){if(db.settings[k]==null)db.settings[k]=[]});
  var pids=J("PO")||[];Object.keys(o).forEach(function(k){if(k.indexOf("P:")===0&&pids.indexOf(k.slice(2))<0)pids.push(k.slice(2))});
  pids.forEach(function(pid){var pr=J("P:"+pid);if(!pr)return;var P={id:pid,phases:[],items:[],actions:[],docs:[],risks:[],changes:[],punch:[],log:[],files:[],meet:[]};PF.forEach(function(f){P[f]=pr[f]==null?(f==="rag"||f==="ragNote"?"":["updated","ragAt"].indexOf(f)>=0?null:""):pr[f]});
    var phs=J("PH:"+pid)||[];Object.keys(o).forEach(function(k){if(k.indexOf("F:"+pid+":")===0){var id=k.slice(pid.length+3);if(phs.indexOf(id)<0)phs.push(id)}});
    phs.forEach(function(id){var f=J("F:"+pid+":"+id);if(!f)return;P.phases.push({id:id,name:f.name||"Phase",short:f.short||f.name||"",stage:f.stage||"Other",crit:!!f.crit,after:f.after||"",lag:f.lag||0})});
    var ids=J("IO:"+pid)||[];Object.keys(o).forEach(function(k){if(k.indexOf("I:")===0){var x=JSON.parse(o[k]);if(x.proj===pid&&ids.indexOf(k.slice(2))<0)ids.push(k.slice(2))}});
    ids.forEach(function(id){var x=J("I:"+id);if(!x||x.proj!==pid)return;var m={id:id,cf:{}};IF.forEach(function(f){m[f]=x[f]==null?(f==="cf"?{}:["stopFrom","stopTo"].indexOf(f)>=0?null:""):x[f]});
      m.ph=P.phases.map(function(ph){var t=J("T:"+id+":"+ph.id),q=PR.blankPh();if(t)TF.forEach(function(f){if(t[f]!=null)q[f]=t[f]});q.teams=q.teams||[];return q});P.items.push(m)});
    db.projects.push(P)});
  var byId={};db.projects.forEach(function(P){byId[P.id]=P});
  var order=like?Y.recOrder(like):{};
  Object.keys(o).filter(function(k){return k.indexOf("R:")===0}).sort(function(a,b){var x=order[a],y=order[b];return (x==null?1e9:x)-(y==null?1e9:y)}).forEach(function(k){var g=k.split(":")[1],id=k.slice(g.length+3),x=JSON.parse(o[k]),P=byId[x.proj];if(!P||!PR.REG[g])return;
    var r={id:id};recF(g).forEach(function(f){var c=PR.REG[g].cols.filter(function(cc){return cc.k===f})[0];r[f]=x[f]==null?(c&&(c.t==="date"||c.t==="num")?null:""):x[f]});
    if(r.item&&!P.items.some(function(m){return m.id===r.item}))r.item="";if(r.phase&&!P.phases.some(function(p){return p.id===r.phase}))r.phase="";P[g].push(r)});
  Object.keys(o).filter(function(k){return k.indexOf("L:")===0}).forEach(function(k){var e=JSON.parse(o[k]);db.log.push({id:k.slice(2),at:e.at,by:e.by||"",proj:e.proj||"",what:e.what||""})});
  db.log.sort(function(a,b){return a.at-b.at});
  var ao=J("AO")||[];Object.keys(o).forEach(function(k){if(k.indexOf("A:")===0&&ao.indexOf(k.slice(2))<0)ao.push(k.slice(2))});
  ao.forEach(function(id){var x=J("A:"+id);if(!x)return;db.assets.push({id:id,name:x.name||"",bld:x.bld||"",line:x.line||"",code:x.code||"",notes:x.notes||"",retire:x.retire==null?null:x.retire})});
  var asd={};Object.keys(o).sort().forEach(function(k){if(k.indexOf("AS:")===0){var x=JSON.parse(o[k]),dk=x.a+"|"+x.s+"|"+x.e;if(asd[dk])return;asd[dk]=1;db.astops.push({id:k.slice(3),a:x.a,s:x.s,e:x.e,why:x.why||""})}});db.astops.sort(function(a,b){return a.s-b.s});
  PR.fixShape(db);return db};
Y.recOrder=function(db){var o={},i=0;db.projects.forEach(function(P){PR.REGS.forEach(function(g){PR.list(P,g).forEach(function(r){o["R:"+g+":"+r.id]=i++})})});return o};
Y.same=function(a,b){var ka=Object.keys(a),kb=Object.keys(b);if(ka.length!==kb.length)return false;for(var i=0;i<ka.length;i++)if(a[ka[i]]!==b[ka[i]])return false;return true};
Y.diff=function(a,b){var d=[];Object.keys(Object.assign({},a,b)).forEach(function(k){if(a[k]!==b[k])d.push(k)});return d};
/* a readable name for a clashing record */
Y.what=function(db,k){var p=k.split(":");try{if(p[0]==="I"){var x;db.projects.forEach(function(P){P.items.forEach(function(m){if(m.id===p[1])x=m.name})});return x||"an item"}
  if(p[0]==="T"){var y="";db.projects.forEach(function(P){P.items.forEach(function(m){if(m.id===p[1]){var j=PR.findPhase(P,p[2]);y=m.name+" · "+(j>=0?P.phases[j].name:"phase")}})});return y||"a phase"}
  if(p[0]==="R"){var z="";db.projects.forEach(function(P){var r=PR.findRec(P,p[1],p[2]);if(r)z=PR.REG[p[1]].one+" "+PR.recTitle(p[1],r)});return z||"a register entry"}
  if(p[0]==="A"){var an=(db.assets||[]).filter(function(x){return x.id===p[1]})[0];return "site machine "+(an?an.name:"")}
  if(p[0]==="P"){var w="";db.projects.forEach(function(P){if(P.id===p[1])w=P.name});return "project "+w}if(p[0]==="set")return "settings"}catch(e){}return k};

/* ---------- activity log ---------- */
var lastLog=null;
Y.log=function(what){var db=PR.db;if(!db||!what)return;var P=PR.P&&PR.P(),by=PR.me()||"Someone",now=Date.now(),proj=P&&PR.st.view!=="portfolio"?P.name:"";
  if(lastLog&&lastLog.what===what&&lastLog.proj===proj&&lastLog.by===by&&now-lastLog.at<120000&&db.log.indexOf(lastLog)>=0){lastLog.at=now;return}
  lastLog={id:PR.uid(),at:now,by:by,proj:proj,what:what};db.log.push(lastLog);if(db.log.length>500)db.log.splice(0,db.log.length-500)};
})();
