/* Project Roadmap: start-up, wiring, undo, save banner. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,st=PR.st,ST=PR.store;

/* ---------- undo / redo (whole-database snapshots) ---------- */
var hist=[],hi=-1,hT=null;
function snap(){return JSON.stringify(PR.db)}
function updUndo(){$("#undoBtn").disabled=hi<=0&&!hT;$("#redoBtn").disabled=hi>=hist.length-1}
PR.resetHistory=function(){clearTimeout(hT);hT=null;hist=[snap()];hi=0;updUndo()};
var pendLabel="";
function flush(){clearTimeout(hT);hT=null;var s=snap();if(s!==hist[hi]){hist=hist.slice(0,hi+1);hist.push(s);if(hist.length>80)hist.shift();hi=hist.length-1}updUndo()}
function restore(s){PR.db=JSON.parse(s);PR.fixShape(PR.db);sig=PR.links.sig(PR.db);if(!PR.findProject(st.projId))st.projId=PR.db.projects[0]&&PR.db.projects[0].id;if(!PR.db.projects.length)st.view="portfolio";
  if(st.open!=null&&!(PR.P()&&PR.findItem(PR.P(),st.open)))PR.closePanel();ST.touch();PR.renderAll();updUndo()}
PR.undo=function(){flush();if(hi>0){hi--;restore(hist[hi])}};
PR.redo=function(){flush();if(hi<hist.length-1){hi++;restore(hist[hi])}};
/* every edit goes through here. soft = do not rebuild the main view (keeps focus while typing in the table or panel) */
var sig=null;
PR.flushHistory=function(){if(hT)flush()};
PR.changed=function(label,o){o=o||{};
  /* phases that wait for a moved phase move with it */
  var lk=PR.links.afterEdit(sig);sig=PR.links.sig(PR.db);
  if(lk.moved||lk.stuck){o.soft=false;setTimeout(function(){PR.toast((lk.moved?"Moved "+lk.moved+" linked phase"+(lk.moved>1?"s":"")+" later to keep the links. ":"")+(lk.stuck?lk.stuck+" linked phase"+(lk.stuck>1?"s are":" is")+" already started or done, so not moved; it is flagged.":"")+(lk.moved?"Undo reverts it.":""),lk.stuck?"err":"")},30);if(st.open!=null&&PR.drawPanel)setTimeout(PR.drawPanel,0)}
  PR.db.projects.forEach(PR.derive);if(label)PR.sync.log(label);ST.touch();clearTimeout(hT);if(o.now)flush();else hT=setTimeout(flush,500);updUndo();
  if(o.soft){PR.renderHead();PR.renderSide();if(PR.paintBell)PR.paintBell();return}PR.renderAll()};
/* a merged database from the shared file goes on screen without losing the user's place */
PR.setDbKeep=function(db){var keep={proj:st.projId,view:st.view,open:st.open};PR.db=db;PR.fixShape(db);db.projects.forEach(PR.derive);sig=PR.links.sig(db);
  if(!PR.findProject(keep.proj))st.projId=db.projects[0]&&db.projects[0].id;if(st.open!=null&&!(PR.P()&&PR.findItem(PR.P(),st.open))){st.open=null;$("#panel").classList.remove("on");$("#scrim").classList.remove("on")}
  PR.resetHistory();PR.renderAll();if(st.open!=null&&PR.drawPanel)PR.drawPanel()};
ST.onRemote=function(m){var by=ST.lastBy&&ST.lastBy!==PR.me()?ST.lastBy:"another computer";PR.setDbKeep(m.db);
  var cl=m.clash.filter(function(c){return c.f!=="restored"}),rs=m.clash.filter(function(c){return c.f==="restored"});
  PR.toast("Updated with "+m.theyChanged+" change"+(m.theyChanged===1?"":"s")+" saved by "+by+"."+(cl.length?" You both changed "+PR.sync.what(PR.db,cl[0].k)+"; your version is kept.":"")+(rs.length?" "+PR.sync.what(PR.db,rs[0].k)+" was deleted by one of you while the other edited it, so it was kept.":""),cl.length||rs.length?"err":"");
  if(PR.checkAlerts)PR.checkAlerts(false)};
ST.busy=function(){if($(".modal"))return true;var a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.closest("#main,#panel"))};

/* ---------- loading a database into the app ---------- */
PR.setDb=function(db,o){o=o||{};PR.db=db;PR.fixShape(db);PR.warnings=o.warnings||[];db.projects.forEach(PR.derive);sig=PR.links.sig(db);
  if(!PR.findProject(st.projId))st.projId=db.projects[0]&&db.projects[0].id;
  st.view=db.projects.length>1?"portfolio":PR.next.homeView(db.projects[0]);st.area="All";st.hide={};st.collapsed={};st.open=null;$("#panel").classList.remove("on");$("#scrim").classList.remove("on");
  PR.resetHistory();ST.dirty=!!o.dirty;ST.sinceSave=0;PR.renderAll();renderBanner();paintPill(ST.status());if(PR.checkAlerts)setTimeout(function(){PR.checkAlerts(true)},400)};

/* ---------- save state pill and banner ---------- */
function hhmm(t){var d=new Date(t);return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
function paintPill(s){var e=$("#saveState");e.textContent=s.text;e.className="pill "+s.kind;var sb=$("#saveBtn");var al=s.kind==="dirty"||s.kind==="perm"||s.kind==="conflict"||s.kind==="nofile"&&ST.dirty;sb.classList.toggle("alert",al);PR.next.saveDot(al,s);
  var sub=$("#saveSub");if(sub)sub.textContent=ST.fileName?ST.fileName+(ST.lastSaved?" | saved "+hhmm(ST.lastSaved):""):(PR.db&&PR.db.projects.length?"Press Save to create the Excel file":"Autosaves into your Excel file")}
function lb(t){return '<span class="lb">'+t+'</span>'}
function paintButtons(){var I=PR.icon;$("#menuBtn").innerHTML=I("menu",20);$("#undoBtn").innerHTML=I("undo");$("#redoBtn").innerHTML=I("redo");
  $("#openBtn").innerHTML=I("open")+lb("Open Excel file");$("#saveAsBtn").innerHTML=I("save")+lb("Save as");$("#exportBtn").innerHTML=I("present")+lb("Export PDF, PowerPoint or web page");$("#saveBtn").innerHTML=I("save")+lb("Save")+'<kbd data-noi18n>Ctrl+S</kbd>';PR.next.paint();
  $("#setBtn").innerHTML=I("sliders");$("#helpBtn").innerHTML=I("help")+lb("Help");$("#shareBtn").innerHTML=I("users",16)+'<span>Sharing and activity</span>';paintTheme();if(PR.paintBell)PR.paintBell()}
function paintTheme(){var t=document.documentElement.dataset.theme,dark=t==="dark"||(!t&&window.matchMedia&&matchMedia("(prefers-color-scheme:dark)").matches);$("#themeBtn").innerHTML=PR.icon(dark?"sun":"moon")+lb(dark?"Switch to light":"Switch to dark")}
function toggleTheme(){var t=document.documentElement.dataset.theme,dark=t==="dark"||(!t&&matchMedia("(prefers-color-scheme:dark)").matches),n=dark?"light":"dark";document.documentElement.dataset.theme=n;try{localStorage.setItem("pr-theme",n)}catch(e){}paintTheme();if(PR.db)PR.renderAll()}
var bannerNote=null,draftAt=0;
function renderBanner(){var b=$("#banner"),s=ST.status(),h="",has=PR.db&&PR.db.projects.length;
  if(ST.readOnly)h='<span><b>'+esc(ST.fileName)+'</b> was saved by a newer version of this app. Refresh the page (Ctrl+Shift+R) to update before you save. Nothing is saved until then.</span>';
  else if(ST.oldWriter)h='<span>Someone saved <b>'+esc(ST.fileName)+'</b> with an older version of the app, which leaves out documents, risks, change controls and links. Ask them to refresh the page. Autosave is paused.</span><button class="tb pri" id="bkOldMerge">Add their changes to mine and save</button>';
  else if(ST.writeErr)h='<span>Could not save into <b>'+esc(ST.fileName)+'</b>: '+esc(ST.writeErr)+' The app keeps trying.</span><button class="tb" id="bkSave">Try again</button>';
  else if(ST.readErr>=3)h='<span>The shared file cannot be read right now. OneDrive may still be syncing it. The app keeps trying.</span>';
  else if(s.kind==="perm")h='<span>The browser needs your permission to keep saving into <b>'+esc(ST.fileName)+'</b>.</span><button class="tb pri" id="bkRe">Reconnect</button>';
  else if(has&&ST.fsa&&!ST.fh&&ST.dirty)h='<span>Your work is stored only in this browser so far. Press <b>Save</b> once to create the master Excel file. After that it saves by itself.</span><button class="tb pri" id="bkSave">Save now</button>';
  else if(has&&!ST.fsa&&ST.dirty)h='<span>This browser cannot write into a file by itself. Press <b>Save</b> to download the Excel file, and use <b>Open Excel file</b> in the File menu to continue later. For automatic saving use Chrome or Edge on a computer.</span>';
  else if(bannerNote)h='<span>'+esc(bannerNote.text)+'</span>'+(bannerNote.act?'<button class="tb" id="bkNote">'+esc(bannerNote.act)+'</button>':"");
  b.innerHTML=h;b.hidden=!h;b.className="banner"+(s.kind==="conflict"||s.kind==="perm"||ST.readErr>=3?" warn2":"")}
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
  var rd=new FileReader();rd.onload=function(){PR.xlsx.parse(rd.result).then(function(r){ST.detach();afterLoad(r,file.name)}).catch(function(e){if(/not a Project Roadmap file|Phase list/.test(e&&e.message||"")&&PR.planImport){PR.planImport.fromBuffer(file.name,rd.result).catch(openError);return}openError(e)})};rd.onerror=function(){PR.toast("Could not read this file.","err")};rd.readAsArrayBuffer(file)}
function openError(e){var t=(e&&e.message)||"";PR.toast(t==="NOTXLSX"||/zip|central directory|corrupt|signature/i.test(t)?"This file is not a readable Excel workbook. Open it in Excel, save it as .xlsx, and try again.":(/not a Project Roadmap file/.test(t)?t+" To bring in a plan made in another layout, use Import plan in the File menu.":t)||"Could not read this Excel file.","err")}
async function doOpen(){
  var r0=await doOpen0();if(ST.fh&&!PR.me())PR.askName();return r0}
async function doOpen0(){
  if(ST.dirty&&PR.db.projects.length&&!(await PR.confirm("You have changes that are not saved to the Excel file. Open another file and discard them?","Discard and open",true)))return;
  if(ST.fsa){ST.lastPicked=null;try{var r=await ST.openPicker();afterLoad(r,ST.fileName)}catch(e){if(e&&e.name==="AbortError")return;var lp=ST.lastPicked;if(lp&&/not a Project Roadmap file|Phase list/.test(e&&e.message||"")&&PR.planImport){lp.arrayBuffer().then(function(b){return PR.planImport.fromBuffer(lp.name,b)}).catch(openError);return}openError(e)}}
  else{var f=$("#file");f.value="";f.click()}}
async function doSave(pick){
  try{if(ST.fsa&&!PR.me())await PR.askName();ST.lastClash=null;ST.joined=0;
    var ok=await ST.save({interactive:true,pick:!!pick});if(!ok&&ST.oldWriter)PR.toast("Autosave is paused. Use the bar at the top.","err");
    if(ok){var cl=(ST.lastClash||[]).filter(function(c){return c.f!=="restored"}),rs=(ST.lastClash||[]).filter(function(c){return c.f==="restored"});
      PR.toast((ST.fsa?"Saved to "+ST.fileName+"."+(ST.joined?" That file already had "+ST.joined+" project"+(ST.joined===1?"":"s")+"; they are now here too.":""):"Excel file downloaded. Open it from the File menu to continue later.")+(cl.length?" You and a colleague both changed "+PR.sync.what(PR.db,cl[0].k)+"; your version is kept.":"")+(rs.length?" "+PR.sync.what(PR.db,rs[0].k)+" was deleted by one of you while the other edited it, so it was kept.":""),cl.length||rs.length?"err":"")}}
  catch(e){PR.toast("Could not save: "+(e&&e.message||e)+(ST.fsa?" Try Save as to choose another place.":""),"err")}}
PR.doSave=doSave;

/* ---------- clicks ---------- */
function selectProject(id){window.scrollTo(0,0);st.projId=id;var sp=PR.findProject(id);if(st.view==="portfolio"||PR.next.phone())st.view=PR.next.homeView(sp);st.area="All";st.hide={};st.collapsed={};PR.closePanel();PR.renderAll();document.body.classList.remove("sbopen")}
function setTop(){var h=$(".top").offsetHeight;document.documentElement.style.setProperty("--toph",h+"px")}window.addEventListener("resize",setTop);setTop();
document.addEventListener("click",function(ev){
  var t=ev.target;PR.hideTip();if(document.body.classList.contains("sbopen")&&!t.closest("#rail")&&!t.closest("#menuBtn"))document.body.classList.remove("sbopen");if(PR.presenting())return;
  if(PR.suppressClick&&Date.now()<PR.suppressClick&&t.closest("#gp")){PR.suppressClick=0;return}
  /* banner */
  if(t.id==="bkSave"||t.closest("#saveBtn")){return doSave(false)}
  if(t.id==="bkRe"){ST.reconnect().then(function(x){if(x){if(ST.BR){ST.markFile({lastModified:-1,size:-1});ST.pull(x.f,true)}else if(!ST.dirty||draftAt&&draftAt>x.f.lastModified+2000){var mine=ST.dirty;ST.markFile(x.f);ST.BR=PR.sync.flat(x.r.db);ST.W=ST.BR;if(mine)ST.touch();else PR.setDb(x.r.db,{warnings:x.r.warnings})}PR.toast("Reconnected. Autosave is on.")}renderBanner()}).catch(function(e){PR.toast("Could not reconnect: "+(e&&e.message||e),"err")});return}
  if(t.id==="bkOldMerge"){var of=ST.oldFile;ST.oldWriter=false;ST.ignoreOld=true;if(of){var mm=ST.mergeIn(of,{union:true});PR.setDbKeep(mm.db)}ST.dirty=true;doSave(false).then(function(){ST.ignoreOld=false});return}
  if(t.id==="bkNote"&&bannerNote&&bannerNote.fn){bannerNote.fn();return}
  if(t.id==="dismissWarn"){PR.warnings=[];PR.renderWarn();return}
  /* alerts, sharing, status, site view */
  if(t.closest("#bellBtn")||t.id==="bellAll")return PR.alertsDialog();
  if(t.closest("#shareBtn"))return PR.sharingDialog();
  if(t.closest("#pBadge")&&PR.P()&&st.view!=="portfolio")return PR.ragDialog(PR.P());
  var nv=t.closest("li[data-nav]");if(nv&&!t.closest(".modal")){PR.go(JSON.parse(nv.dataset.nav));return}
  var pv=t.closest("[data-pv]");if(pv){st.pview=pv.dataset.pv;PR.renderAll();return}
  var sf=t.closest("[data-sflip]");if(sf){st.site.flip=sf.dataset.sflip==="1";PR.renderAll();return}
  var ac=t.closest("[data-acell]");if(ac){var q=ac.dataset.acell.split("|");PR.siteToggle(q[0],+q[1],+q[2]);return}
  var ah=t.closest("[data-ahead]");if(ah)return PR.assetDialog(ah.dataset.ahead);
  if(t.closest("#siteEq"))return PR.equipDialog();if(t.id==="siteSave")return PR.siteSaveView();
  if(t.id==="siteDel"){var vid=st.site.view;PR.db.settings.siteViews=PR.db.settings.siteViews.filter(function(v){return v.id!==vid});PR.siteApplyView("");PR.changed("Delete site view");return}
  var sc=t.closest("[data-sb],[data-sline],[data-snew],[data-sproj]");if(sc){PR.siteChip(sc);PR.renderAll();return}
  var tc=t.closest("[data-tlp],[data-tlz],[data-tlg]");if(tc){PR.tlChip(tc);PR.renderAll();return}
  var tp=t.closest("[data-tlproj]");if(tp){selectProject(tp.dataset.tlproj);return}
  var sm=t.closest("[data-sm]");if(sm){PR.go({proj:sm.dataset.proj,m:sm.dataset.sm,p:null});return}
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
  if(pj&&(pj.matches("button.sd")||pj.matches(".card")||pj.matches(".prow")||pj.matches(".ov-lane"))){selectProject(pj.dataset.proj);return}
  /* ribbon */
  var vb=t.closest("#viewCtl button[data-v],#regCtl button[data-v]");if(vb){st.view=vb.dataset.v;PR.renderAll();return}
  if(t.id==="linksBtn"){st.links=!st.links;PR.renderAll();return}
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
  if(t.id==="addAct"||t.id==="addRec"){var P=PR.P(),g=t.dataset.reg||"actions",r=PR.newRec(g,st.rf&&st.rf.item||"","");PR.list(P,g).push(r);st.hl=r.id;if(st.rf&&st.rf.status==="overdue")st.rf.status="open";PR.changed("Add "+PR.REG[g].one);return}
  if(t.dataset&&t.dataset.rdel){var P2=PR.P(),g2=t.dataset.reg;P2[g2]=PR.list(P2,g2).filter(function(a){return a.id!==t.dataset.rdel});PR.changed("Delete "+PR.REG[g2].one);return}
  if(t.id==="stdDocs"){var P3=PR.P(),n=PR.stdDocs(P3);if(n){PR.changed("Add standard documents");PR.toast("Added "+n+" documents, linked to their phases. Their due dates follow the phase dates until you type one.")}else PR.toast("Every standard document already exists.");return}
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
  if((ev.key==="Enter"||ev.key===" ")&&ev.target.matches&&ev.target.matches(".nn li,.prow,.card,.ov-lane,li[data-nav],#pBadge")){ev.preventDefault();ev.target.click()}});
document.addEventListener("input",function(ev){var t=ev.target;if(t.id==="rfQ"){st.rf.q=t.value;var pos=t.selectionStart;PR.renderAll();var q=$("#rfQ");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(e){}}}});
document.addEventListener("change",function(ev){var t=ev.target;
  if(t.id==="areaSel"){st.area=t.value;PR.renderAll();return}
  if(t.id==="actDone"){st.actDone=t.checked;PR.renderAll();return}
  if(t.id==="rfStatus"){st.rf.status=t.value;PR.renderAll();return}if(t.id==="rfItem"){st.rf.item=t.value;PR.renderAll();return}if(t.id==="rfMine"){st.rf.mine=t.checked;if(t.checked&&!PR.me())PR.askName().then(function(){PR.renderAll()});else PR.renderAll();return}
  if(t.id==="siteView"){PR.siteApplyView(t.value);PR.renderAll();return}if(t.id==="tlPh"){st.tl.phases=t.checked;PR.renderAll();return}
  if(t.id==="siteWarn"){PR.db.settings.siteWarn=Math.max(0,Math.min(100,Math.round(+t.value)||0));PR.changed("Site warning level");return}
  if(t.id==="siteFrom"){st.site.from=+t.value;PR.renderAll();return}if(t.id==="siteMonths"){st.site.months=+t.value;PR.renderAll();return}
  if(t.id==="file"){if(t.files[0])openBlob(t.files[0]);return}
  /* plan table + actions table */
  var tr=t.closest&&t.closest("tr");if(!tr||!t.dataset.k||!t.closest(".grid")||t.closest(".modal"))return;var P=PR.P();if(!P)return;
  if(tr.dataset.r&&tr.dataset.reg){var g=tr.dataset.reg,rec=PR.findRec(P,g,tr.dataset.r);if(!rec)return;var k=t.dataset.k;if(PR.setRecField(P,g,rec,k,t.value)===false){PR.toast("That value was not accepted.","err");PR.renderAll();return}
    if(/^(status|due|item|phase|kind|prob|impact|type)$/.test(k)){PR.changed("Edit "+PR.REG[g].one)}else PR.changed("Edit "+PR.REG[g].one,{soft:true});return}
  if(tr.dataset.m&&tr.dataset.p!=null){var m=PR.findItem(P,tr.dataset.m),p=m&&m.ph[+tr.dataset.p];if(!p)return;if(PR.setPhaseField(p,t.dataset.k,t.value)===false)return;PR.derive(P);
    if(t.dataset.k==="s"||t.dataset.k==="e"){$('[data-k="s"]',tr).value=PR.iso(p.s);$('[data-k="e"]',tr).value=PR.iso(p.e)}
    PR.changed("Edit "+m.name,{soft:true})}});
document.addEventListener("dragover",function(e){e.preventDefault();document.body.classList.add("drag")});
document.addEventListener("dragleave",function(e){if(!e.relatedTarget)document.body.classList.remove("drag")});
function planOrFile(fs){var P=PR.findProject&&PR.findProject(st.projId);
  PR.modal({title:"A project plan",body:'<p>"'+PR.esc(fs[0].name)+'" looks like a project plan. Import its tasks as projects, or keep it as a file'+(P?' in "'+PR.esc(P.name)+'"':'')+'?</p>',buttons:[{label:"Keep as a file",onClick:function(){PR.docs.addFiles(fs)}},{label:"Import plan",kind:"pri",onClick:function(){fs[0].arrayBuffer().then(function(b){return PR.planImport.fromBuffer(fs[0].name,b)}).catch(openError)}}]})}
/* opening a master file replaces what is open: ask first when there is something to lose */
PR.openMaster=function(file){var n=PR.db&&PR.db.projects?PR.db.projects.length:0;if(!n){openBlob(file);return}
  PR.confirm('Open "'+file.name+'"? It replaces the '+n+' project'+(n>1?'s':'')+' open now'+(ST.dirty?', and the changes not yet saved to Excel are lost':'')+'. To add a plan to what is open, use Import plan instead.',"Open it",true).then(function(y){if(y)openBlob(file)})};
PR.afterLoad=afterLoad;PR.openBlob=openBlob;PR.renderBanner=function(){renderBanner()};
/* a dropped Roadmap master file is opened; anything else is a document for the open project */
document.addEventListener("drop",function(e){e.preventDefault();document.body.classList.remove("drag");var fs=[].slice.call(e.dataTransfer&&e.dataTransfer.files||[]);if(!fs.length)return;
  if(fs.length===1&&/\.xls[xm]$/i.test(fs[0].name)){fs[0].arrayBuffer().then(PR.xlsx.read).then(function(sh){var ok=false;try{ok=!!PR.xlsx.fromSheets(sh)}catch(e){}if(ok)PR.openMaster(fs[0]);else if(PR.planImport&&PR.planImport.isPlan(sh))planOrFile(fs);else PR.docs.addFiles(fs)}).catch(function(){PR.docs.addFiles(fs)});return}
  PR.docs.addFiles(fs)});
window.addEventListener("beforeunload",function(e){if(ST.dirty&&!PR._updating){try{ST.saveDraft()}catch(x){}e.preventDefault();e.returnValue="";return ""}});
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible"){var old=TODAY;PR.refreshToday();if(old!==TODAY&&PR.db)PR.renderAll()}});
var deferred=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;$("#installBtn").hidden=false});
window.addEventListener("appinstalled",function(){$("#installBtn").hidden=true});

function helpDialog(){PR.modal({title:"How this works",wide:true,body:'<ul class="help"><li><b>Everything is saved to one master Excel file.</b> Nothing is uploaded to a server. Put the file in a SharePoint or OneDrive folder synced on each laptop to share it (see <b>Sharing and activity</b> at the bottom left).</li>'+
  '<li>First time on a laptop: open the <b>File</b> menu, press <b>Open Excel file</b> and pick the master file (or <b>Save</b> to create it). The app remembers it and saves into it every '+PR.db.settings.autosaveSec+' seconds. Every 5 seconds it reads the file and merges what a colleague saved.</li>'+
  '<li><b>Large or small project?</b> Large: it needs qualification, a change control, or equipment bought with a URS. Small: your own team finishes it in a few steps. New project asks five questions and chooses for you; Project info changes it later.</li>'+
  '<li>Click any bar or row to edit it. <b>Drag a bar</b> on the Gantt to move it. Use <b>Phases</b> to set which phase starts after which; when a phase moves later, the phases waiting for it move too.</li>'+
  '<li><b>Registers</b>: actions, documents, risks and issues, change control. Link each to a '+esc(PR.db.settings.itemLabel.toLowerCase())+' and phase; the drawer shows them per phase and warns when a phase runs ahead of its approvals.</li>'+
  '<li>The <b>bell</b> lists what is overdue or due soon. Click the status badge next to a project title to set its status and comment.</li>'+
  '<li><b>All projects</b> opens with three numbers: late phases, what finishes this month and what is overdue. Press a number to see the list behind it. Its tabs are Projects, Timeline (several projects together), Workload (who has too much in one week) and Site availability (which machines stop which week).</li>'+
  '<li>A project shows four tabs. The other registers are under <b>More</b>, the stages and filters under <b>Display</b>, and phases, project info and Present under <b>Project</b>.</li>'+
  '<li><b>Project folders</b>: connect one folder (File menu, Project folders). Each project gets a subfolder. Put a quotation, purchase order, schedule, report or minutes there, or drop it on the project, and the <b>Files</b> tab lists what the app understood. Press Review to choose what goes into the plan.</li>'+
  '<li><b>Meetings</b>: the microphone button listens, shows the words, takes your notes and leaves draft minutes in the project. <b>Year showcase</b> on All projects presents several projects together.</li>'+
  '<li>The <b>AI reader</b> (Files tab) is optional and off until you add your own key. With it on, the text of the files you add and of your meetings is sent to that AI service.</li>'+
  '<li><b>Import plan</b> (File menu, or the start screen) reads a plan made in Excel in any layout: task list, WBS, outline levels, indented rows or a timeline grid, in English, Arabic or Chinese. It shows what it understood, sizes each project as small, large or very large, and can split a very large one into one project per top group. <b>Export plan</b> writes a plain Excel plan that people can edit and import back.</li>'+
  '<li>The language button at the top right switches the whole app between English and Chinese. The master Excel file is the same in both.</li>'+
  '<li>Ctrl+K searches, Ctrl+S saves, Ctrl+Z undoes, Ctrl+Y redoes.</li></ul>'+
  '<p class="sub">Keep the file closed in desktop Excel while working in the app (Excel locks it). Safari on iPhone cannot write into a file by itself, so there the app is for review.</p>'+
  '<p class="sub">This is a planning tool, not a GMP record. Names in the activity log are typed by each person and are not verified, and there are no signatures, so keep approvals and controlled documents in your QMS.</p><p class="sub ver">Version '+PR.build+'</p>',buttons:[{label:"Close",kind:"pri"}]})}

/* ---------- start ---------- */
(async function boot(){
  PR.db=PR.emptyDb();paintButtons();paintPill(ST.status());PR.resetHistory();
  $("#saveAsBtn").hidden=!ST.fsa;
  var init;try{init=await ST.init()}catch(e){init={}}
  var loaded=false;draftAt=init.draft&&init.draft.dirty&&init.draft.at||0;
  if(init.file&&init.file.db){
    var d=init.draft,dd=null;try{dd=d&&d.json?JSON.parse(d.json):null}catch(e){}
    if(dd&&d.file===ST.fileName&&ST.BR&&dd.projects){
      /* your last screen and the shared file are merged, so nothing saved by a colleague or by you is lost */
      PR.setDb(dd,{});var res=await ST.pull(init.f,true);if(res!=="merged"){ST.markFile(init.f)}loaded=true;
      PR.msg("Opened "+ST.fileName+(ST.lastBy?". Last saved by "+ST.lastBy+(ST.lastAt?" at "+PR.hhmm(ST.lastAt):""):"")+". Changes are saved to it automatically.","ok")}
    else{if(d&&d.dirty&&d.at>init.f.lastModified+2000&&dd&&!ST.BR){try{PR.setDb(dd,{dirty:true});bannerNote={text:"Restored your last changes, which are newer than the Excel file. They will be saved to it shortly.",act:""};loaded=true;ST.touch()}catch(e){}}
      if(!loaded){PR.setDb(init.file.db,{warnings:init.file.warnings});loaded=true;PR.msg("Opened "+ST.fileName+". Changes are saved to it automatically.","ok")}
      ST.markFile(init.f);ST.BR=PR.sync.flat(init.file.db);ST.W=ST.BR;ST.kvSet("bases",{file:ST.fileName,BR:ST.BR,W:ST.W})}}
  else if(init.draft&&init.draft.json&&!ST.needPerm){try{var dd=JSON.parse(init.draft.json);if(dd.projects&&dd.projects.length){PR.setDb(dd,{dirty:!!init.draft.dirty});bannerNote={text:"Restored your last work from this browser.",act:""};loaded=true;if(init.draft.dirty)ST.touch()}}catch(e){}}
  else if(ST.needPerm&&init.draft&&init.draft.json){try{var d3=JSON.parse(init.draft.json);if(d3.projects&&d3.projects.length){PR.setDb(d3,{dirty:!!init.draft.dirty});loaded=true}}catch(e){}}
  if(!loaded){PR.renderAll();
    /* first visit after the Next version moved here: offer the projects kept there */
    try{var nx=await PR.next.peekNext();if(nx&&!PR.db.projects.length)bannerNote={text:"The Next version is now this app. "+nx.db.projects.length+" project"+(nx.db.projects.length===1?"":"s")+" from it can be copied here.",act:"Copy them here",fn:function(){bannerNote=null;PR.next.copyIn(nx.db,false);renderBanner()}}}catch(e){}}
  renderBanner();paintPill(ST.status());
  try{PR.registerSW()}catch(e){}
  try{await PR.docs.init()}catch(e){}PR.renderAll();
  window.__ready=true;
})();
})();
