/* Project Roadmap Next: the simpler shell. One File menu, four tabs per project, a management summary, team workload, and phone screens. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,st=PR.st,ST=PR.store,fmt=PR.fmt,fmtY=PR.fmtY;
var N=PR.next={};
var mq=window.matchMedia("(max-width:700px)");
N.phone=function(){return mq.matches};
N.homeView=function(P){return N.phone()?"brief":P&&P.kind==="small"?"log":"gantt"};
function onSize(){if(PR.db&&PR.db.projects.length)PR.renderAll()}
if(mq.addEventListener)mq.addEventListener("change",onSize);else if(mq.addListener)mq.addListener(onSize);
function ls(k,d){try{var v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}}
function lss(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function s(n){return n===1?"":"s"}

/* ---------- menus ---------- */
var open=null;/* {id, from} */
function btnOf(){return open?(open.from==="bnFile"?$("#bnFile"):$('[data-mnu="'+open.id+'"]:not(#bnFile)')):null}
function place(){var m=open&&$("#"+open.id),b=btnOf();if(!m||!b){open=null;return}m.hidden=false;b.setAttribute("aria-expanded","true");
  if(N.phone()){m.style.cssText="";m.classList.add("sheet");return}m.classList.remove("sheet");
  var r=b.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight,x=r.left;if(x+w>innerWidth-10)x=Math.max(10,r.right-w);
  var y=r.bottom+6;m.style.left=x+"px";m.style.top=y+"px";m.style.maxHeight=Math.max(160,innerHeight-y-12)+"px"}
N.closeMenu=function(focus){if(!open)return;var m=$("#"+open.id),b=btnOf();if(m)m.hidden=true;if(b){b.setAttribute("aria-expanded","false");if(focus)b.focus()}open=null};
document.addEventListener("click",function(ev){var t=ev.target,b=t.closest&&t.closest("[data-mnu]");
  if(b){var id=b.dataset.mnu,was=open&&open.id===id;N.closeMenu();if(!was){open={id:id,from:b.id};place()}return}
  if(!open)return;var m=t.closest(".mnu");
  if(m&&(t.closest("[data-keep]")||!t.closest("button")))return;
  N.closeMenu();
  /* on a phone the first tap outside only closes the sheet */
  if(!m&&N.phone()&&!t.closest(".bnav")){ev.preventDefault();ev.stopImmediatePropagation()}},true);
document.addEventListener("keydown",function(e){if(!open)return;var m=$("#"+open.id);if(!m)return;
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();N.closeMenu(true);return}
  if(e.key!=="ArrowDown"&&e.key!=="ArrowUp"||/^(SELECT|INPUT)$/.test(e.target.tagName))return;var l=$$("button,select",m).filter(function(x){return x.offsetParent!==null||x.getClientRects().length}),i=l.indexOf(document.activeElement);e.preventDefault();
  l[(i+(e.key==="ArrowDown"?1:l.length-1)+(i<0&&e.key==="ArrowUp"?1:0))%l.length].focus()},true);
addEventListener("resize",function(){if(open)place()});
document.addEventListener("scroll",function(e){if(open&&open.id!=="fileMenu"&&!N.phone()&&(e.target===document||!e.target.closest||!e.target.closest(".mnu")))place()},true);
function row(id,ic,label,attr){return '<button class="mi"'+(id?' id="'+id+'"':"")+(attr||"")+'>'+(ic?PR.icon(ic):"")+'<span class="lb">'+label+'</span></button>'}

/* ---------- top bar and the phone bar ---------- */
N.paint=function(){var lb=function(t){return '<span class="lb">'+t+'</span>'};
  $("#fileBtn").innerHTML=PR.icon("file")+'<span class="lb">File</span><i class="sdot" hidden></i>'+'<svg class="car" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  $("#impPlanBtn").innerHTML=PR.icon("upload")+lb("Import a plan from Excel");$("#expPlanBtn").innerHTML=PR.icon("download")+lb("Export a plan to Excel");
  $("#bringBtn").innerHTML=PR.icon("grid")+lb("Copy from another version");
  $("#bnHome").innerHTML=PR.icon("grid",21)+"<span>Projects</span>";$("#bnMeet").innerHTML=PR.icon("mic",21)+"<span>Meeting</span>";$("#bnFile").innerHTML=PR.icon("file",21)+'<span>File</span><i class="sdot" hidden></i>';N.paintNav()};
N.paintNav=function(){var has=PR.db&&PR.db.projects.length,n=has?PR.dueItems().filter(function(x){return x.over}).length:0;
  $("#bnDue").innerHTML=PR.icon("bell",21)+"<span>Due</span>"+(n?'<i class="bd od">'+n+'</i>':"");$("#bnMeet").hidden=!has;$("#bnDue").hidden=!has;
  $("#bnHome").classList.toggle("on",!has||st.view==="portfolio");$("#expPlanBtn").hidden=!has;$("#exportBtn").hidden=!has};
N.saveDot=function(on,s){$$(".sdot").forEach(function(d){d.hidden=!on;d.className="sdot"+(s.kind==="perm"||s.kind==="conflict"?" bad":"")});var b=$("#fileBtn");if(b)b.title=s.text};

/* ---------- project toolbar ---------- */
var NAME={brief:"Summary",gantt:"Gantt",matrix:"Phase matrix",stops:"Line stops",table:"Plan table",actions:"Actions",docs:"Documents",risks:"Risks",changes:"Change control",punch:"Punch list",log:"Log",files:"Files",meet:"Meetings"};
function badge(P,g){if(!PR.isReg(g))return "";var l=PR.list(P,g),o=l.filter(function(r){return !PR.isClosed(g,r)}).length,od=l.filter(function(r){return PR.overdue(P,g,r)}).length;
  return o?'<i class="cnt'+(od?" od":"")+'" title="'+o+" open"+(od?", "+od+" overdue":"")+'">'+o+'</i>':""}
function tabBtn(P,g,cls){return '<button class="'+cls+'" data-v="'+g+'" aria-pressed="'+(st.view===g)+'">'+(cls==="mi"?'<span class="lb">'+NAME[g]+'</span>':NAME[g])+badge(P,g)+'</button>'}
var CAR='<svg class="car" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
PR.renderRibbon=function(){
  var P=PR.P(),r=$("#ribbon");if(!P||st.view==="portfolio"){if(open&&open.id!=="fileMenu")open=null;r.innerHTML="";r.hidden=true;return}
  r.hidden=false;var small=P.kind==="small",ph=N.phone(),h="";
  var main=small?["log","gantt","actions","meet"]:["gantt","actions","docs","meet"];if(ph)main=["brief"].concat(small?["log","actions"]:["gantt","actions"]);
  var all=small?["gantt","table","log","actions","risks","files","meet","docs","changes","punch"]:["gantt","table","matrix","stops","actions","docs","risks","changes","punch","log","files","meet"];
  var rest=all.filter(function(g){return main.indexOf(g)<0}),inRest=rest.indexOf(st.view)>=0,ro=0,rod=0;
  rest.forEach(function(g){if(PR.isReg(g)&&g!==st.view)PR.list(P,g).forEach(function(x){if(PR.isClosed(g,x))return;ro++;if(PR.overdue(P,g,x))rod++})});
  h+='<div class="tabs" id="viewCtl">'+main.map(function(g){return tabBtn(P,g,"tab")}).join("")+
    '<button class="tab" data-mnu="moreMenu" aria-haspopup="true" aria-expanded="false" aria-pressed="'+inRest+'">'+(inRest?NAME[st.view]+badge(P,st.view):"<span>More</span>"+(rod?'<i class="cnt od" title="'+rod+' overdue">'+rod+'</i>':""))+CAR+'</button></div>';
  h+='<div class="mnu" id="moreMenu" hidden><div id="regCtl">'+rest.map(function(g){return tabBtn(P,g,"mi")}).join("")+'</div></div>';
  /* display options: only for the plan screens */
  var plan=/^(gantt|matrix|table|stops)$/.test(st.view),disp="";
  var areas={};P.items.forEach(function(m){areas[m.area]=1});var ak=["All"].concat(Object.keys(areas).sort());if(ak.indexOf(st.area)<0)st.area="All";
  if(plan){var stages={};P.phases.forEach(function(p){stages[(p.stage||"Other")]=1});var sk=Object.keys(stages),off=0;
    if(sk.length>1&&st.view!=="stops")disp+='<h4>Stages shown</h4><div id="stageCtl">'+sk.map(function(x){var hid=!!st.hide[x.toLowerCase()];if(hid)off++;return '<button class="mi ck" data-keep data-s="'+esc(x.toLowerCase())+'" aria-pressed="'+!hid+'"><span class="lb">'+esc(x)+'</span></button>'}).join("")+'</div>';
    if(st.view==="gantt")disp+='<h4>Rows</h4><button class="mi" data-keep id="expAll">Expand all</button><button class="mi" data-keep id="colAll">Collapse all</button><button class="mi ck" data-keep id="emptyBtn" aria-pressed="'+st.empty+'">Show phases with no dates</button>'+(PR.links.count(P)?'<button class="mi ck" data-keep id="linksBtn" aria-pressed="'+st.links+'">Show links between phases</button>':"");
    if(ak.length>2)disp+='<h4>Area</h4><select id="areaSel" data-keep aria-label="Area filter">'+ak.map(function(a){return '<option value="'+esc(a)+'"'+(a===st.area?" selected":"")+'>'+(a==="All"?"All areas":esc(a))+'</option>'}).join("")+'</select>';
    if(st.area!=="All")off++}
  h+='<div class="rtools">';
  if(st.view==="gantt")h+='<div class="segm" id="zoomCtl" role="group" aria-label="Timescale">'+[[2.2,"Quarters"],[5,"Weeks"],[11,"Days"]].map(function(z){return '<button data-z="'+z[0]+'" aria-pressed="'+(st.ppd===z[0])+'">'+z[1]+'</button>'}).join("")+'</div>';
  if(disp)h+='<button class="tb" data-mnu="dispMenu" aria-haspopup="true" aria-expanded="false">'+PR.icon("layers",16)+'<span>Display</span>'+(off?'<i class="cnt" title="Something is hidden">'+off+'</i>':"")+CAR+'</button><div class="mnu" id="dispMenu" hidden>'+disp+'</div>';
  if(!(ph&&st.view==="gantt")){h+='<button class="tb" data-mnu="projMenu" aria-haspopup="true" aria-expanded="false"><span>Project</span>'+CAR+'</button><div class="mnu" id="projMenu" hidden><button class="mi" id="editPhases">Phases</button><button class="mi" id="editProj">Project info</button><button class="mi" id="ragBtn">Project status</button><hr><button class="mi" id="presentBtn">Present</button></div>';
  if(!PR.isReg(st.view))h+='<button class="tb pri" id="addItem">+ Add '+esc(PR.L(P).toLowerCase())+'</button>'}h+='</div>';
  var ae=document.activeElement,fk=ae&&ae.closest&&ae.closest(".ribbon .mnu")?(ae.id?"#"+ae.id:ae.dataset.s?'[data-s="'+ae.dataset.s+'"]':""):"";
  r.innerHTML=h;if(open&&open.id!=="fileMenu")place();if(fk){var fe=$(fk);if(fe)fe.focus({preventScroll:true})}};

/* ---------- lists behind a number ---------- */
function phaseItem(P,m,k,d,sub){var p=m.ph[k];return {key:"ph:"+m.id+":"+k,kind:"phase",P:P,title:(P.rows==="task"?m.name:m.name+" · "+P.phases[k].name),sub:sub||"",d:d,over:d<TODAY,owner:[p.exec,p.co].filter(Boolean).join(", "),nav:{proj:P.id,m:m.id,p:k}}}
function eachPhase(fn,only){PR.db.projects.forEach(function(P){if(only&&P!==only)return;P.items.forEach(function(m){m.ph.forEach(function(p,k){if(num(p.s)&&num(p.e)&&!/^(done|n\/a)$/i.test(p.status||""))fn(P,m,k,p)})})})}
function byDate(a,b){return (a.d==null?9e9:a.d)-(b.d==null?9e9:b.d)}
N.lists=function(only){var due=PR.dueItems({days:0}).filter(function(x){return x.over&&(!only||x.P===only)}),a=PR.monthStart(TODAY),b=PR.monthEnd(TODAY)-1,month=[];
  eachPhase(function(P,m,k,p){if(p.e>=a&&p.e<=b&&!PR.isLate(p))month.push(phaseItem(P,m,k,p.e,"finishes"))},only);month.sort(byDate);
  return {late:due.filter(function(x){return x.kind==="phase"}),month:month,over:due.filter(function(x){return x.kind!=="phase"})}};
function ul(l,max,hideP){if(!l.length)return "";max=max||999;return '<ul class="alist">'+l.slice(0,max).map(function(x){return PR.dueLi(hideP?Object.assign({},x,{P:{name:""}}):x)}).join("")+'</ul>'+(l.length>max?'<button class="tb" data-seeall="1">See all '+l.length+'</button>':"")}
N.listDialog=function(title,l){var md=PR.modal({title:title,wide:true,noFocus:true,body:l.length?ul(l):'<p class="empty">Nothing here.</p>',buttons:[{label:"Close",kind:"pri"}]});
  function go(e){var li=e.target.closest("[data-nav]");if(li){md.close();PR.go(JSON.parse(li.dataset.nav))}}md.body.addEventListener("click",go);md.body.addEventListener("keydown",function(e){if(e.key==="Enter")go(e)})};

/* ---------- all projects ---------- */
function nextStep(P){var best=null;eachPhase(function(Q,m,k,p){if(p.e<TODAY||PR.isLate(p))return;if(!best||p.e<best.p.e)best={m:m,k:k,p:p}},P);return best}
function span(P){var a=null,b=null;P.items.forEach(function(m){if(m.first!=null){a=a==null?m.first:Math.min(a,m.first);b=b==null?m.last:Math.max(b,m.last)}});return {a:a,b:b}}
N.home=function(){
  var db=PR.db,pv=st.pview||"over",tabs='<div class="hometabs"><div class="tabs">'+[["over","Projects"],["tl","Timeline"],["work","Workload"],["site","Site availability"]].map(function(t){return '<button class="tab" data-pv="'+t[0]+'" aria-pressed="'+(pv===t[0])+'">'+t[1]+'</button>'}).join("")+'</div><div class="rtools"><button class="tb" id="showBtn">'+PR.icon("star",16)+'<span>Year showcase</span></button><button class="tb pri" id="newProj3">+ New project</button></div></div>';
  $("#legend").innerHTML="";
  if(pv!=="over"){$("#nn").innerHTML="";if(pv==="site")PR.renderSite();else if(pv==="tl")PR.renderMulti();else N.work();$("#main").insertAdjacentHTML("afterbegin",tabs);return}
  var L=N.lists(),T=[["late","Late phases",L.late],["month","Finishing this month",L.month],["over","Overdue records",L.over]],h=tabs;
  h+='<div class="tiles">'+T.map(function(t){return '<button class="tile'+(t[0]!=="month"&&t[2].length?" bad":"")+'" data-tile="'+t[0]+'" aria-expanded="'+(st.tile===t[0])+'"><b>'+t[2].length+'</b><span>'+t[1]+'</span></button>'}).join("")+'</div>';
  var cur=T.filter(function(t){return t[0]===st.tile})[0];
  if(cur)h+='<section class="box tlist"><h2>'+cur[1]+'</h2>'+(cur[2].length?ul(cur[2],40):'<p class="empty">'+(cur[0]==="late"?"No phase is late.":cur[0]==="month"?"No phase finishes this month.":"No action, document or other record is overdue.")+'</p>')+'</section>';
  h+='<div class="plistn" role="list"><div class="prow ph" aria-hidden="true"><span>Project</span><span>Progress</span><span>Next to finish</span><span class="n">Late</span><span class="n">Overdue</span><span>Dates</span></div>'+db.projects.map(function(P){
    var hl=PR.health(P),pc=PR.pctProject(P),nx=nextStep(P),sp=span(P),lt=L.late.filter(function(x){return x.P===P}).length,ov=L.over.filter(function(x){return x.P===P}).length,k=PR.kpi(P);
    return '<div class="prow" role="listitem" data-proj="'+P.id+'" tabindex="0"><div class="pn"><b>'+esc(P.name)+'</b><span class="badge '+hl.k+'" title="'+esc(hl.tip)+'">'+esc(hl.t)+'</span><small>'+esc(k.n+" "+PR.L(P).toLowerCase()+s(k.n))+(P.owner?' · <span>'+esc(P.owner)+'</span>':"")+'</small>'+(P.ragNote?'<small class="rnote">'+esc(P.ragNote)+'</small>':"")+'</div>'+
      '<div class="pp"><i><u style="width:'+(pc||0)+'%"></u></i><b>'+(pc==null?"–":pc+"%")+'</b></div>'+
      '<div class="px">'+(nx?'<b>'+esc(P.rows==="task"?nx.m.name:P.phases[nx.k].name)+'</b><small>'+fmt(nx.p.e)+(P.rows==="task"?"":' · <span>'+esc(nx.m.name)+'</span>')+'</small>':'<small>'+(sp.a==null?"Not scheduled yet":"Nothing left to finish")+'</small>')+'</div>'+
      '<div class="n'+(lt?" red":"")+'"><b>'+lt+'</b><span class="ml">late</span></div><div class="n'+(ov?" red":"")+'"><b>'+ov+'</b><span class="ml">overdue</span></div><div class="pd"><small>'+(sp.a==null?"–":'<span>'+fmtY(sp.a)+' –</span> <span>'+fmtY(sp.b)+'</span>')+'</small></div></div>'}).join("")+'</div>';
  if(!N.phone()&&db.projects.some(function(P){return P.items.length}))h+=PR.overview();
  $("#main").innerHTML=h;PR.renderNN(db.projects.map(function(P){return {P:P}}))};

/* ---------- workload: open work per person, company or team, week by week ---------- */
var W=st.work={by:ls("prn-wl-by","who"),max:Math.max(1,+ls("prn-wl-max","4")||4)},WEEKS=12,cellsW={};
function split(v){return String(v||"").split(/\s*[,;\/]\s*/).map(function(x){return x.trim()}).filter(Boolean)}
/* "Executed by: Vendor" plus a company name means the company; a real name plus a company counts for both */
var ROLE=/^(vendor|supplier|contractor|internal|in-house|供应商|承包商|内部)?$/i;
function uniq(a){var s={};return a.filter(function(x){var k=x.toLowerCase();if(s[k])return false;s[k]=1;return true})}
N.workModel=function(by){var w0=PR.mondayOf(TODAY),R={},NO="\u0000";
  function add(who,it,a,b){var key=who===NO?NO:who.toLowerCase(),r=R[key]=R[key]||{name:who,late:[],w:[],tot:0};for(var i=0;i<WEEKS;i++)r.w[i]=r.w[i]||[];
    var hit=false;if(it.over){r.late.push(it);hit=true;if(b==null||b<TODAY){r.tot++;return}}for(i=0;i<WEEKS;i++){var x=w0+i*7,y=x+6;if(a<=y&&b>=x){r.w[i].push(it);hit=true}}if(hit)r.tot++}
  var teams={};(PR.db.settings.teams||[]).forEach(function(t){teams[t.toLowerCase()]=t});
  eachPhase(function(P,m,k,p){var late=PR.isLate(p),it=phaseItem(P,m,k,late&&p.e>=TODAY?p.s:p.e,late?"late":"finishes");it.over=late;var hold=/^on hold$/i.test(p.status||"");if(hold&&!late)return;
    var who=by==="team"?p.teams.slice():p.co&&ROLE.test(p.exec||"")?split(p.co):split(p.exec).concat(split(p.co));who=uniq(who);if(!who.length)who=[NO];who.forEach(function(x){add(x,it,Math.max(p.s,TODAY),hold?null:p.e)})});
  PR.db.projects.forEach(function(P){PR.REGS.forEach(function(g){if(g==="files"||g==="meet")return;PR.list(P,g).forEach(function(r){if(PR.isClosed(g,r))return;var e=PR.effDue(P,g,r);if(e.d==null)return;
    var o=uniq(split(r.owner));if(by==="team")o=o.map(function(x){return teams[x.toLowerCase()]}).filter(Boolean);if(!o.length)o=[NO];
    var f=r.item&&PR.findItem(P,r.item),it={key:g+":"+r.id,kind:g,P:P,title:PR.recTitle(g,r),sub:f?f.name:"",d:e.d,over:e.d<TODAY,owner:r.owner||"",nav:{proj:P.id,view:g,hl:r.id}};o.forEach(function(x){add(x,it,e.d,e.d<TODAY?null:e.d)})})})});
  var l=Object.keys(R).map(function(k){return R[k]}).filter(function(r){return r.tot});l.forEach(function(r){r.no=r.name===NO;r.peak=Math.max.apply(null,r.w.map(function(x){return x.length}))});
  l.sort(function(a,b){return a.no-b.no||b.peak-a.peak||b.late.length-a.late.length||b.tot-a.tot});return {w0:w0,rows:l}};
N.work=function(){var M=N.workModel(W.by),h='<section class="over wl2"><div class="wlh"><div><h2>Workload</h2><p class="sub">Open phases and records per week. A phase counts in every week it runs; a record counts in the week it is due. Phases on hold are left out. Press a number to see the list.</p></div>'+
    '<div class="wlc"><div class="segm" role="group" aria-label="Group by">'+[["who","Person or company"],["team","Team"]].map(function(x){return '<button data-wby="'+x[0]+'" aria-pressed="'+(W.by===x[0])+'">'+x[1]+'</button>'}).join("")+'</div><label class="wlm"><span>Busy from</span><input type="number" id="wlMax" min="1" max="50" value="'+W.max+'" aria-label="Busy from this many at once"><span>at once</span></label></div></div>';
  cellsW={};if(!M.rows.length){$("#main").innerHTML=h+'<p class="empty">No open work with dates in the next 12 weeks.</p></section>';return}
  var busy=M.rows.filter(function(r){return !r.no&&r.peak>=W.max});
  h+='<p class="wls">'+(busy.length?'<span>At or over the busy level in the next 12 weeks:</span> <b class="red">'+busy.length+'</b>':'<span>Nobody reaches the busy level in the next 12 weeks</span>')+'</p>';
  h+='<div class="wlt"><table><thead><tr><th class="wn">'+(W.by==="team"?"Team":"Person or company")+'</th><th>Late</th>';for(var i=0;i<WEEKS;i++)h+='<th'+(i===0?' class="nowk"':"")+'>'+(i===0?"This week":fmt(M.w0+i*7))+'</th>';h+='</tr></thead><tbody>';
  M.rows.forEach(function(r,ri){var nm=r.no?"Not set":r.name;h+='<tr'+(r.no?' class="nos"':"")+'><th class="wn" scope="row">'+(r.no?"Not set":esc(nm))+'</th>';
    var cell=function(l,cls,tip){if(!l.length)return '<td></td>';var id=ri+"_"+Object.keys(cellsW).length;cellsW[id]={t:nm+" · "+tip,l:l};return '<td><button class="wc '+cls+'" data-wc="'+id+'" aria-label="'+esc(nm+" · "+tip+" · "+l.length)+'">'+l.length+'</button></td>'};
    h+=cell(r.late,"l","Late");r.w.forEach(function(l,i){var a=M.w0+i*7;h+=cell(l,r.no?"z":l.length>=W.max?"hi":l.length>=W.max-1&&W.max>2?"md":"lo",fmt(a)+" – "+fmt(a+6))});h+='</tr>'});
  $("#main").innerHTML=h+'</tbody></table></div><p class="sub lgd"><i class="wc hi"></i><span>Busy</span><i class="wc md"></i><span>Nearly busy</span><i class="wc lo"></i><span>Fine</span><i class="wc l"></i><span>Late work still open</span></p></section>'};

/* ---------- phone: one project on one screen ---------- */
N.brief=function(P){var L=N.lists(P),soon=[];
  eachPhase(function(Q,m,k,p){if(PR.isLate(p))return;if(p.s>TODAY&&p.s<=TODAY+28)soon.push(phaseItem(P,m,k,p.s,"starts"));else if(p.s<=TODAY&&p.e<=TODAY+28)soon.push(phaseItem(P,m,k,p.e,"finishes"))},P);soon.sort(byDate);
  var sec=function(t,l,none,red){return '<section class="box" data-k="'+(l===L.late?"late":l===L.over?"over":"")+'"><h2'+(red&&l.length?' class="red"':"")+'>'+t+(l.length?' <i class="cnt'+(red?" od":"")+'">'+l.length+'</i>':"")+'</h2>'+(l.length?ul(l,l===soon?99:15,true):'<p class="empty">'+none+'</p>')+'</section>'};
  var ph=P.phases.map(function(f,i){var n=0,dn=0,acc=0,late=false;P.items.forEach(function(m){var p=m.ph[i];if(!p||!num(p.s)||/^n\/a$/i.test(p.status||""))return;n++;var c=PR.pctOf(p);acc+=c?c.v:0;if(/^done$/i.test(p.status||""))dn++;if(PR.isLate(p))late=true});
    if(!n)return "";var v=Math.round(acc/n);return '<li><span>'+esc(f.name)+'</span><i><u class="'+(late?"late":dn===n?"ok":"")+'" style="width:'+v+'%"></u></i><b>'+(dn===n?"Done":v+"%")+'</b></li>'}).join("");
  $("#main").innerHTML='<div class="brief">'+(P.items.length?"":'<p class="empty">Nothing planned yet. Use the blue button to add the first '+esc(PR.L(P).toLowerCase())+'.</p>')+sec("Late phases",L.late,"No phase is late.",true)+sec("Overdue records",L.over,"No action, document or other record is overdue.",true)+sec("Next 4 weeks",soon,"Nothing starts or finishes in the next 4 weeks.")+
    (ph?'<section class="box"><h2>Progress by phase</h2><ul class="phl">'+ph+'</ul></section>':"")+'</div>'};

/* ---------- bring projects from another version of the app in the same browser (read only there) ---------- */
var VERS=[["project-roadmap-ai","Docs version"],["project-roadmap-app","Main version"],["project-roadmap-team","Team version"]];
function peek(name){return new Promise(function(res){var made=false,q;try{q=indexedDB.open(name)}catch(e){res(null);return}
  q.onupgradeneeded=function(){made=true;q.transaction.abort()};q.onerror=function(){res(null)};q.onblocked=function(){res(null)};
  q.onsuccess=function(){var d=q.result;if(made||!d.objectStoreNames.contains("kv")){d.close();res(null);return}
    try{var t=d.transaction("kv","readonly"),s=t.objectStore("kv"),a=s.get("draft"),b=s.get("bases"),c=s.get("fh");
      t.oncomplete=function(){d.close();res(newest(a.result,b.result,c.result))};t.onerror=t.onabort=function(){d.close();res(null)}}catch(e){d.close();res(null)}}})}
/* that version keeps the last edits (draft) and what its Excel file held when last read (bases). Unsaved edits of the same file win, else the file */
function newest(dr,ba,fh){var db=null,file=(fh&&fh.name)||(ba&&ba.file)||"";
  var useBase=ba&&(ba.W||ba.BR)&&(!fh||ba.file===fh.name)&&!(dr&&dr.dirty&&(dr.file==null||dr.file===ba.file));
  if(useBase)try{db=PR.sync.unflat(ba.W||ba.BR,PR.emptyDb())}catch(e){db=null}
  if(!db||!db.projects.length)try{db=JSON.parse(dr.json);file=dr.file||file}catch(e){db=null}
  return db&&db.projects&&db.projects.length?{db:db,file:file}:null}
/* add projects next to what is here. Projects already here are skipped, or replaced when asked. Undo reverts it */
N.copyIn=function(src,replace){src=JSON.parse(JSON.stringify(src));PR.fixShape(src);PR.flushHistory();var db=PR.db,add=0,rep=0,skip=0;
  if(!db.projects.length){db.settings=src.settings;db.assets=src.assets;db.astops=src.astops;db.projects=src.projects;add=src.projects.length}
  else{var am={},key=function(a){return [a.bld,a.line,a.name].join("|").toLowerCase()};
    src.assets.forEach(function(a){var h=db.assets.filter(function(x){return x.id===a.id||key(x)===key(a)})[0];if(h)am[a.id]=h.id;else{am[a.id]=a.id;db.assets.push(a);src.astops.forEach(function(x){if(x.a===a.id)db.astops.push(x)})}});
    var S=db.settings,T=src.settings;S.stages=S.stages||[];(T.stages||[]).forEach(function(g){if(!S.stages.some(function(x){return x.name.toLowerCase()===String(g.name).toLowerCase()}))S.stages.push(g)});
    (T.fields||[]).forEach(function(f){if(!(S.fields||[]).some(function(x){return x.id===f.id}))S.fields.push(f)});
    src.projects.forEach(function(P){P.items.forEach(function(m){m.stops=(m.stops||[]).map(function(x){return am[x]}).filter(Boolean)});
      var ix=-1;db.projects.forEach(function(x,i){if(x.id===P.id)ix=i});
      if(ix>=0){if(replace){db.projects[ix]=P;rep++}else skip++}else{P.name=PR.uniqueName(db.projects,P.name);db.projects.push(P);add++}})}
  PR.fixShape(db);st.view="portfolio";st.pview="over";st.projId=db.projects[0]&&db.projects[0].id;st.open=null;
  if(add||rep)PR.changed("Copied projects from another version",{now:true});else PR.renderAll();
  PR.toast([add?"Copied "+add+" project"+s(add)+".":"",rep?"Replaced "+rep+" project"+s(rep)+".":"",skip?"Left "+skip+" project"+s(skip)+" as already here.":"",add||rep?(ST.fh?"Undo reverts it.":"Save once to create the Excel file of this version."):""].filter(Boolean).join(" "));return {add:add,rep:rep,skip:skip}};
function readFile(f){return f.arrayBuffer().then(PR.xlsx.parse).then(function(r){return r.db})}
N.bring=function(){return Promise.all(VERS.map(function(v){return peek(v[0])})).then(function(r){var f=[],src=null;r.forEach(function(x,i){if(x)f.push({n:VERS[i][1],db:x.db,file:x.file})});
  var opt=function(i,on,t,small){return '<label><input type="radio" name="brv" value="'+i+'"'+(on?" checked":"")+'><span><b>'+t+'</b>'+small+'</span></label>'};
  var md=PR.modal({title:"Copy from another version",noFocus:true,body:'<p>The projects are copied here. That version and its Excel file stay as they are. After the copy, the two are separate.</p><div class="radios">'+f.map(function(x,i){return opt(i,i===0,x.n,'<small>'+x.db.projects.length+" project"+s(x.db.projects.length)+(x.file?' · <span data-noi18n>'+esc(x.file)+'</span>':"")+'</small><small data-noi18n>'+esc(x.db.projects.slice(0,6).map(function(p){return p.name}).join(", "))+(x.db.projects.length>6?" …":"")+'</small>')}).join("")+
      opt("file",!f.length,"A master Excel file",'<small>Its projects are read once; nothing is written to it.</small><input type="file" id="brFile" accept=".xlsx,.xlsm">')+'</div>'+
      (PR.db.projects.length?'<label class="chk brr"><input type="checkbox" id="brRep"> <span>Replace the projects that are already here with the copy</span></label>':""),
    buttons:[{label:"Cancel"},{label:"Copy here",kind:"pri",onClick:function(m){var v=$('input[name="brv"]:checked',m.body).value,rep=$("#brRep"),re=!!(rep&&rep.checked),fi=$("#brFile").files[0];
      if(v!=="file"){m.close();N.copyIn(f[+v].db,re);return false}
      if(!fi){PR.toast("Choose the Excel file first.","err");return false}
      readFile(fi).then(function(db){m.close();N.copyIn(db,re)}).catch(function(){PR.toast("This Excel file is not a Project Roadmap master file.","err")});return false}}]});
  md.body.addEventListener("change",function(e){if(e.target.id==="brFile"){var q=$('input[name="brv"][value="file"]',md.body);if(q)q.checked=true}})})};
/* opening the master file of another version: working in it would change that version too, so ask */
ST.openPicker=async function(){var hs=await window.showOpenFilePicker({types:[{description:"Excel workbook",accept:{"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[".xlsx",".xlsm"]}}],multiple:false}),h=hs[0];
  if(/^Project_Roadmap_(Master|Team)/i.test(h.name)){var a=await new Promise(function(res){var d=false,ans=function(x){return function(){d=true;res(x)}};PR.modal({title:"This file belongs to another version",noFocus:true,onClose:function(){if(!d)res("no")},
      body:'<p><b data-noi18n>'+esc(h.name)+'</b></p><p>Copy its projects here and leave the file as it is, or work in this file. If you work in it, every change you save here also appears in the other version.</p>',
      buttons:[{label:"Cancel",onClick:ans("no")},{label:"Work in this file",onClick:ans("work")},{label:"Copy its projects here",kind:"pri",onClick:ans("copy")}]})});
    if(a!=="work"){if(a==="copy")N.copyIn(await readFile(await h.getFile()),false);throw {name:"AbortError"}}}
  return ST.attach(h)};

/* the worked example also shows the three numbers, a busy week and a small project */
var sm0=PR.sample;PR.sample=function(){var db=sm0.apply(this,arguments),A=db.projects[0],end=PR.monthEnd(TODAY)-1,T=TODAY;
  var c=A.items[1];if(c)for(var i=0;i<c.ph.length;i++)if(num(c.ph[i].s)&&c.ph[i].e>=T&&c.ph[i].s<=T){c.ph[i].status="Delayed";c.ph[i].notes="Drives arrive three weeks late";break}
  var S=PR.newProject("Spare parts made locally",null,"small");S.owner="Maintenance lead";S.site="Workshop";
  [["Guide rail for the cartoner",-20,-6,0],["Sealing plate for the blister machine",-9,4,1],["Conveyor sprockets",-4,9,2],["Pusher arm for the case packer",-2,16,1]].forEach(function(x){var it=PR.newItem(S,x[0]);it.lead="Maintenance lead";
    [0,1,2,3].forEach(function(k){var p=it.ph[k],a=T+x[1]+k*4,b=a+(k===2?x[2]-x[1]-6>6?x[2]-x[1]-6:6:4);p.s=a;p.e=b;p.exec="Workshop";p.teams=["Maintenance"];p.status=b<T?"Done":a<=T?"In progress":"Not started"});S.items.push(it)});
  var f=S.items[0].ph[4];f.s=T-1;f.e=Math.max(T,Math.min(end,T+2));f.exec="Workshop";f.teams=["Maintenance"];f.status="In progress";
  var r=PR.newRec("log",S.items[1].id,"");r.kind="Problem";r.title="First plate failed the hardness test, new steel ordered";r.owner="Maintenance";r.date=T-2;r.due=T+3;S.log.push(r);
  db.projects.push(S);PR.fixShape(db);return db};

/* ---------- clicks ---------- */
document.addEventListener("click",function(ev){var t=ev.target;if(!t.closest)return;
  if(t.closest("#bringBtn,#wBring")){N.bring();return}
  if(t.closest("#wImp")){PR.planImport.pick();return}
  if(t.closest("#ragBtn")&&PR.P()){PR.ragDialog(PR.P());return}
  var b=t.closest("[data-bn]");if(b){if(b.dataset.bn==="due")PR.alertsDialog();else PR.meetDialog();return}
  if(t.closest("[data-seeall]")){var ph=st.view==="brief"&&PR.P(),LL=N.lists(ph||null),bx=t.closest("section"),k=ph?(bx.dataset.k||""):st.tile;if(LL[k])N.listDialog({late:"Late phases",month:"Finishing this month",over:"Overdue records"}[k],LL[k]);return}
  var ti=t.closest("[data-tile]");if(ti){st.tile=st.tile===ti.dataset.tile?null:ti.dataset.tile;PR.renderAll();var nb=$('[data-tile="'+ti.dataset.tile+'"]');if(nb)nb.focus({preventScroll:true});return}
  var wb=t.closest("[data-wby]");if(wb){W.by=wb.dataset.wby;lss("prn-wl-by",W.by);PR.renderAll();return}
  var wc=t.closest("[data-wc]");if(wc&&cellsW[wc.dataset.wc]){var c=cellsW[wc.dataset.wc];N.listDialog(c.t,c.l.slice().sort(byDate))}});
document.addEventListener("change",function(e){if(e.target.id==="wlMax"){W.max=Math.max(1,Math.min(50,Math.round(+e.target.value)||1));lss("prn-wl-max",W.max);PR.renderAll()}});
var pb=PR.paintBell;PR.paintBell=function(){pb();N.paintNav()};
})();
