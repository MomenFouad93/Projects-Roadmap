/* Project Roadmap: start-up, wiring, undo, save banner. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,st=PR.st,ST=PR.store;

/* ---------- undo / redo (whole-database snapshots) ---------- */
var hist=[],hi=-1,hT=null;
function snap(){return JSON.stringify(PR.db)}
function updUndo(){$("#undoBtn").disabled=hi<=0&&!hT;$("#redoBtn").disabled=hi>=hist.length-1}
PR.resetHistory=function(){clearTimeout(hT);hT=null;hist=[snap()];hi=0;updUndo()};
function flush(){clearTimeout(hT);hT=null;var s=snap();if(s!==hist[hi]){hist=hist.slice(0,hi+1);hist.push(s);if(hist.length>80)hist.shift();hi=hist.length-1}updUndo()}
function restore(s){PR.db=JSON.parse(s);PR.fixShape(PR.db);if(!PR.findProject(st.projId))st.projId=PR.db.projects[0]&&PR.db.projects[0].id;if(!PR.db.projects.length)st.view="portfolio";
  if(st.open!=null&&!(PR.P()&&PR.findItem(PR.P(),st.open)))PR.closePanel();ST.touch();PR.renderAll();updUndo()}
PR.undo=function(){flush();if(hi>0){hi--;restore(hist[hi])}};
PR.redo=function(){flush();if(hi<hist.length-1){hi++;restore(hist[hi])}};
/* every edit goes through here. soft = do not rebuild the main view (keeps focus while typing in the table or panel) */
PR.flushHistory=function(){if(hT)flush()};
PR.changed=function(label,o){o=o||{};PR.db.projects.forEach(PR.derive);ST.touch();clearTimeout(hT);if(o.now)flush();else hT=setTimeout(flush,500);updUndo();
  if(o.soft){PR.renderHead();PR.renderSide();return}PR.renderAll()};

/* ---------- loading a database into the app ---------- */
PR.setDb=function(db,o){o=o||{};PR.db=db;PR.fixShape(db);PR.warnings=o.warnings||[];db.projects.forEach(PR.derive);
  if(!PR.findProject(st.projId))st.projId=db.projects[0]&&db.projects[0].id;
  st.view=db.projects.length>1?"portfolio":"gantt";st.area="All";st.hide={};st.collapsed={};st.open=null;$("#panel").classList.remove("on");$("#scrim").classList.remove("on");
  PR.resetHistory();ST.dirty=!!o.dirty;ST.sinceSave=0;PR.renderAll();renderBanner();paintPill(ST.status())};

/* ---------- save state pill and banner ---------- */
function hhmm(t){var d=new Date(t);return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
function paintPill(s){var e=$("#saveState");e.textContent=s.text;e.className="pill "+s.kind;var sb=$("#saveBtn");sb.classList.toggle("alert",s.kind==="dirty"||s.kind==="nofile"&&ST.dirty);
  var sub=$("#saveSub");if(sub)sub.textContent=ST.fileName?ST.fileName+(ST.lastSaved?" | saved "+hhmm(ST.lastSaved):""):(PR.db&&PR.db.projects.length?"Press Save to create the Excel file":"Autosaves into your Excel file")}
function lb(t){return '<span class="lb">'+t+'</span>'}
function paintButtons(){var I=PR.icon;$("#menuBtn").innerHTML=I("menu",20);$("#undoBtn").innerHTML=I("undo");$("#redoBtn").innerHTML=I("redo");
  $("#openBtn").innerHTML=I("open")+lb("Open");$("#saveAsBtn").innerHTML=lb("Save as");$("#exportBtn").innerHTML=I("export")+lb("Export");$("#saveBtn").innerHTML=I("save")+lb("Save");
  $("#setBtn").innerHTML=I("sliders");$("#helpBtn").innerHTML=I("help");paintTheme()}
function paintTheme(){var t=document.documentElement.dataset.theme,dark=t==="dark"||(!t&&window.matchMedia&&matchMedia("(prefers-color-scheme:dark)").matches);$("#themeBtn").innerHTML=PR.icon(dark?"sun":"moon");$("#themeBtn").title=dark?"Switch to light":"Switch to dark"}
function toggleTheme(){var t=document.documentElement.dataset.theme,dark=t==="dark"||(!t&&matchMedia("(prefers-color-scheme:dark)").matches),n=dark?"light":"dark";document.documentElement.dataset.theme=n;try{localStorage.setItem("pr-theme",n)}catch(e){}paintTheme();if(PR.db)PR.renderAll()}
var bannerNote=null;
function renderBanner(){var b=$("#banner"),s=ST.status(),h="",has=PR.db&&PR.db.projects.length;
  if(s.kind==="conflict")h='<span><b>'+esc(ST.fileName)+'</b> was changed outside the app, for example in Excel. Autosave is paused.</span><button class="tb" id="bkLoad">Load the file\'s version</button><button class="tb" id="bkKeep">Keep mine and overwrite the file</button>';
  else if(s.kind==="perm")h='<span>The browser needs your permission to keep saving into <b>'+esc(ST.fileName)+'</b>.</span><button class="tb pri" id="bkRe">Reconnect</button>';
  else if(has&&ST.fsa&&!ST.fh&&ST.dirty)h='<span>Your work is stored only in this browser so far. Press <b>Save</b> once to create the master Excel file. After that it saves by itself.</span><button class="tb pri" id="bkSave">Save now</button>';
  else if(has&&!ST.fsa&&ST.dirty)h='<span>This browser cannot write into a file by itself. Press <b>Save</b> to download the Excel file, and use <b>Open Excel</b> to continue later. For automatic saving use Chrome or Edge on a computer.</span>';
  else if(bannerNote)h='<span>'+esc(bannerNote.text)+'</span>'+(bannerNote.act?'<button class="tb" id="bkNote">'+esc(bannerNote.act)+'</button>':"");
  b.innerHTML=h;b.hidden=!h;b.className="banner"+(s.kind==="conflict"||s.kind==="perm"?" warn2":"")}
ST.onchange=function(s){paintPill(s);renderBanner()};

/* ---------- open / save ---------- */
function afterLoad(r,fromName,fileMode){
  var db=r.db;PR.setDb(db,{warnings:r.warnings});
  if(r.format==="legacy"){bannerNote={text:"Imported from the older one-sheet template. Press Save to create the new master Excel file.",act:""};ST.dirty=true;ST.touch()}
  else bannerNote=null;
  PR.msg("Loaded "+db.projects.length+" project"+(db.projects.length>1?"s":"")+" from "+fromName+(r.warnings.length?". "+r.warnings.length+" cells need a look, listed below.":"."),r.warnings.length?"err":"ok");
  renderBanner();paintPill(ST.status())}
function openBlob(file){
  if(!/\.xls[xm]$/i.test(file.name)){PR.toast("Pick the master Excel file (.xlsx).","err");return}
  var rd=new FileReader();rd.onload=function(){PR.xlsx.parse(rd.result).then(function(r){ST.detach();afterLoad(r,file.name)}).catch(openError)};rd.onerror=function(){PR.toast("Could not read this file.","err")};rd.readAsArrayBuffer(file)}
function openError(e){var t=(e&&e.message)||"";PR.toast(t==="NOTXLSX"||/zip|central directory|corrupt|signature/i.test(t)?"This file is not a readable Excel workbook. Open it in Excel, save it as .xlsx, and try again.":t||"Could not read this Excel file.","err")}
async function doOpen(){
  if(ST.dirty&&PR.db.projects.length&&!(await PR.confirm("You have changes that are not saved to the Excel file. Open another file and discard them?","Discard and open",true)))return;
  if(ST.fsa){try{var r=await ST.openPicker();afterLoad(r,ST.fileName)}catch(e){if(e&&e.name==="AbortError")return;openError(e)}}
  else{var f=$("#file");f.value="";f.click()}}
async function doSave(pick){
  var forced=false;try{if(ST.conflict){if(!(await PR.confirm("The Excel file was changed outside the app. Saving overwrites those changes with what you see here. Continue?","Overwrite the file",true)))return;forced=true}
    var ok=await ST.save({interactive:true,pick:!!pick,force:forced});if(!ok&&ST.conflict)PR.toast("The Excel file was changed outside the app. Use the bar at the top to load its version or keep yours.","err");if(ok)PR.toast(ST.fsa?"Saved to "+ST.fileName+".":"Excel file downloaded. Open it with Open Excel to continue later.")}
  catch(e){PR.toast("Could not save: "+(e&&e.message||e)+(ST.fsa?" Try Save as to choose another place.":""),"err")}}
PR.doSave=doSave;

/* ---------- clicks ---------- */
function selectProject(id){window.scrollTo(0,0);st.projId=id;if(st.view==="portfolio")st.view="gantt";st.area="All";st.hide={};st.collapsed={};PR.closePanel();PR.renderAll();document.body.classList.remove("sbopen")}
function setTop(){var h=$(".top").offsetHeight;document.documentElement.style.setProperty("--toph",h+"px")}window.addEventListener("resize",setTop);setTop();
document.addEventListener("click",function(ev){
  var t=ev.target;PR.hideTip();if(document.body.classList.contains("sbopen")&&!t.closest("#rail")&&!t.closest("#menuBtn"))document.body.classList.remove("sbopen");if(PR.presenting())return;
  if(PR.suppressClick&&Date.now()<PR.suppressClick&&t.closest("#gp")){PR.suppressClick=0;return}
  /* banner */
  if(t.id==="bkSave"||t.closest("#saveBtn")){return doSave(false)}
  if(t.id==="bkRe"){ST.reconnect().then(function(r){if(r&&r.db&&!ST.dirty){PR.setDb(r.db,{warnings:r.warnings})}PR.toast("Reconnected. Autosave is on.");renderBanner()}).catch(function(e){PR.toast("Could not reconnect: "+(e&&e.message||e),"err")});return}
  if(t.id==="bkLoad"){ST.readHandle().then(function(r){ST.conflict=false;PR.setDb(r.db,{warnings:r.warnings});PR.toast("Loaded the file's version.")});return}
  if(t.id==="bkKeep"){ST.conflict=false;doSave(false);return}
  if(t.id==="bkNote"&&bannerNote&&bannerNote.fn){bannerNote.fn();return}
  if(t.id==="dismissWarn"){PR.warnings=[];PR.renderWarn();return}
  /* top bar */
  if(t.closest("#openBtn")||t.id==="wOpen")return doOpen();
  if(t.closest("#saveAsBtn"))return doSave(true);
  if(t.closest("#exportBtn")||t.id==="exportBtn2"){if(!PR.db.projects.length){PR.toast("Nothing to export yet.","err");return}return PR.exportDialog()}
  if(t.closest("#setBtn"))return PR.settingsDialog();
  if(t.closest("#helpBtn"))return helpDialog();if(t.closest("#themeBtn"))return toggleTheme();
  if(t.closest("#undoBtn"))return PR.undo();if(t.closest("#redoBtn"))return PR.redo();
  if(t.closest("#menuBtn")){document.body.classList.toggle("sbopen");return}
  if(t.closest("#installBtn")&&deferred){deferred.prompt();deferred=null;$("#installBtn").hidden=true;return}
  if(t.closest("#wNew,#newProj,#newProj2,#newProj3"))return PR.projectDialog(null);
  if(t.id==="wSample"){PR.setDb(PR.sample(),{});PR.msg("This is invented sample data. Edit anything, or press Settings and start your own project.","ok");return}
  /* side + cards */
  var go=t.closest("[data-go]");if(go){window.scrollTo(0,0);st.view="portfolio";PR.closePanel();PR.renderAll();document.body.classList.remove("sbopen");return}
  var li=t.closest("li[data-act]");if(li){selectProject(li.dataset.proj);st.view="actions";PR.renderAll();return}
  var pj=t.closest("[data-proj]");
  if(pj&&(pj.matches("button.sd")||pj.matches(".card")||pj.matches(".ov-lane"))){selectProject(pj.dataset.proj);return}
  /* ribbon */
  var vb=t.closest("#viewCtl button");if(vb){st.view=vb.dataset.v;PR.renderAll();return}
  var sb=t.closest("#stageCtl button");if(sb){var k=sb.dataset.s;if(st.hide[k])delete st.hide[k];else st.hide[k]=true;PR.renderAll();return}
  var zb=t.closest("#zoomCtl button");if(zb){st.ppd=+zb.dataset.z;PR.renderAll();return}
  if(t.id==="expAll"){st.collapsed={};PR.renderAll();return}
  if(t.id==="colAll"){PR.P().items.forEach(function(m){st.collapsed[m.id]=1});PR.renderAll();return}
  if(t.id==="emptyBtn"){st.empty=!st.empty;PR.renderAll();return}
  if(t.id==="addItem")return PR.addItem();
  if(t.id==="editPhases")return PR.phasesDialog();
  if(t.id==="editProj")return PR.projectDialog(PR.P());
  if(t.id==="presentBtn"){PR.present(PR.defaultExport());return}
  /* actions view */
  if(t.id==="addAct"){var P=PR.P();P.actions.push(PR.newAction(""));PR.changed("Add action");var ins=$$('.acts [data-k="text"]');var l=ins[ins.length-1];if(l)l.focus();return}
  if(t.dataset&&t.dataset.del){var P2=PR.P();P2.actions=P2.actions.filter(function(a){return a.id!==t.dataset.del});PR.changed("Delete action");return}
  /* gantt */
  var tg=t.closest(".tg[data-tg]");if(tg){st.collapsed[tg.dataset.tg]=!st.collapsed[tg.dataset.tg];st._keepX=$("#gp")?$("#gp").scrollLeft:null;PR.renderAll();return}
  if(t.closest("#panel")||t.closest(".modal")){return}
  if(t.id==="scrim"){PR.closePanel();return}
  if(t.closest(".grid")&&!t.classList.contains("lnk"))return;
  var mb=t.closest("[data-m]");if(mb&&PR.P()){if(mb.dataset.proj&&mb.dataset.proj!==st.projId){selectProject(mb.dataset.proj)}PR.openPanel(mb.dataset.m,mb.dataset.p);return}
  if(t.closest("[data-m]")===null&&pj&&pj.matches("li")){selectProject(pj.dataset.proj)}});
document.addEventListener("keydown",function(ev){
  if(PR.presenting()){PR.presentKey(ev);return}
  var inField=/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName);
  if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="s"){ev.preventDefault();doSave(false);return}
  if((ev.ctrlKey||ev.metaKey)&&!inField&&ev.key.toLowerCase()==="z"){ev.preventDefault();ev.shiftKey?PR.redo():PR.undo();return}
  if((ev.ctrlKey||ev.metaKey)&&!inField&&ev.key.toLowerCase()==="y"){ev.preventDefault();PR.redo();return}
  if(ev.key==="Escape"&&st.open!=null&&!$(".modal"))PR.closePanel();
  if(ev.key==="Escape"&&document.body.classList.contains("sbopen")){document.body.classList.remove("sbopen")}
  if((ev.key==="Enter"||ev.key===" ")&&ev.target.matches&&ev.target.matches(".nn li,.card,.ov-lane")){ev.preventDefault();ev.target.click()}});
document.addEventListener("change",function(ev){var t=ev.target;
  if(t.id==="areaSel"){st.area=t.value;PR.renderAll();return}
  if(t.id==="actDone"){st.actDone=t.checked;PR.renderAll();return}
  if(t.id==="file"){if(t.files[0])openBlob(t.files[0]);return}
  /* plan table + actions table */
  var tr=t.closest&&t.closest("tr");if(!tr||!t.dataset.k||!t.closest(".grid")||t.closest(".modal"))return;var P=PR.P();if(!P)return;
  if(tr.dataset.a){var a=P.actions.filter(function(x){return x.id===tr.dataset.a})[0];if(!a)return;var k=t.dataset.k;a[k]=k==="due"?PR.fromIso(t.value):t.value;
    if(k==="status"||k==="due"){PR.changed("Edit action")}else PR.changed("Edit action",{soft:true});return}
  if(tr.dataset.m&&tr.dataset.p!=null){var m=PR.findItem(P,tr.dataset.m),p=m&&m.ph[+tr.dataset.p];if(!p)return;if(PR.setPhaseField(p,t.dataset.k,t.value)===false)return;PR.derive(P);
    if(t.dataset.k==="s"||t.dataset.k==="e"){$('[data-k="s"]',tr).value=PR.iso(p.s);$('[data-k="e"]',tr).value=PR.iso(p.e)}
    PR.changed("Edit "+m.name,{soft:true})}});
document.addEventListener("dragover",function(e){e.preventDefault();document.body.classList.add("drag")});
document.addEventListener("dragleave",function(e){if(!e.relatedTarget)document.body.classList.remove("drag")});
document.addEventListener("drop",function(e){e.preventDefault();document.body.classList.remove("drag");var f=e.dataTransfer&&e.dataTransfer.files[0];if(f)openBlob(f)});
window.addEventListener("beforeunload",function(e){if(ST.dirty&&!PR._updating){try{ST.saveDraft()}catch(x){}e.preventDefault();e.returnValue="";return ""}});
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible"){var old=TODAY;PR.refreshToday();if(old!==TODAY&&PR.db)PR.renderAll()}});
var deferred=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;$("#installBtn").hidden=false});
window.addEventListener("appinstalled",function(){$("#installBtn").hidden=true});

function helpDialog(){PR.modal({title:"How this works",body:'<ul class="help"><li><b>Everything is saved to one master Excel file</b> on your own device. Nothing is uploaded to a server.</li><li>The first <b>Save</b> asks where to create the file. After that the app saves by itself every '+PR.db.settings.autosaveSec+' seconds and when you press Ctrl+S.</li><li>Next time: open the app and press <b>Open Excel</b> (or Reconnect). The Excel file is the same one Excel opens, so you can also edit it there and reload it here.</li><li>Click any bar or row to edit it. <b>Drag a bar</b> on the Gantt to move it, drag its ends to change the dates.</li><li>Use <b>Phases</b> to change the steps of a project, <b>Settings</b> for teams, colours and extra fields, and <b>Export</b> for PDF, PowerPoint or a web page.</li><li>Ctrl+Z undoes, Ctrl+Y redoes.</li></ul><p class="sub">Safari on iPhone and iPad cannot write into a file by itself, so Save downloads the Excel file there.</p><p class="sub">This is a planning tool, not a GMP record. It has no user identity, signatures or change history, so keep approvals and controlled documents in your QMS.</p><p class="sub ver">Version '+PR.build+'</p>',buttons:[{label:"Close",kind:"pri"}]})}

/* ---------- start ---------- */
(async function boot(){
  PR.db=PR.emptyDb();paintButtons();paintPill(ST.status());$("#undoBtn").disabled=true;$("#redoBtn").disabled=true;
  $("#saveAsBtn").hidden=!ST.fsa;
  var init;try{init=await ST.init()}catch(e){init={}}
  var loaded=false;
  if(init.file&&init.file.db){
    var d=init.draft;
    if(d&&d.dirty&&d.at>ST.lastMod+2000){try{PR.setDb(JSON.parse(d.json),{dirty:true});bannerNote={text:"Restored your last changes, which are newer than the Excel file. They will be saved to it shortly.",act:""};loaded=true;ST.touch()}catch(e){}}
    if(!loaded){PR.setDb(init.file.db,{warnings:init.file.warnings});loaded=true;PR.msg("Opened "+ST.fileName+". Changes are saved to it automatically.","ok")}}
  else if(init.draft&&init.draft.json&&!ST.needPerm){try{var dd=JSON.parse(init.draft.json);if(dd.projects&&dd.projects.length){PR.setDb(dd,{dirty:!!init.draft.dirty});bannerNote={text:"Restored your last work from this browser.",act:""};loaded=true;if(init.draft.dirty)ST.touch()}}catch(e){}}
  else if(ST.needPerm&&init.draft&&init.draft.json){try{var d3=JSON.parse(init.draft.json);if(d3.projects&&d3.projects.length){PR.setDb(d3,{dirty:!!init.draft.dirty});loaded=true}}catch(e){}}
  if(!loaded){PR.renderAll();}
  renderBanner();paintPill(ST.status());
  try{PR.registerSW()}catch(e){}
  window.__ready=true;
})();
})();
