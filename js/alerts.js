/* Project Roadmap: due and overdue alerts (bell with count, list opens from the bell only, desktop notifications), search, project status dialog, sharing dialog. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,st=PR.st,ST=PR.store;
var KIND={actions:"Action",docs:"Document",risks:"Risk review",changes:"Change control",punch:"Punch item",log:"Follow-up",files:"File",meet:"Meeting",phase:"Phase",gate:"Warning"};

/* ---------- what is due ---------- */
PR.dueItems=function(o){o=o||{};var db=PR.db,days=o.days!=null?o.days:(db.settings.remindDays||0),lim=TODAY+days,out=[];if(!db)return out;
  db.projects.forEach(function(P){
    PR.REGS.forEach(function(g){PR.list(P,g).forEach(function(r){if(PR.isClosed(g,r))return;var e=PR.effDue(P,g,r);if(e.d==null||e.d>lim)return;var it=r.item&&PR.findItem(P,r.item),k=r.phase?PR.findPhase(P,r.phase):-1;
      out.push({key:g+":"+r.id,kind:g,P:P,title:PR.recTitle(g,r),sub:[it?it.name:"",k>=0?P.phases[k].short||P.phases[k].name:""].filter(Boolean).join(" · "),d:e.d,over:e.d<TODAY,owner:r.owner||"",nav:{proj:P.id,view:g,hl:r.id}})})});
    P.items.forEach(function(m){m.ph.forEach(function(p,k){if(!num(p.s)||!PR.isLate(p))return;var ns=/^not started$/i.test(p.status||"")||(!p.status&&p.s<TODAY&&p.e>=TODAY),d=ns&&p.e>=TODAY?p.s:p.e;
      out.push({key:"ph:"+m.id+":"+P.phases[k].id,kind:"phase",P:P,title:m.name+" · "+P.phases[k].name,sub:/^delayed$/i.test(p.status||"")&&p.e>=TODAY?"marked as delayed":d===p.s?"should have started":"should have finished",d:d,over:true,owner:[p.exec,p.co].filter(Boolean).join(", "),nav:{proj:P.id,m:m.id,p:k}})})});
    if(o.warn)PR.gateIssues(P).forEach(function(g){out.push({key:"g:"+g.m.id+":"+g.k+":"+g.kind,kind:"gate",P:P,title:g.m.name,sub:g.text,d:null,over:false,warn:true,owner:"",nav:{proj:P.id,m:g.m.id,p:g.k}})})});
  if(o.mine)out=out.filter(function(x){return PR.isMine(x.owner)});
  out.sort(function(a,b){return (a.d==null?9e9:a.d)-(b.d==null?9e9:b.d)});return out};
PR.dueLi=function(x){var n=x.d==null?"":x.d<TODAY?(TODAY-x.d)+" day"+(TODAY-x.d===1?"":"s")+" late":x.d===TODAY?"today":"in "+(x.d-TODAY)+" day"+(x.d-TODAY===1?"":"s");
  return '<li tabindex="0" data-nav="'+esc(JSON.stringify(x.nav))+'"><span class="d'+(x.over?" red":"")+'">'+(x.d!=null?PR.fmt(x.d):"!")+'</span><span><span class="k k-'+x.kind+'">'+KIND[x.kind]+'</span> <b>'+esc(x.title)+'</b> <span class="sub">'+esc([x.sub,x.P.name,x.owner].filter(Boolean).join(" · "))+'</span></span><span class="w'+(x.over?" red":"")+'">'+n+'</span></li>'};
PR.go=function(nav){if(!nav)return;window.scrollTo(0,0);if(nav.site){st.view="portfolio";st.pview="site";PR.closePanel();PR.renderAll();PR.assetDialog(nav.site);return}if(nav.proj){st.projId=nav.proj}if(nav.view){st.view=nav.view==="home"?PR.next.homeView(PR.findProject(nav.proj)):nav.view;st.hl=nav.hl||null;st.rf={status:"all",item:"",mine:false,q:""};PR.closePanel();PR.renderAll();return}
  if(st.view==="portfolio"||PR.isReg(st.view))st.view="gantt";PR.renderAll();if(nav.m)PR.openPanel(nav.m,nav.p)};

/* ---------- bell ---------- */
PR.paintBell=function(){var b=$("#bellBtn");if(!b||!PR.db)return;var l=PR.dueItems(),od=l.filter(function(x){return x.over}).length;
  b.innerHTML=PR.icon("bell")+(l.length?'<i class="bd'+(od?" od":"")+'">'+(od||l.length)+'</i>':"");b.title=od?od+" overdue, "+(l.length-od)+" due soon":l.length?l.length+" due soon":"Nothing due"};
PR.alertsDialog=function(){var mine=false;
  function body(){var l=PR.dueItems({warn:true,mine:mine}),od=l.filter(function(x){return x.over}),soon=l.filter(function(x){return !x.over&&!x.warn}),w=l.filter(function(x){return x.warn});
    var sec=function(t,a,cls){return a.length?'<h3 class="'+(cls||"")+'">'+t+' ('+a.length+')</h3><ul class="alist">'+a.slice(0,60).map(PR.dueLi).join("")+'</ul>'+(a.length>60?'<p class="sub">And '+(a.length-60)+' more. Use the registers\' Overdue filter to see them all.</p>':""):""};
    return '<div class="atop"><label class="chk"><input type="checkbox" id="alMine"'+(mine?" checked":"")+'> Only mine'+(PR.me()?" ("+esc(PR.me())+")":"")+'</label>'+(("Notification" in window)&&Notification.permission!=="granted"?'<button class="tb" id="alNotif">Turn on desktop notifications</button>':"")+'</div>'+
      (l.length?sec("Overdue",od,"red")+sec("Due in the next "+PR.db.settings.remindDays+" days",soon)+sec("Warnings",w):'<p class="empty">Nothing is overdue or due soon'+(mine?" for you":"")+'.</p>')+
      '<p class="sub">Covers actions, documents, change controls, risk reviews and late phases in every project. Desktop notifications appear only while this app is open in a tab or installed window.</p>'}
  var md=PR.modal({title:"Due and overdue",wide:true,noFocus:true,body:body(),buttons:[{label:"Snooze until tomorrow",onClick:function(){try{localStorage.setItem("prn-snooze",String(TODAY))}catch(e){}}},{label:"Close",kind:"pri"}]});
  md.body.addEventListener("change",function(e){if(e.target.id==="alMine"){mine=e.target.checked;md.body.innerHTML=body()}});
  md.body.addEventListener("click",function(e){var li=e.target.closest("[data-nav]");if(li){md.close();PR.go(JSON.parse(li.dataset.nav));return}
    if(e.target.id==="alNotif"){Notification.requestPermission().then(function(p){if(p==="granted"){PR.toast("Desktop notifications are on.");notify(true)}else PR.toast("Notifications were not allowed. You can allow them from the lock icon next to the address.","err");md.body.innerHTML=body()})}});
  md.body.addEventListener("keydown",function(e){if(e.key==="Enter"){var li=e.target.closest("[data-nav]");if(li){md.close();PR.go(JSON.parse(li.dataset.nav))}}})};
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function notify(force){if(!("Notification" in window)||Notification.permission!=="granted")return;var l=PR.dueItems().filter(function(x){return x.over}),seen={};try{seen=JSON.parse(lsGet("prn-notified")||"{}")}catch(e){}
  if(seen.day!==TODAY)seen={day:TODAY,keys:[]};var fresh=l.filter(function(x){return seen.keys.indexOf(x.key)<0});if(!fresh.length&&!force)return;if(!l.length)return;
  var title=l.length+" overdue item"+(l.length>1?"s":"")+" in Project Roadmap",body=fresh.concat(l).slice(0,3).map(function(x){return KIND[x.kind]+": "+x.title+(x.sub?" ("+x.sub+")":"")}).join("\n");
  seen.keys=l.map(function(x){return x.key});lsSet("prn-notified",JSON.stringify(seen));
  var opt={body:body,tag:"roadmap-due",icon:"icons/icon-192.png",badge:"icons/icon-192.png",renotify:true};
  if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(function(r){r.showNotification(title,opt)}).catch(function(){try{new Notification(title,opt)}catch(e){}});else{try{new Notification(title,opt)}catch(e){}}}
/* on load: open the list once a day when something is overdue. later: a toast and a desktop notification when something new becomes overdue */
var lastOver=null;
PR.checkAlerts=function(onLoad){if(!PR.db||!PR.db.projects.length)return;PR.paintBell();var od=PR.dueItems().filter(function(x){return x.over}),keys=od.map(function(x){return x.key});
  if(onLoad){notify(false)}/* never opens a window by itself; the bell badge shows the count */
  else if(lastOver){var nw=keys.filter(function(k){return lastOver.indexOf(k)<0});if(nw.length){PR.toast(nw.length+" more item"+(nw.length>1?"s are":" is")+" now overdue. Open the bell to see "+(nw.length>1?"them":"it")+".","err");notify(false)}}
  lastOver=keys};
setInterval(function(){var old=TODAY;PR.refreshToday();if(old!==TODAY&&PR.db)PR.renderAll();PR.checkAlerts(false)},10*60*1000);

/* ---------- search ---------- */
function index(){var out=[],db=PR.db;(db.assets||[]).forEach(function(a){out.push({t:a.name,s:"Site machine · "+[a.bld,a.line].filter(Boolean).join(" / "),x:a.code+" "+a.notes,nav:{site:a.id}})});db.projects.forEach(function(P){out.push({t:P.name,s:"Project",nav:{proj:P.id,view:"home"}});
  P.items.forEach(function(m){out.push({t:m.name,s:PR.db.settings.itemLabel+" · "+P.name+(m.vendor?" · "+m.vendor:""),x:[m.loc,m.vendor,m.notes].join(" "),nav:{proj:P.id,m:m.id,p:null}});
    m.ph.forEach(function(p,k){if(num(p.s)||p.ref||p.notes)out.push({t:m.name+" · "+P.phases[k].name,s:"Phase · "+P.name+(num(p.s)?" · "+PR.fmt(p.s)+" to "+PR.fmtY(p.e):""),x:[p.ref,p.notes,p.co,p.exec].join(" "),nav:{proj:P.id,m:m.id,p:k}})})});
  PR.REGS.forEach(function(g){PR.list(P,g).forEach(function(r){out.push({t:PR.recTitle(g,r),s:KIND[g]+" · "+P.name+" · "+r.status,x:PR.REG[g].cols.map(function(c){return r[c.k]}).concat([r.notes]).join(" "),nav:{proj:P.id,view:g,hl:r.id}})})})});return out}
var qsel=0,qres=[];
function runSearch(){var q=$("#q").value.trim().toLowerCase(),box=$("#qres");if(!q||!PR.db){box.hidden=true;qres=[];return}var w=q.split(/\s+/);
  qres=index().filter(function(e){var hay=(e.t+" "+e.s+" "+(e.x||"")).toLowerCase();return w.every(function(x){return hay.indexOf(x)>=0})}).sort(function(a,b){return (b.t.toLowerCase().indexOf(q)===0)-(a.t.toLowerCase().indexOf(q)===0)}).slice(0,15);qsel=0;
  box.innerHTML=qres.length?qres.map(function(e,i){return '<button class="qr'+(i===qsel?" on":"")+'" data-qi="'+i+'"><b>'+esc(e.t)+'</b><span>'+esc(e.s)+'</span></button>'}).join(""):'<p class="empty">No match.</p>';box.hidden=false}
function pickRes(i){var e=qres[i];if(!e)return;$("#q").value="";$("#qres").hidden=true;$("#q").blur();PR.go(e.nav)}
document.addEventListener("input",function(e){if(e.target.id==="q")runSearch()});
document.addEventListener("keydown",function(e){
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&$("#q")){e.preventDefault();$("#q").focus();$("#q").select();return}
  if(e.target.id!=="q")return;var bs=$$("#qres .qr");
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!bs.length)return;qsel=(qsel+(e.key==="ArrowDown"?1:bs.length-1))%bs.length;bs.forEach(function(b,i){b.classList.toggle("on",i===qsel)})}
  else if(e.key==="Enter"){e.preventDefault();pickRes(qsel)}else if(e.key==="Escape"){e.stopPropagation();$("#q").value="";$("#qres").hidden=true;$("#q").blur()}},true);
document.addEventListener("mousedown",function(e){var b=e.target.closest&&e.target.closest("#qres .qr");if(b){e.preventDefault();pickRes(+b.dataset.qi);return}if(!e.target.closest||!e.target.closest(".search"))$("#qres")&&($("#qres").hidden=true)});

/* ---------- project status (RAG) ---------- */
PR.ragDialog=function(P){var a=PR.ragAuto(P);
  PR.modal({title:"Project status: "+P.name,body:'<p class="sub">Automatic check now says <b>'+esc({ok:"On track",risk:"At risk",late:"Off track",none:"Not scheduled"}[a.k])+'</b>'+(a.why.length?': '+esc(a.why.join("; ")):"")+'.</p><div class="fgrid">'+
    '<label class="fl wide"><span>Status</span><select data-k="rag">'+[["","Automatic (from the plan and registers)"],["G","Green: on track"],["A","Amber: at risk"],["R","Red: off track"]].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===(P.rag||"")?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select></label>'+
    '<label class="fl wide"><span>Status comment (shown under the project title, on the portfolio and in exports)</span><textarea data-k="ragNote" rows="3" placeholder="For example: FAT moved two weeks, vendor confirmed new date">'+esc(P.ragNote||"")+'</textarea></label></div>',
    buttons:[{label:"Cancel"},{label:"Save",kind:"pri",onClick:function(m){P.rag=$('[data-k="rag"]',m.body).value;P.ragNote=$('[data-k="ragNote"]',m.body).value.trim();P.ragAt=TODAY;PR.changed("Project status")}}]})};

/* ---------- your name and sharing ---------- */
PR.askName=function(){return new Promise(function(res){var done=false;PR.modal({title:"Your name",body:'<p>Your name is written next to each change in the master file, so a colleague working on the same file can see who changed what. It is kept on this computer only.</p><div class="fgrid"><label class="fl wide"><span>Name</span><input type="text" data-k="nm" placeholder="For example: Momen Fouad"></label></div>',
  onClose:function(){if(!done){done=true;res(PR.me())}},buttons:[{label:"Skip"},{label:"Save",kind:"pri",onClick:function(m){var v=$('[data-k="nm"]',m.body).value.trim();if(v)lsSet("prn-user",v);done=true;res(v)}}]})})};
PR.sharingDialog=function(){var log=(PR.db.log||[]).slice(-40).reverse();
  var b='<div class="fgrid"><label class="fl wide"><span>Your name on this computer</span><input type="text" data-k="nm" value="'+esc(PR.me())+'" placeholder="For example: Momen Fouad"></label></div>'+
    '<h3>The shared master file</h3><p>'+(ST.fileName?'This app saves into <b>'+esc(ST.fileName)+'</b>'+(ST.lastBy?'. Last saved by <b>'+esc(ST.lastBy)+'</b>'+(ST.lastAt?" at "+PR.hhmm(ST.lastAt)+" on "+new Date(ST.lastAt).toLocaleDateString():""):"")+'.':'No master file yet. Press Save once.')+'</p>'+
    '<details class="howto"><summary>How to work on one file with a colleague (SharePoint, Teams or OneDrive)</summary><ol>'+
    '<li>Put the master Excel file in a SharePoint or Teams document library you both can edit.</li>'+
    '<li>On each laptop, open that library in the browser and press <b>Sync</b> (or <b>Add shortcut to My files</b>), so it shows up in File Explorer under your company OneDrive.</li>'+
    '<li>On each laptop, open this app in Chrome or Edge, press <b>Open Excel file</b> in the File menu, and pick the master file from that synced folder. The app remembers it from then on.</li>'+
    '<li>Both of you work as usual. Every few seconds the app reads the file. When the other person saved, their changes are merged into your screen and a note says how many. If you both changed the same field at the same moment, the one who saves second keeps theirs, and the app tells them.</li>'+
    '<li>Keep the file closed in desktop Excel while you work in the app; Excel locks it. Look at it in Excel in read-only mode, or open the app.</li>'+
    '<li>If OneDrive ever makes a copy named like <i>file-COMPUTERNAME.xlsx</i>, the app has already merged your work back; you can delete the copy, or use <b>Merge another Excel file</b> below to be safe.</li></ol>'+
    '<p class="sub">On iPhone, open the file from the OneDrive app in Safari with Open: it is a view to review, and saving there downloads a copy.</p></details>'+
    '<h3>Recent changes</h3>'+(log.length?'<ul class="alog">'+log.map(function(e){return '<li><span class="d">'+esc(new Date(e.at).toLocaleDateString(undefined,{day:"numeric",month:"short"}))+" "+PR.hhmm(e.at)+'</span><b>'+esc(e.by||"Someone")+'</b> <span>'+esc(e.what)+(e.proj?' <span class="sub">('+esc(e.proj)+')</span>':"")+'</span></li>'}).join("")+'</ul>':'<p class="sub">No changes recorded yet.</p>');
  PR.modal({title:"Sharing and activity",wide:true,noFocus:true,body:b,onClose:function(){},buttons:[{label:"Merge another Excel file",onClick:function(m){saveName(m);mergeFile();}},{label:"Done",kind:"pri",onClick:saveName}]});
  function saveName(m){var v=$('[data-k="nm"]',m.body).value.trim();if(v)lsSet("prn-user",v);else{try{localStorage.removeItem("prn-user")}catch(e){}}}};
function mergeFile(){var f=document.createElement("input");f.type="file";f.accept=".xlsx,.xlsm";f.onchange=function(){var x=f.files[0];if(!x)return;x.arrayBuffer().then(PR.xlsx.parse).then(function(r){
    var m=ST.mergeIn(r,{union:true});PR.setDbKeep(m.db);ST.touch();PR.changed("Merged "+x.name);PR.toast("Merged "+x.name+". Records only in that file were added; where both differ, what you had is kept."+(ST.fh?" Saving shortly.":""))}).catch(function(e){PR.toast("Could not read "+x.name+": "+(e&&e.message||e),"err")})};f.click()}
})();
