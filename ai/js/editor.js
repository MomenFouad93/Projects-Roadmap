/* Project Roadmap: editing (drawer, dialogs). */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,st=PR.st;

/* ---------- toast, modal, confirm ---------- */
var toastT=null;
PR.toast=function(t,kind){var e=$("#toast");e.textContent=t;e.className="toast on"+(kind?" "+kind:"");clearTimeout(toastT);toastT=setTimeout(function(){e.className="toast"},kind==="err"?7000:3500)};
var modalStack=[];
PR.modal=function(o){
  var box=document.createElement("div");box.className="modal";box.innerHTML='<div class="mscrim"></div><div class="mbox'+(o.wide?" wide":"")+'" role="dialog" aria-modal="true" aria-label="'+esc(o.title)+'"><div class="mh"><h2>'+esc(o.title)+'</h2><button class="x" data-x="1" aria-label="Close">×</button></div><div class="mb"></div><div class="mf"></div></div>';
  var body=$(".mb",box),foot=$(".mf",box);
  if(typeof o.body==="string")body.innerHTML=o.body;else if(o.body)body.appendChild(o.body);
  var api={el:box,body:body,close:function(){box.remove();modalStack=modalStack.filter(function(x){return x!==api});if(o.onClose)o.onClose()}};
  (o.buttons||[]).forEach(function(b){var btn=document.createElement("button");btn.className="tb"+(b.kind==="pri"?" pri":b.kind==="danger"?" danger":"");btn.textContent=b.label;if(b.id)btn.id=b.id;
    btn.addEventListener("click",function(){var r=b.onClick?b.onClick(api):undefined;if(r&&r.then)r.then(function(x){if(x!==false)api.close()});else if(r!==false)api.close()});foot.appendChild(btn)});
  box.addEventListener("click",function(e){if(e.target.dataset.x||e.target.classList.contains("mscrim"))api.close()});
  document.body.appendChild(box);modalStack.push(api);var f=$("input,select,textarea,button.pri",body);if(f&&!o.noFocus)setTimeout(function(){f.focus()},30);return api};
PR.confirm=function(text,okLabel,danger){return new Promise(function(res){var done=false;PR.modal({title:"Please confirm",body:'<p>'+esc(text)+'</p>',onClose:function(){if(!done){done=true;res(false)}},buttons:[{label:"Cancel"},{label:okLabel||"OK",kind:danger?"danger":"pri",onClick:function(){done=true;res(true)}}]})})};
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&modalStack.length){modalStack[modalStack.length-1].close();e.stopPropagation()}},true);

/* ---------- small form helpers ---------- */
function inp(label,k,v,o){o=o||{};return '<label class="fl'+(o.wide?" wide":"")+'"><span>'+label+'</span>'+(o.area?'<textarea data-k="'+k+'" rows="2">'+esc(v)+'</textarea>':'<input type="'+(o.type||"text")+'" data-k="'+k+'"'+(o.list?' list="'+o.list+'"':"")+(o.ph?' placeholder="'+esc(o.ph)+'"':"")+' value="'+esc(v)+'">')+'</label>'}
function sel(label,k,v,opts,o){return '<label class="fl'+((o&&o.wide)?" wide":"")+'"><span>'+label+'</span><select data-k="'+k+'">'+opts.map(function(x){var val=Array.isArray(x)?x[0]:x,tx=Array.isArray(x)?x[1]:x;return '<option value="'+esc(val)+'"'+(val===v?" selected":"")+'>'+esc(tx)+'</option>'}).join("")+'</select></label>'}

/* ---------- project dialog ---------- */
PR.projectDialog=function(P){
  var isNew=!P,S=PR.db.settings,src=P||{name:"",company:"",site:"",owner:"",notes:""};
  var body='<div class="fgrid">'+inp("Project name","name",src.name,{wide:1,ph:"For example: Packaging line upgrade"})+inp("Company","company",src.company)+inp("Site / building","site",src.site)+inp("Project lead","owner",src.owner)+inp("Notes","notes",src.notes,{area:1,wide:1})+inp("Highlights for the year-end showcase (one per line: what was achieved, saved or solved)","highlights",src.highlights||"",{area:1,wide:1})+'</div>';
  if(isNew)body+='<div class="ptype"><label><input type="radio" name="ptype" value="" checked><b>Equipment or facility project</b><span>Standard pharma phases from URS to QA release, with documents, change control and qualification.</span></label><label><input type="radio" name="ptype" value="small"><b>Small internal project</b><span>A spare part made locally, a repair, a system to follow up. A few plain steps, topics instead of machines, and a follow-up log to write down problems and decisions.</span></label></div><p class="sub">You can change the steps any time with the Phases button.</p>';
  var btns=[{label:"Cancel"}];
  if(!isNew){btns.unshift({label:"Delete project",kind:"danger",onClick:function(m){return PR.confirm('Delete "'+P.name+'" with all its '+S.itemLabel.toLowerCase()+'s? You can bring it back with Undo until you close the app.',"Delete",true).then(function(ok){if(!ok)return false;m.close();PR.db.projects=PR.db.projects.filter(function(x){return x!==P});st.projId=PR.db.projects[0]&&PR.db.projects[0].id;if(!PR.db.projects.length)st.view="portfolio";PR.changed("Delete project");return false})}},
    {label:"Duplicate",onClick:function(m){var c=JSON.parse(JSON.stringify(P));c.id=PR.uid();c.name=PR.uniqueName(PR.db.projects,P.name+" copy");var map={};c.items.forEach(function(it){var o=it.id;it.id=PR.uid();map[o]=it.id});c.items.forEach(function(it){it.ph.forEach(function(q){if(q.link)q.link.m=map[q.link.m]||""})});c.actions=[];c.docs=[];c.risks=[];c.changes=[];c.punch=[];c.log=[];c.files=[];c.meet=[];c.folder="";c.rag="";c.ragNote="";PR.db.projects.push(c);st.projId=c.id;st.view="gantt";PR.changed("Duplicate project");PR.toast("Duplicated as "+c.name)}})}
  btns.push({label:isNew?"Create project":"Save",kind:"pri",onClick:function(m){var g=function(k){return $('[data-k="'+k+'"]',m.body).value.trim()},name=g("name");
    if(!name){PR.toast("Give the project a name.","err");return false}
    if(isNew){var kd=($('input[name="ptype"]:checked',m.body)||{}).value||"",np=PR.newProject(name,null,kd);np.company=g("company");np.site=g("site");np.owner=g("owner");np.notes=g("notes");np.highlights=g("highlights");np.name=PR.uniqueName(PR.db.projects,name);PR.db.projects.push(np);st.projId=np.id;st.view=kd==="small"?"log":"gantt";PR.changed("New project");
      setTimeout(function(){PR.toast(kd==="small"?"Small project created. Write in the follow-up log, and add topics with the blue button if the work has several parts.":"Project created. Add your first "+S.itemLabel.toLowerCase()+" with the blue button.")},50)}
    else{P.name=PR.uniqueName(PR.db.projects,name,P);P.company=g("company");P.site=g("site");P.owner=g("owner");P.notes=g("notes");P.highlights=g("highlights");P.updated=TODAY;PR.changed("Edit project")}}});
  PR.modal({title:isNew?"New project":"Project info",body:body,buttons:btns})};

/* ---------- add / delete / duplicate items ---------- */
PR.addItem=function(){var P=PR.P();if(!P)return;var it=PR.newItem(P,P.kind==="small"?"New topic":"");it.name=PR.uniqueName(P.items,it.name);P.items.push(it);PR.changed("Add item");PR.openPanel(it.id,null,true)};

/* ---------- drawer ---------- */
PR.openPanel=function(id,pk,focusName){
  var P=PR.P();if(!P||!PR.findItem(P,id))return;st.open=id;st.focus=pk==null||pk===""?null:+pk;drawPanel();
  $("#panel").classList.add("on");$("#panel").setAttribute("aria-hidden","false");$("#scrim").classList.add("on");
  setTimeout(function(){var f=focusName?$('#panel [data-k="name"]'):$("#px");if(f){f.focus();if(focusName)f.select()}if(st.focus!=null){var d=$('#panel details[data-p="'+st.focus+'"]');if(d)d.scrollIntoView({block:"center"})}},40)};
PR.closePanel=function(){if(st.open==null)return;st.open=null;$("#panel").classList.remove("on");$("#panel").setAttribute("aria-hidden","true");$("#scrim").classList.remove("on");PR.renderAll()};
function teamChips(p){var S=PR.db.settings,all=S.teams.slice();(p.teams||[]).forEach(function(t){if(all.indexOf(t)<0)all.push(t)});
  return '<div class="chips" data-chips="1">'+all.map(function(t){return '<button type="button" class="chip" data-team="'+esc(t)+'" aria-pressed="'+(p.teams.indexOf(t)>=0)+'">'+esc(t)+'</button>'}).join("")+'<input type="text" class="chipadd" placeholder="+ team" aria-label="Add a team"></div>'}
var REGN={actions:"Action",docs:"Document",risks:"Risk",changes:"Change control",punch:"Punch item",log:"Log entry",files:"File",meet:"Meeting"};
function linkBlock(P,m,i){var ph=P.phases[i],q=m.ph[i],h="",pre=ph.after?PR.findPhase(P,ph.after):-1;
  h+='<div class="fl wide lkx"><span>Waits for</span><div class="lkrow">'+(pre>=0?'<em title="Set for every '+esc(PR.db.settings.itemLabel.toLowerCase())+' in Phases">'+esc(P.phases[pre].name)+(ph.lag?" + "+ph.lag+" work days":"")+'</em>':'')+
    '<select data-k="lnk" aria-label="Also waits for"><option value="">'+(pre>=0?"Also waits for... (optional)":"Waits for... (optional)")+'</option>'+P.items.map(function(m2){return '<optgroup label="'+esc(m2.name)+'">'+P.phases.map(function(p2,k2){if(m2===m&&k2===i)return "";var v=m2.id+"|"+p2.id,on=q.link&&q.link.m===m2.id&&q.link.p===p2.id;return '<option value="'+v+'"'+(on?" selected":"")+'>'+esc(p2.name)+'</option>'}).join("")+'</optgroup>'}).join("")+'</select>'+
    '<label class="lag">+ <input type="number" data-k="lnklag" value="'+(q.link?q.link.lag||0:0)+'" aria-label="Lag in work days"> work days</label></div></div>';
  var gi=PR.gateIssues(P).filter(function(g){return g.m===m&&g.k===i});if(gi.length)h+='<div class="fl wide gwarn">'+gi.map(function(g){return '<span>'+esc(g.text)+'</span>'}).join("")+'</div>';
  var lk=PR.linked(P,m,i),rows="";PR.REGS.forEach(function(g){lk[g].forEach(function(r){var e=PR.effDue(P,g,r),late=PR.overdue(P,g,r);rows+='<li data-golink="'+g+'|'+r.id+'"><span class="k">'+REGN[g]+'</span><b>'+esc(PR.recTitle(g,r))+'</b><span class="stc s-'+esc(String(r.status).toLowerCase().replace(/[^a-z]/g,""))+'">'+esc(r.status)+'</span>'+(e.d!=null?'<span class="d'+(late?" red":"")+'">'+PR.fmt(e.d)+'</span>':"")+'</li>'})});
  h+='<div class="fl wide lrec"><span>Linked to this phase</span>'+(rows?'<ul>'+rows+'</ul>':'<p class="sub">Nothing linked yet.</p>')+'<div class="qadd">'+PR.REGS.filter(function(g){return g!=="files"&&g!=="meet"}).map(function(g){return '<button type="button" class="lnk" data-qadd="'+g+'">+ '+REGN[g]+'</button>'}).join("")+'</div></div>';
  return h}
function drawPanel(){
  var P=PR.P(),m=PR.findItem(P,st.open);if(!m)return PR.closePanel();var S=PR.db.settings,L=S.itemLabel;PR.derive(P);
  var facts=[["Status today",m.statusText],["Ready for production",m.ready!=null?PR.fmtY(m.ready):"Not scheduled"],["Budget left",(num(m.budget)&&num(m.spent))?PR.money(m.budget-m.spent):(num(m.budget)?PR.money(m.budget):"-")],["Production stop",m.stop?PR.fmt(m.stop.s)+" → "+PR.fmtY(m.stop.e)+" ("+m.stop.w+" weeks)"+(m.stop.auto?", automatic: first site phase to the end of qualification. Type dates below to fix it.":""):"None set"]];
  L=PR.L(P);var h='<div class="ph"><div><h2>'+esc(m.name)+'</h2><p>'+esc(P.name)+'</p></div><button class="x" id="px" aria-label="Close">×</button></div><div class="pb">';
  h+='<div class="facts">'+facts.map(function(f){return '<div class="fact"><b>'+f[0]+'</b><span>'+esc(f[1])+'</span></div>'}).join("")+'</div>';
  h+='<div><h3>Details</h3><div class="fgrid" data-scope="item">'+inp(esc(L)+" name","name",m.name,{wide:1})+inp("Area / line","loc",m.loc,{ph:"Packaging hall / Line 2"})+inp("Vendor","vendor",m.vendor)+inp("Budget ("+esc(S.currency)+")","budget",num(m.budget)?m.budget:m.budget,{})+inp("Spent so far","spent",num(m.spent)?m.spent:m.spent)+inp("Lead","lead",m.lead)+inp("Comes out / replaces","out",m.out,{ph:"Old machine removed"})+
    inp("Production stop from","stopFrom",PR.iso(m.stopFrom),{type:"date"})+inp("Production stop to","stopTo",PR.iso(m.stopTo),{type:"date"})+inp("Notes","notes",m.notes,{area:1,wide:1});
  if((PR.db.assets||[]).length)h+='<div class="fl wide"><span>Stops these site machines (during its production stop)</span><div class="chips">'+PR.db.assets.map(function(a){return '<button type="button" class="chip" data-astop="'+a.id+'" aria-pressed="'+((m.stops||[]).indexOf(a.id)>=0)+'">'+esc((a.bld?a.bld+" · ":"")+a.name)+'</button>'}).join("")+'</div></div>';
  (S.fields||[]).forEach(function(f){var v=m.cf[f.id];v=v==null?"":v;
    if(f.type==="list")h+=sel(esc(f.name),"cf:"+f.id,String(v),[""].concat(f.options||[]));else if(f.type==="date")h+=inp(esc(f.name),"cf:"+f.id,PR.iso(v),{type:"date"});else h+=inp(esc(f.name),"cf:"+f.id,v,{type:f.type==="number"?"number":"text"})});
  h+='</div></div><div><h3>Phases</h3><datalist id="dlCo2">'+(S.companies||[]).map(function(c){return '<option value="'+esc(c)+'">'}).join("")+'</datalist>';
  m.ph.forEach(function(p,i){var ph=P.phases[i],has=num(p.s),c=PR.pctOf(p),open=st.focus===i||(has&&m.now===i);
    h+='<details class="phc" data-p="'+i+'"'+(open?" open":"")+'><summary><i class="dot" style="background:#'+PR.pc(P,i)+'"></i><b>'+esc(ph.name)+'</b>'+(ph.crit?' <span class="cf">critical</span>':"")+'<span class="sm">'+(has?PR.fmt(p.s)+" – "+PR.fmtY(p.e):"No dates")+(p.status?" · "+esc(p.status):"")+'</span></summary>'+
      '<div class="fgrid" data-scope="ph" data-p="'+i+'">'+inp("Start","s",PR.iso(p.s),{type:"date"})+inp("End","e",PR.iso(p.e),{type:"date"})+
      sel("Status","status",p.status||"",[""].concat(PR.STATUSES))+inp("% done","pct",num(p.pct)?p.pct:"",{type:"number"})+
      inp("Executed by","exec",p.exec,{ph:"Vendor, contractor, in-house"})+inp("Company","co",p.co,{list:"dlCo2"})+
      '<div class="fl wide"><span>Teams attending</span>'+teamChips(p)+'</div>'+inp("Ref no. (CC, protocol, PO)","ref",p.ref)+inp("Phase notes","notes",p.notes)+
      linkBlock(P,m,i)+
      '<div class="fl wide base"><span>Baseline: '+(num(p.bs)?PR.fmt(p.bs)+" to "+PR.fmtY(p.be)+(num(p.s)&&p.s!==p.bs?" ("+(p.s-p.bs>0?"+":"")+(p.s-p.bs)+" days start slip)":""):"not set")+'</span></div></div></details>'});
  h+='</div><div><h3>Tools</h3><div class="tools"><button class="tb" id="tShift">Shift all dates</button><button class="tb" id="tBase">Set baseline from current dates</button><button class="tb" id="tDup">Duplicate</button><button class="tb danger" id="tDel">Delete '+esc(L.toLowerCase())+'</button></div></div></div>';
  var keep=$("#panel .pb")?$("#panel .pb").scrollTop:0,opened=$$("#panel details[open]").map(function(d){return d.dataset.p});$("#panel").innerHTML=h;if($("#panel .pb"))$("#panel .pb").scrollTop=keep;opened.forEach(function(k){var d=$('#panel details[data-p="'+k+'"]');if(d)d.open=true})}
PR.drawPanel=function(){if(st.open!=null&&$("#panel").classList.contains("on"))drawPanel()};
function setItemField(m,k,v){
  if(k==="name"){var P=PR.P();m.name=PR.uniqueName(P.items,v.trim()||"Unnamed",m);return}
  if(k==="budget"||k==="spent"){m[k]=PR.toNum(v);return}
  if(k==="stopFrom"||k==="stopTo"){if(v!==""&&PR.fromIso(v)==null)return;m[k]=PR.fromIso(v);if(num(m.stopFrom)&&num(m.stopTo)&&m.stopTo<m.stopFrom){if(k==="stopFrom")m.stopTo=m.stopFrom;else m.stopFrom=m.stopTo}return}
  if(k.indexOf("cf:")===0){var f=PR.db.settings.fields.filter(function(x){return x.id===k.slice(3)})[0];if(f&&f.type==="date"&&v!==""&&PR.fromIso(v)==null)return;if(f)m.cf[f.id]=f.type==="date"?PR.fromIso(v):f.type==="number"?(v===""?null:+v):v;return}
  m[k]=v}
function onPanelEdit(ev){
  var t=ev.target,k=t.dataset.k;if(!k)return;var g=t.closest("[data-scope]");if(!g)return;
  var P=PR.P(),m=PR.findItem(P,st.open);if(!m)return;var isText=(t.tagName==="INPUT"&&t.type!=="date"&&t.type!=="checkbox")||t.tagName==="TEXTAREA";
  if(k==="lnk"||k==="lnklag"){if(ev.type!=="change")return}else{if(ev.type==="input"&&!isText)return;if(ev.type==="change"&&isText&&k!=="name")return}
  if(g.dataset.scope==="item")setItemField(m,k,t.value);else{var p=m.ph[+g.dataset.p];
    if(k==="lnk"||k==="lnklag"){var sv=$('[data-k="lnk"]',g).value,lg=Math.round(+$('[data-k="lnklag"]',g).value)||0;if(!sv)p.link=null;else{var pp=sv.split("|");p.link={m:pp[0],p:pp[1],lag:lg}}PR.changed("Link "+P.phases[+g.dataset.p].name);PR.drawPanel();return}
    if(PR.setPhaseField(p,k,t.value)===false)return;
    if(k==="s"||k==="e"){var d=g.querySelector('[data-k="s"]'),e2=g.querySelector('[data-k="e"]');d.value=PR.iso(p.s);e2.value=PR.iso(p.e)}}
  PR.derive(P);PR.changed("Edit "+m.name,{soft:true});
  var h=$("#panel .ph h2");if(h)h.textContent=m.name;
  var f=$$("#panel .fact span");if(f.length>3){f[0].textContent=m.statusText;f[1].textContent=m.ready!=null?PR.fmtY(m.ready):"Not scheduled";f[2].textContent=(num(m.budget)&&num(m.spent))?PR.money(m.budget-m.spent):(num(m.budget)?PR.money(m.budget):"-");f[3].textContent=m.stop?PR.fmt(m.stop.s)+" → "+PR.fmtY(m.stop.e)+" ("+m.stop.w+" weeks)":"None set"}
  if(g.dataset.scope==="ph"){var d2=t.closest("details"),sm=$(".sm",d2),p2=m.ph[+g.dataset.p];sm.textContent=(num(p2.s)?PR.fmt(p2.s)+" – "+PR.fmtY(p2.e):"No dates")+(p2.status?" · "+p2.status:"")}}
$("#panel").addEventListener("input",onPanelEdit);$("#panel").addEventListener("change",onPanelEdit);
$("#panel").addEventListener("click",function(ev){var t=ev.target,P=PR.P(),m=P&&PR.findItem(P,st.open);if(!m)return;
  var asb=t.closest("[data-astop]");if(asb){m.stops=m.stops||[];var ai=m.stops.indexOf(asb.dataset.astop);if(ai<0)m.stops.push(asb.dataset.astop);else m.stops.splice(ai,1);asb.setAttribute("aria-pressed",ai<0);PR.changed("Link site machine",{soft:true});return}
  var chip=t.closest(".chip");if(chip){var p=m.ph[+chip.closest("[data-scope]").dataset.p],tm=chip.dataset.team,i=p.teams.indexOf(tm);if(i<0)p.teams.push(tm);else p.teams.splice(i,1);chip.setAttribute("aria-pressed",i<0);PR.changed("Teams",{soft:true});return}
  if(t.id==="px")return PR.closePanel();
  var qa=t.closest("[data-qadd]");if(qa){var g=qa.dataset.qadd,k=+qa.closest("[data-scope]").dataset.p,r=PR.newRec(g,m.id,P.phases[k].id);PR.list(P,g).push(r);st.view=g;st.hl=r.id;st.rf=st.rf||{};st.rf.status="all";st.rf.item="";PR.closePanel();PR.changed("Add "+PR.REG[g].one);return}
  var gl=t.closest("[data-golink]");if(gl){var x=gl.dataset.golink.split("|");st.view=x[0];st.hl=x[1];st.rf=st.rf||{};st.rf.status="all";st.rf.item="";PR.closePanel();PR.renderAll();return}
  if(t.id==="tShift")return shiftDialog(m);
  if(t.id==="tBase"){var n=0;m.ph.forEach(function(p){if(num(p.s)){p.bs=p.s;p.be=p.e;n++}});PR.changed("Set baseline",{soft:true});drawPanel();PR.toast("Baseline saved for "+n+" phases. The Gantt shows it as a thin grey bar.");return}
  if(t.id==="tDup"){var c=JSON.parse(JSON.stringify(m));c.id=PR.uid();c.ph.forEach(function(q){if(q.link&&q.link.m===m.id)q.link.m=c.id});c.name=PR.uniqueName(P.items,m.name+" copy");P.items.push(c);PR.changed("Duplicate");PR.openPanel(c.id);return}
  if(t.id==="tDel"){PR.confirm('Delete "'+m.name+'"? You can bring it back with Undo.',"Delete",true).then(function(ok){if(!ok)return;P.items=P.items.filter(function(x){return x!==m});PR.REGS.forEach(function(g){PR.list(P,g).forEach(function(a){if(a.item===m.id)a.item=""})});P.items.forEach(function(x){x.ph.forEach(function(q){if(q.link&&q.link.m===m.id)q.link=null})});st.open=null;$("#panel").classList.remove("on");$("#scrim").classList.remove("on");PR.changed("Delete item")});return}});
$("#panel").addEventListener("keydown",function(ev){if(ev.key==="Enter"&&ev.target.classList.contains("chipadd")){ev.preventDefault();var v=ev.target.value.trim();if(!v)return;var P=PR.P(),m=PR.findItem(P,st.open),p=m.ph[+ev.target.closest("[data-scope]").dataset.p];
  if(PR.db.settings.teams.indexOf(v)<0)PR.db.settings.teams.push(v);if(p.teams.indexOf(v)<0)p.teams.push(v);PR.changed("Add team",{soft:true});var ph=ev.target.closest("details").dataset.p;drawPanel();var d=$('#panel details[data-p="'+ph+'"]');if(d)d.open=true}});
function shiftDialog(m){PR.modal({title:"Shift all dates of "+m.name,body:'<p>Moves every phase and the production stop by the same number of days. Use a negative number to move earlier.</p><div class="fgrid">'+inp("Days (for example 14 or -7)","days","0",{type:"number"})+'</div>',
  buttons:[{label:"Cancel"},{label:"Shift",kind:"pri",onClick:function(md){var d=Math.round(+$('[data-k="days"]',md.body).value);if(!d){PR.toast("Type a number of days.","err");return false}
    if(m.ph.some(function(p){return num(p.s)&&!PR.dayOk(p.s+d)||num(p.e)&&!PR.dayOk(p.e+d)})||num(m.stopFrom)&&!PR.dayOk(m.stopFrom+d)||num(m.stopTo)&&!PR.dayOk(m.stopTo+d)){PR.toast("That is too many days: the dates would leave the calendar.","err");return false}
    m.ph.forEach(function(p){if(num(p.s))p.s+=d;if(num(p.e))p.e+=d});if(num(m.stopFrom))m.stopFrom+=d;if(num(m.stopTo))m.stopTo+=d;PR.changed("Shift dates",{soft:true});drawPanel();PR.toast("Moved "+(d>0?"+":"")+d+" days.")}}]})}

/* ---------- phases editor ---------- */
PR.phasesDialog=function(){
  var P=PR.P();if(!P)return;var S=PR.db.settings,rows=P.phases.map(function(p,i){return {orig:i,id:p.id,name:p.name,short:p.short,stage:p.stage||"Other",crit:!!p.crit,after:p.after||"",lag:p.lag||0}});
  var stages=S.stages.map(function(s){return s.name});
  function draw(m){var h='<p class="sub">These are the steps every '+esc(S.itemLabel.toLowerCase())+' in this project goes through, in order. Mark a phase critical to show it in red. Deleting a phase removes its dates from every '+esc(S.itemLabel.toLowerCase())+'.</p><p class="sub"><b>Starts after</b> links a phase to the one it waits for, in every '+esc(S.itemLabel.toLowerCase())+'. When that phase moves later, the linked phases move with it (and keep their length). Phases that may overlap, such as DQ during manufacturing, should stay unlinked.</p><table class="grid ph-ed"><thead><tr><th>Phase</th><th>Short</th><th>Stage</th><th>Critical</th><th>Starts after</th><th>Lag (work days)</th><th></th></tr></thead><tbody>';
    rows.forEach(function(r,i){h+='<tr data-i="'+i+'"><td><input type="text" data-k="name" value="'+esc(r.name)+'"></td><td><input type="text" data-k="short" class="sh" value="'+esc(r.short)+'"></td><td><select data-k="stage">'+stages.concat(stages.indexOf(r.stage)<0?[r.stage]:[]).map(function(s){return '<option'+(s===r.stage?" selected":"")+'>'+esc(s)+'</option>'}).join("")+'</select></td>'+
      '<td class="c"><input type="checkbox" data-k="crit"'+(r.crit?" checked":"")+'></td><td><select data-k="after"><option value="">-</option>'+rows.map(function(o){return o===r?"":'<option value="'+esc(o.id)+'"'+(o.id===r.after?" selected":"")+'>'+esc(o.name)+'</option>'}).join("")+'</select></td><td><input type="number" class="n" data-k="lag" value="'+(r.lag||0)+'"></td><td class="act"><button class="lnk" data-up="'+i+'" aria-label="Move up">&#9650;</button><button class="lnk" data-dn="'+i+'" aria-label="Move down">&#9660;</button><button class="lnk del" data-rm="'+i+'" aria-label="Delete phase">Delete</button></td></tr>'});
    h+='</tbody></table><div class="addrow"><select id="libSel"><option value="">Add a phase from the library...</option>'+PR.LIB.map(function(l,i){return '<option value="'+i+'">'+esc(l.name)+" ("+esc(l.stage)+")</option>"}).join("")+'</select><button class="tb" id="addCustom">+ Add a custom phase</button><button class="tb" id="linkStd" title="FAT after manufacturing, shipping after FAT, installation after shipping, then SAT, IQ, OQ, PQ and release in a chain. Site preparation stays free.">Use the standard links</button><button class="tb" id="linkSeq" title="Each phase starts after the one above it">Link each phase to the one above</button><button class="tb" id="linkNone">Remove all links</button></div>';
    m.body.innerHTML=h}
  var md=PR.modal({title:"Phases of "+P.name,wide:true,noFocus:true,body:"",buttons:[{label:"Cancel"},{label:"Apply",kind:"pri",onClick:function(m){
    readRows(m);if(!rows.length){PR.toast("Keep at least one phase.","err");return false}if(rows.some(function(r){return !r.name.trim()})){PR.toast("Every phase needs a name.","err");return false}
    var names={};for(var i=0;i<rows.length;i++){var k=rows[i].name.trim().toLowerCase();if(names[k]){PR.toast('Two phases are called "'+rows[i].name+'". Rename one.',"err");return false}names[k]=1}
    var lost=0;P.phases.forEach(function(p,i){if(!rows.some(function(r){return r.orig===i}))P.items.forEach(function(it){if(num(it.ph[i].s))lost++})});
    var ids={};rows.forEach(function(r){ids[r.id]=1});
    function apply(){P.items.forEach(function(it){it.ph=rows.map(function(r){return r.orig>=0?it.ph[r.orig]:PR.blankPh()})});P.phases=rows.map(function(r){return {id:r.id,name:r.name.trim(),short:(r.short||r.name).trim(),stage:r.stage,crit:r.crit,after:ids[r.after]&&r.after!==r.id?r.after:"",lag:Math.round(+r.lag)||0}});
      P.items.forEach(function(it){it.ph.forEach(function(q){if(q.link&&!ids[q.link.p])q.link=null})});PR.REGS.forEach(function(g){PR.list(P,g).forEach(function(x){if(x.phase&&!ids[x.phase])x.phase=""})});PR.changed("Edit phases")}
    if(lost)return PR.confirm("Removing phases deletes "+lost+" dated entries. Continue?","Remove them",true).then(function(ok){if(!ok)return false;apply()});apply()}}]});
  function readRows(m){$$("tr[data-i]",m.body).forEach(function(tr){var r=rows[+tr.dataset.i];r.name=$('[data-k="name"]',tr).value;r.short=$('[data-k="short"]',tr).value;r.stage=$('[data-k="stage"]',tr).value;r.crit=$('[data-k="crit"]',tr).checked;r.after=$('[data-k="after"]',tr).value;r.lag=$('[data-k="lag"]',tr).value})}
  draw(md);
  md.body.addEventListener("click",function(ev){var t=ev.target;readRows(md);
    if(t.dataset.up!=null){var i=+t.dataset.up;if(i>0){var x=rows[i];rows[i]=rows[i-1];rows[i-1]=x;draw(md)}}
    else if(t.dataset.dn!=null){var j=+t.dataset.dn;if(j<rows.length-1){var y=rows[j];rows[j]=rows[j+1];rows[j+1]=y;draw(md)}}
    else if(t.dataset.rm!=null){rows.splice(+t.dataset.rm,1);draw(md)}
    else if(t.id==="linkSeq"){rows.forEach(function(r,i){r.after=i?rows[i-1].id:""});draw(md)}
    else if(t.id==="linkStd"){rows.forEach(function(r){r.after=""});var n=PR.stdLinks(rows);draw(md);PR.toast(n+" links set. Press Apply to keep them.")}
    else if(t.id==="linkNone"){rows.forEach(function(r){r.after="";r.lag=0});draw(md)}
    else if(t.id==="addCustom"){rows.push({orig:-1,id:PR.uid(),after:"",lag:0,name:"New phase",short:"New",stage:stages[0]||"Other",crit:false});draw(md);var ins=$$('tr[data-i] [data-k="name"]',md.body);var l=ins[ins.length-1];if(l){l.focus();l.select()}}});
  md.body.addEventListener("change",function(ev){if(ev.target.id==="libSel"&&ev.target.value!==""){readRows(md);var l=PR.LIB[+ev.target.value];rows.push({orig:-1,id:PR.uid(),after:"",lag:0,name:l.name,short:l.short,stage:stages.indexOf(l.stage)>=0?l.stage:stages[0],crit:false});draw(md)}})};

/* ---------- settings ---------- */
PR.settingsDialog=function(){
  var S=PR.db.settings,fields=S.fields.map(function(f){return {id:f.id,name:f.name,type:f.type,options:(f.options||[]).join(", ")}}),stages=S.stages.map(function(s){return {name:s.name,fill:s.fill,text:s.text,orig:s.name}}),snap=JSON.stringify(S),applied=false;
  function draw(m){var h='<div class="fgrid">'+inp("What do you call one line of the plan?","itemLabel",S.itemLabel,{ph:"Machine, Line, Work package"})+inp("Currency","currency",S.currency)+
    sel("Look","style",/servier/i.test(S.style)?"Servier":"Classic",[["Classic","Classic (neutral, MS Project style)"],["Servier","Servier brand"]])+inp("Autosave every (seconds)","autosaveSec",S.autosaveSec,{type:"number"})+
    inp("Your name on this computer (for the activity log and Only mine)","me",PR.me(),{wide:1,ph:"For example: Momen Fouad"})+'</div>'+
    '<h3>Calendar and links</h3><div class="fgrid">'+sel("Count durations in","durUnit",S.durUnit==="cal"?"cal":"work",[["work","Working days"],["cal","Calendar days"]])+sel("When a phase moves later","autoLink",S.autoLink?"1":"0",[["1","Move the phases linked to it"],["0","Only flag broken links"]])+
    inp("Remind me this many days before a due date","remindDays",S.remindDays,{type:"number"})+'<div class="fl"><span>Weekend</span><div class="wkd">'+PR.DOW.map(function(d,i){return '<label><input type="checkbox" data-wk="'+i+'"'+(S.weekend.indexOf(i)>=0?" checked":"")+'> '+d+'</label>'}).join("")+'</div></div></div>'+
    '<h3>Holidays (one per line: date then name)</h3><textarea data-k="holidays" rows="4" placeholder="06/01/2027 Coptic Christmas">'+esc((S.holidays||[]).map(function(h){var x=PR.dt(h.d);return ("0"+x.getUTCDate()).slice(-2)+"/"+("0"+(x.getUTCMonth()+1)).slice(-2)+"/"+x.getUTCFullYear()+" "+(h.name||"")}).join("\n"))+'</textarea>'+
    '<h3>Teams (one per line)</h3><textarea data-k="teams" rows="4">'+esc(S.teams.join("\n"))+'</textarea><h3>Companies and contractors (one per line)</h3><textarea data-k="companies" rows="3">'+esc(S.companies.join("\n"))+'</textarea>'+
    '<h3>Stages and colours</h3><table class="grid"><tbody>'+stages.map(function(s,i){return '<tr data-s="'+i+'"><td><input type="text" data-k="sname" value="'+esc(s.name)+'"></td><td><input type="color" data-k="sfill" value="#'+s.fill+'" aria-label="Bar colour"></td><td><input type="color" data-k="stext" value="#'+s.text+'" aria-label="Text colour"></td><td><button class="lnk del" data-srm="'+i+'">Delete</button></td></tr>'}).join("")+'</tbody></table><button class="tb" id="addStage">+ Add a stage</button>'+
    '<h3>Extra fields on every '+esc(S.itemLabel.toLowerCase())+'</h3><p class="sub">For things the plan does not cover yet, such as PO number, risk level or responsible engineer. They appear in the details panel and in the Excel file.</p><table class="grid"><tbody>'+fields.map(function(f,i){return '<tr data-f="'+i+'"><td><input type="text" data-k="fname" value="'+esc(f.name)+'" placeholder="Field name"></td><td><select data-k="ftype">'+["text","number","date","list"].map(function(t){return '<option'+(t===f.type?" selected":"")+'>'+t+'</option>'}).join("")+'</select></td><td><input type="text" data-k="fopts" value="'+esc(f.options)+'" placeholder="List options, comma separated"></td><td><button class="lnk del" data-frm="'+i+'">Delete</button></td></tr>'}).join("")+'</tbody></table><button class="tb" id="addField">+ Add a field</button><p class="sub ver">App version '+esc(PR.build||"")+'</p>';
    m.body.innerHTML=h}
  function read(m){var g=function(k){return $('[data-k="'+k+'"]',m.body)};S.itemLabel=g("itemLabel").value.trim()||"Machine";S.currency=g("currency").value.trim();S.style=g("style").value;S.autosaveSec=Math.max(5,Math.round(+g("autosaveSec").value)||20);
    S.teams=g("teams").value.split("\n").map(function(x){return x.trim()}).filter(Boolean);S.companies=g("companies").value.split("\n").map(function(x){return x.trim()}).filter(Boolean);
    S.durUnit=g("durUnit").value;S.autoLink=g("autoLink").value==="1";S.remindDays=Math.max(0,Math.round(+g("remindDays").value)||0);S.weekend=$$("[data-wk]",m.body).filter(function(x){return x.checked}).map(function(x){return +x.dataset.wk});
    var bad=[];S.holidays=g("holidays").value.split("\n").map(function(l){l=l.trim();if(!l)return null;var mm=/^(\S+)\s*(.*)$/.exec(l),d=PR.parseDate(mm[1]);if(d==null){bad.push(l);return null}return {d:d,name:mm[2]||"Holiday"}}).filter(Boolean).sort(function(a,b){return a.d-b.d});
    if(bad.length)PR.toast("Skipped "+bad.length+" holiday line"+(bad.length>1?"s":"")+" without a valid date: "+bad[0],"err");
    var me=g("me").value.trim();try{if(me)localStorage.setItem("pra-user",me);else localStorage.removeItem("pra-user")}catch(e){}}
  function readTables(m){$$("tr[data-s]",m.body).forEach(function(tr){var s=stages[+tr.dataset.s];s.name=$('[data-k="sname"]',tr).value.trim()||s.name;s.fill=$('[data-k="sfill"]',tr).value.slice(1).toUpperCase();s.text=$('[data-k="stext"]',tr).value.slice(1).toUpperCase()});
    $$("tr[data-f]",m.body).forEach(function(tr){var f=fields[+tr.dataset.f];f.name=$('[data-k="fname"]',tr).value.trim();f.type=$('[data-k="ftype"]',tr).value;f.options=$('[data-k="fopts"]',tr).value})}
  var md=PR.modal({title:"Settings",wide:true,noFocus:true,body:"",onClose:function(){if(!applied){var o=JSON.parse(snap);Object.keys(o).forEach(function(k){S[k]=o[k]})}},buttons:[{label:"Cancel"},{label:"Apply",kind:"pri",onClick:function(m){read(m);readTables(m);
    if(!stages.length){PR.toast("Keep at least one stage.","err");return false}
    var rename={},alive={},fb=(stages.filter(function(x){return x.name==='Other'})[0]||stages[0]).name;stages.forEach(function(x){if(x.orig){rename[x.orig]=x.name;alive[x.orig]=1}});S.stages.forEach(function(o){if(!alive[o.name])rename[o.name]=fb});
    applied=true;S.stages=stages.map(function(x){return {name:x.name,fill:x.fill,text:x.text}});PR.db.projects.forEach(function(P){P.phases.forEach(function(p){if(rename[p.stage])p.stage=rename[p.stage]})});
    var keep={};fields=fields.filter(function(f){return f.name});var okf=[];fields.forEach(function(f){f.name=PR.uniqueName(okf,f.name);okf.push(f)});/* two fields with one name would share one Excel column */fields.forEach(function(f){keep[f.id]=1});
    PR.db.projects.forEach(function(P){P.items.forEach(function(it){Object.keys(it.cf).forEach(function(k){if(!keep[k])delete it.cf[k]})})});
    S.fields=fields.map(function(f){return {id:f.id,name:f.name,type:f.type,options:String(f.options).split(",").map(function(x){return x.trim()}).filter(Boolean)}});
    PR.fixShape(PR.db);PR.changed("Settings")}}]});
  draw(md);
  md.body.addEventListener("click",function(ev){var t=ev.target;
    if(t.id==="addStage"){read(md);readTables(md);stages.push({name:"New stage",fill:"7F7F7F",text:"FFFFFF"});draw(md)}
    else if(t.dataset.srm!=null){read(md);readTables(md);if(stages.length>1){stages.splice(+t.dataset.srm,1);draw(md)}}
    else if(t.id==="addField"){read(md);readTables(md);fields.push({id:PR.uid(),name:"",type:"text",options:""});draw(md);var ins=$$('[data-k="fname"]',md.body);var l=ins[ins.length-1];if(l)l.focus()}
    else if(t.dataset.frm!=null){read(md);readTables(md);fields.splice(+t.dataset.frm,1);draw(md)}})};
})();
