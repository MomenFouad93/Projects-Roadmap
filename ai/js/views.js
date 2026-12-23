/* Project Roadmap: screens (portfolio, Gantt, phase matrix, line stops, table, actions). */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,fmt=PR.fmt,fmtY=PR.fmtY,fmtP=PR.fmtP,MON=PR.MON,dt=PR.dt;
var st=PR.st={view:"gantt",projId:null,hide:{},ppd:5,area:"All",collapsed:{},empty:false,open:null,focus:null,actDone:false,table:null,links:true,hl:null};
PR.isReg=function(v){return PR.REGS.indexOf(v)>=0};
PR.P=function(){return PR.db&&PR.findProject(st.projId)};
PR.shown=function(P,i){return !st.hide[(P.phases[i].stage||"").toLowerCase()]};
function shown(P,i){return PR.shown(P,i)}
function items(P){return P.items.filter(function(m){return st.area==="All"||m.area===st.area})}
PR.visibleItems=items;
function dur(a,b){var d=PR.cal.durN(a,b);return d+(d===1?" day":" days")}
var STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><polygon fill="#F55B41" points="12,0 14.3,6.5 20.5,3.5 17.5,9.7 24,12 17.5,14.3 20.5,20.5 14.3,17.5 12,24 9.7,17.5 3.5,20.5 6.5,14.3 0,12 6.5,9.7 3.5,3.5 9.7,6.5"/></svg>';

/* ---------- timeline helpers ---------- */
function lanes(P,m){var L={},ends=[],list=[];m.ph.forEach(function(p,i){if(num(p.s)&&shown(P,i))list.push({i:i,s:p.s,e:p.e})});
  list.sort(function(a,b){return a.s-b.s||a.i-b.i});list.forEach(function(it){var k=0;while(k<ends.length&&ends[k]>=it.s)k++;ends[k]=it.e;L[it.i]=k});return {L:L,n:Math.max(1,ends.length)}}
PR.lanes=lanes;
PR.rangeOf=function(P,list){var lo=[TODAY],hi=[TODAY];
  list.forEach(function(m){m.ph.forEach(function(p,i){if(num(p.s)&&shown(P,i)){lo.push(p.s);hi.push(p.e)}});if(m.stop){lo.push(m.stop.s);hi.push(m.stop.e)}});
  return {a:PR.monthStart(Math.min.apply(null,lo)),b:PR.monthEnd(Math.max.apply(null,hi))}};
PR.months=function(rg){var out=[],d=dt(rg.a),y=d.getUTCFullYear(),mo=d.getUTCMonth();
  for(var g=0;g<120;g++){var ms=PR.dayOf(y,mo,1);if(ms>=rg.b)break;out.push({d:ms,label:MON[mo],y:y,m:mo});mo++;if(mo>11){mo=0;y++}}return out};
var rangeOf=PR.rangeOf,months=PR.months;

/* ---------- chrome: side list, header, ribbon ---------- */
function renderSide(){
  var db=PR.db,h='<button class="sd go'+(st.view==="portfolio"?" on":"")+'" data-go="portfolio">'+PR.icon("grid",17)+'<span class="nm">All projects</span><i>'+db.projects.length+'</i></button><div class="sdh">Projects</div>';
  db.projects.forEach(function(P){var k=PR.kpi(P),pc=pctProject(P),hl=PR.health(P);
    h+='<button class="sd'+(st.view!=="portfolio"&&P.id===st.projId?" on":"")+'" data-proj="'+P.id+'" title="'+esc(hl.t)+'"><span class="hd '+hl.k+'"></span><span class="nm">'+esc(P.name)+'</span><i>'+k.n+'</i><em><b style="width:'+(pc||0)+'%"></b></em></button>'});
  h+='<button class="sd add" id="newProj">'+PR.icon("plus",16)+'<span class="nm">New project</span></button>';
  $("#side").innerHTML=h}
PR.renderSide=renderSide;
function pctProject(P){var tot=0,acc=0;P.items.forEach(function(m){m.ph.forEach(function(p){if(!num(p.s))return;var c=PR.pctOf(p);if(c){var d=p.e-p.s+1;tot+=d;acc+=d*c.v}})});return tot?Math.round(acc/tot):null}
PR.pctProject=pctProject;
function gates(P){
  var h="";P.phases.forEach(function(ph,i){if(!shown(P,i))return;var n=0,done=0,acc=0,late=false,act=false;
    P.items.forEach(function(m){var p=m.ph[i];if(!p||!num(p.s))return;if(/^n\/a$/i.test(p.status||""))return;n++;var c=PR.pctOf(p),v=c?c.v:0;if(/^done$/i.test(p.status||""))done++;acc+=v;if(PR.isLate(p))late=true;if(v>0&&v<100||/^in progress$/i.test(p.status||""))act=true});
    var pc=n?Math.round(acc/n):0,k=!n?"none":done===n?"done":late?"late":(act||pc>0)?"act":"";
    var sm=!n?"No dates":done===n?"Done":late?"Late "+pc+"%":pc+"%";
    h+='<div class="gate '+k+'" style="--p:'+(k==="done"?100:pc)+'%" title="'+esc(ph.name+": "+(n?done+" of "+n+" done":"no dates yet"))+'"><span class="gf"></span><b>'+esc(ph.short||ph.name)+'</b><small>'+sm+'</small></div>'});
  return h}
PR.renderHead=function(){
  var P=PR.P(),sty=PR.STY();document.body.dataset.style=sty;
  var brand=$("#brand"),bd=$("#pBadge"),gt=$("#gates"),cr=$("#crumb");
  var viewName={gantt:"Gantt",matrix:"Phase matrix",stops:"Line stops",table:"Plan table",actions:"Actions",docs:"Documents",risks:"Risks and issues",changes:"Change control",punch:"Punch list",log:"Follow-up log",files:"Files",meet:"Meetings"};var rn=$("#ragNote");rn.hidden=true;
  if(!P||st.view==="portfolio"){var n=PR.db.projects.length;
    brand.innerHTML=sty==="servier"?STAR+"<b>SERVIER</b><i>moved by you</i>":"Portfolio";$("#pTitle").textContent="All projects";document.title="Project Roadmap";
    bd.hidden=true;gt.hidden=true;gt.innerHTML="";cr.innerHTML="<b>Portfolio</b>";
    var tot=PR.db.projects.reduce(function(a,p){return a+p.items.length},0),del=PR.db.projects.reduce(function(a,p){return a+PR.kpi(p).del},0),oa=0;PR.db.projects.forEach(function(p){p.actions.forEach(function(x){if(x.status!=="Done")oa++})});
    $("#pSub").textContent=n+" project"+(n===1?"":"s")+" and "+tot+" "+PR.db.settings.itemLabel.toLowerCase()+"s in one master file";
    var odn=PR.dueItems?PR.dueItems().filter(function(x){return x.over}).length:0;
    $("#kpis").innerHTML=[["Projects",n],[esc(PR.db.settings.itemLabel)+"s",tot],["Late phases",del,del?"red":""],["Open actions",oa],["Overdue items",odn,odn?"red":""]].map(kp).join("");$("#projHead").classList.add("flat");return}
  $("#projHead").classList.remove("flat");
  brand.innerHTML=sty==="servier"?STAR+"<b>SERVIER</b><i>moved by you</i>":esc(P.company||"Project");
  $("#pTitle").textContent=P.name;document.title=P.name+" | Project Roadmap";
  var hl=PR.health(P);bd.className="badge "+hl.k+(hl.manual?" man":"");bd.textContent=hl.t;bd.title=hl.tip+"\nClick to set the project status and a comment.";bd.hidden=false;bd.setAttribute("role","button");bd.tabIndex=0;
  if(P.ragNote){rn.hidden=false;rn.innerHTML='<b>Status note'+(num(P.ragAt)?" ("+fmt(P.ragAt)+")":"")+':</b> '+esc(P.ragNote)}
  cr.innerHTML='Portfolio<span>/</span>'+esc(P.name)+'<span>/</span><b>'+(viewName[st.view]||"")+'</b>';
  $("#pSub").textContent=[sty==="servier"?P.company:"",P.site,P.owner,P.updated!=null?"Updated "+fmtY(P.updated):""].filter(Boolean).join("  |  ");
  if(P.kind==="small"){var k0=PR.kpi(P),ol=P.log.filter(function(x){return !PR.isClosed("log",x)}).length,oa=P.actions.filter(function(x){return x.status!=="Done"}).length,pr=P.log.filter(function(x){return x.kind==="Problem"&&!PR.isClosed("log",x)}).length;
    $("#kpis").innerHTML=[["Topics",k0.n],["Open log items",ol],["Open problems",pr,pr?"red":""],["Open actions",oa]].concat(k0.bud?[["Budget",PR.money(k0.bud)]]:[]).concat(k0.spent?[["Spent",PR.money(k0.spent)]]:[]).map(kp).join("");var g0=P.items.length?gates(P):"";gt.innerHTML=g0;gt.hidden=!g0;return}
  var k=PR.kpi(P),pp=pctProject(P),it=[[esc(PR.L(P))+"s",k.n],["Budget","EUR"===PR.db.settings.currency?"EUR "+Math.round(k.bud).toLocaleString("en-US"):PR.money(k.bud)]];
  if(k.spent)it.push(["Spent",PR.money(k.spent)]);
  it.push(["Lines stopped now",k.stopNow,k.stopNow?"red":""],["Longest stop",k.longest?k.longest+" wks":"-"],["Next ready",k.next?fmt(k.next.ready):"-"]);
  if(pp!=null)it.push(["Time elapsed",pp+"%"]);if(k.del)it.push(["Late phases",k.del,"red"]);
  $("#kpis").innerHTML=it.map(kp).join("");
  var gh=P.items.length?gates(P):"";gt.innerHTML=gh;gt.hidden=!gh};
function kp(x){return '<div class="'+(x[2]||"")+'"><span>'+x[0]+'</span><b>'+esc(x[1])+'</b></div>'}
function seg(id,arr,cur,attr){return '<div class="rg"><div class="row1" id="'+id+'">'+arr.map(function(o){return '<button class="tb" data-'+attr+'="'+o[0]+'" aria-pressed="'+(String(cur)===String(o[0]))+'">'+o[1]+'</button>'}).join("")+'</div><div class="lbl">'+arguments[4]+'</div></div>'}
PR.renderRibbon=function(){
  var P=PR.P(),r=$("#ribbon");if(!P||st.view==="portfolio"){r.innerHTML="";r.hidden=true;return}
  r.hidden=false;var L=PR.db.settings.itemLabel,h="";
  var small=P.kind==="small";h+=seg("viewCtl",small?[["gantt","Gantt"],["table","Plan table"]]:[["gantt","Gantt"],["matrix","Phase matrix"],["stops","Line stops"],["table","Plan table"]],st.view,"v","View");
  h+='<div class="rg"><div class="row1" id="regCtl">'+(small?["log","actions","risks","files","meet"].concat(["docs","changes","punch"].filter(function(g){return PR.list(P,g).length||st.view===g})):PR.REGS).map(function(g){var open=PR.list(P,g).filter(function(r){return !PR.isClosed(g,r)}).length,od=PR.list(P,g).filter(function(r){return PR.overdue(P,g,r)}).length;
    return '<button class="tb" data-v="'+g+'" aria-pressed="'+(st.view===g)+'">'+{actions:"Actions",docs:"Documents",risks:"Risks",changes:"Change control",punch:"Punch list",log:"Log",files:"Files",meet:"Meetings"}[g]+(open?'<i class="cnt'+(od?" od":"")+'" title="'+open+' open'+(od?", "+od+" overdue":"")+'">'+open+'</i>':"")+'</button>'}).join("")+'</div><div class="lbl">Registers</div></div>';
  var stages={};P.phases.forEach(function(p){stages[(p.stage||"Other")]=1});var sk=Object.keys(stages);
  if(sk.length>1&&st.view!=="stops"&&!PR.isReg(st.view))h+='<div class="rg"><div class="row1" id="stageCtl">'+sk.map(function(s){return '<button class="tb" data-s="'+esc(s.toLowerCase())+'" aria-pressed="'+!st.hide[s.toLowerCase()]+'" title="Show or hide this stage">'+esc(s)+'</button>'}).join("")+'</div><div class="lbl">Stages shown</div></div>';
  if(st.view==="gantt")h+=seg("zoomCtl",[[2.2,"Quarters"],[5,"Weeks"],[11,"Days"]],st.ppd,"z","Timescale")+'<div class="rg"><div class="row1"><button class="tb" id="expAll">Expand all</button><button class="tb" id="colAll">Collapse all</button><button class="tb" id="emptyBtn" aria-pressed="'+st.empty+'" title="Show phases that have no dates yet">Unplanned</button>'+(PR.links.count(P)?'<button class="tb" id="linksBtn" aria-pressed="'+st.links+'" title="Show the arrows between linked phases">Links</button>':"")+'</div><div class="lbl">Outline</div></div>';
  var areas={};P.items.forEach(function(m){areas[m.area]=1});var ak=["All"].concat(Object.keys(areas).sort());if(ak.indexOf(st.area)<0)st.area="All";
  if(ak.length>2&&!PR.isReg(st.view))h+='<div class="rg"><div class="row1"><select id="areaSel" aria-label="Area filter">'+ak.map(function(a){return '<option value="'+esc(a)+'"'+(a===st.area?" selected":"")+'>'+(a==="All"?"All areas":esc(a))+'</option>'}).join("")+'</select></div><div class="lbl">Filter</div></div>';
  L=PR.L(P);h+='<div class="rg act push"><div class="row1"><button class="tb pri" id="addItem">+ Add '+esc(L.toLowerCase())+'</button><button class="tb" id="editPhases">Phases</button><button class="tb" id="editProj">Project info</button><button class="tb" id="presentBtn">&#9654; Present</button></div><div class="lbl">Edit</div></div>';
  r.innerHTML=h};

/* ---------- now / next ---------- */
function renderNN(list){
  var nowL=[],nextL=[];
  list.forEach(function(e){var P=e.P;e.P.items.forEach(function(m){m.ph.forEach(function(p,i){if(!num(p.s)||!shown(P,i)||/^(done|n\/a)$/i.test(p.status||""))return;
    if(TODAY>=p.s&&TODAY<=p.e)nowL.push({P:P,m:m,i:i,d:"to "+fmt(p.e),k:p.e});else if(p.s>TODAY&&p.s<=TODAY+28)nextL.push({P:P,m:m,i:i,d:fmt(p.s),k:p.s})})})});
  nowL.sort(function(a,b){return a.k-b.k});nextL.sort(function(a,b){return a.k-b.k});
  var multi=list.length>1;
  function li(x){var p=x.m.ph[x.i];return '<li data-proj="'+x.P.id+'" data-m="'+x.m.id+'" data-p="'+x.i+'" tabindex="0"><span class="d">'+x.d+'</span><span><i class="dot" style="background:#'+PR.pc(x.P,x.i)+'"></i> <b>'+esc(x.m.name)+'</b> · '+esc(x.P.phases[x.i].name)+(multi?' <span class="sub">('+esc(x.P.name)+')</span>':"")+'</span><span class="w">'+esc([p.exec,p.co].filter(Boolean).join(" · ")||"Who: not set")+(p.teams.length?" · "+esc(p.teams.join(", ")):"")+'</span></li>'}
  $("#nn").innerHTML='<section><h2>In progress today</h2>'+(nowL.length?'<ul>'+nowL.slice(0,6).map(li).join("")+'</ul>':'<div class="empty">Nothing in progress today.</div>')+'</section>'+
    '<section><h2>Starting in the next 4 weeks</h2>'+(nextL.length?'<ul>'+nextL.slice(0,6).map(li).join("")+'</ul>':'<div class="empty">Nothing starts in the next 4 weeks.</div>')+'</section>'}

/* ---------- portfolio ---------- */
function overview(){
  var db=PR.db,rows=[],lo=TODAY-45,hi=TODAY+60;
  db.projects.forEach(function(P){var ss=[],ee=[];P.items.forEach(function(m){if(m.first!=null){ss.push(m.first);ee.push(m.last)}});
    var a=ss.length?Math.min.apply(null,ss):null,b=ee.length?Math.max.apply(null,ee):null;if(a!=null){lo=Math.min(lo,a);hi=Math.max(hi,b)}rows.push({P:P,a:a,b:b})});
  lo=PR.monthStart?PR.monthStart(lo):lo;var span=hi-lo+1,X=function(d){return (d-lo)/span*100};
  var ticks="",grid="",d0=dt(lo),y=d0.getUTCFullYear(),mo=d0.getUTCMonth(),step=span>520?3:1,k=0;
  for(var d=PR.dayOf(y,mo,1);d<=hi;){var o=dt(d);if(k%step===0)ticks+='<span style="left:'+X(d)+'%">'+(o.getUTCMonth()===0||k===0?(PR.lang==="zh"?PR.my(o.getUTCMonth(),o.getUTCFullYear()):MON[o.getUTCMonth()]+" "+String(o.getUTCFullYear()).slice(2)):MON[o.getUTCMonth()])+'</span>';grid+='<i style="left:'+X(d)+'%"></i>';k++;mo++;if(mo>11){mo=0;y++}d=PR.dayOf(y,mo,1)}
  var now='<i class="ov-now" style="left:'+X(TODAY)+'%" title="Today"></i>';
  var h='<section class="over"><h2>Roadmap overview</h2><p class="sub">Every project on one timeline. The darker part is the share of planned time already worked.</p><div class="ov-axis"><span></span><div class="ov-ticks">'+ticks+'</div></div>';
  rows.forEach(function(r){var P=r.P,hl=PR.health(P),pp=pctProject(P),bar="",txt="";
    if(r.a!=null){var l=X(r.a),w=Math.max(1,(r.b-r.a+1)/span*100);txt=fmt(r.a)+" to "+fmtY(r.b);
      bar='<div class="ov-bar" style="left:'+l+'%;width:'+w+'%"><u style="width:'+(pp||0)+'%"></u></div>'}
    else txt="Not scheduled yet";
    h+='<div class="ov-lane" data-proj="'+P.id+'" tabindex="0"><div class="ov-nm"><b>'+esc(P.name)+'</b><span class="badge '+hl.k+'">'+esc(hl.t)+'</span><small>'+esc(txt)+'</small></div><div class="ov-trk"><div class="ov-grid">'+grid+'</div>'+bar+now+'</div></div>'});
  return h+'</section>'}
function renderPortfolio(){
  var db=PR.db,pv=st.pview||"over",tabs='<div class="ptabs row1"><button class="tb" data-pv="over" aria-pressed="'+(pv==="over")+'">'+PR.icon("grid",16)+' Projects</button><button class="tb" data-pv="tl" aria-pressed="'+(pv==="tl")+'">'+PR.icon("gantt",16)+' Timeline</button><button class="tb" data-pv="site" aria-pressed="'+(pv==="site")+'">'+PR.icon("factory",16)+' Site availability</button></div><button class="tb showb" id="showBtn">'+PR.icon("star",16)+' Year showcase</button><button class="tb showb" id="impPlanBtn" title="Bring in a plan made in Excel, in any layout">'+PR.icon("upload",16)+' Import plan</button><button class="tb showb" id="expPlanBtn" title="A plain Excel plan that other people can edit and send back">'+PR.icon("download",16)+' Export plan</button>';
  if(pv==="site"||pv==="tl"){$("#nn").innerHTML="";$("#legend").innerHTML="";if(pv==="site")PR.renderSite();else PR.renderMulti();$("#main").insertAdjacentHTML("afterbegin",tabs);return}
  var h=tabs+(db.projects.some(function(P){return P.items.length})?overview():"");h+='<div class="cards">';
  db.projects.forEach(function(P){var k=PR.kpi(P),pp=pctProject(P),hl=PR.health(P),ss=[],ee=[];P.items.forEach(function(m){if(m.first!=null){ss.push(m.first);ee.push(m.last)}});
    var a=ss.length?Math.min.apply(null,ss):null,b=ee.length?Math.max.apply(null,ee):null,span=a!=null?Math.max(b,TODAY)-Math.min(a,TODAY)+1:1,lo=a!=null?Math.min(a,TODAY):0;
    var late=0,open=0;P.actions.forEach(function(x){if(x.status!=="Done"){open++;if(num(x.due)&&x.due<TODAY)late++}});
    h+='<article class="card" data-proj="'+P.id+'" tabindex="0"><div class="ch"><div class="ring" style="--p:'+(pp||0)+'"><b>'+(pp==null?"-":pp+"%")+'</b></div><div style="min-width:0"><h3>'+esc(P.name)+'</h3><span class="badge '+hl.k+'" title="'+esc(hl.tip)+'">'+esc(hl.t)+'</span>'+(P.kind==="small"?' <span class="kindb">Small project</span>':"")+'</div></div>'+
      '<div class="kv"><div><b>'+k.n+'</b><span>'+esc(PR.L(P))+'s</span></div><div class="'+(k.del?"red":"")+'"><b>'+k.del+'</b><span>Late phases</span></div><div class="'+(late?"red":"")+'"><b>'+open+'</b><span>Open actions'+(late?" ("+late+" overdue)":"")+'</span></div></div>'+
      '<div class="mini">'+(a!=null?'<i style="left:'+((a-lo)/span*100)+'%;width:'+Math.max(1.5,(b-a+1)/span*100)+'%"></i><u style="left:'+((TODAY-lo)/span*100)+'%"></u>':'')+'</div>'+
      (P.ragNote?'<p class="rn">'+esc(P.ragNote)+'</p>':"")+'<p class="sub">'+esc([a!=null?fmtY(a)+" to "+fmtY(b):"Not scheduled yet",P.site,P.owner].filter(Boolean).join("  |  "))+(k.bud?'<br>Budget '+esc(PR.money(k.bud))+(k.spent?", spent "+esc(PR.money(k.spent)):""):"")+'</p></article>'});
  h+='<button class="card newc" id="newProj3"><b>+</b><span>New project</span></button></div>';
  var od=PR.dueItems?PR.dueItems({days:7}):[];
  if(od.length)h+='<section class="box"><h2>Due this week or overdue</h2><ul class="alist">'+od.slice(0,12).map(PR.dueLi).join("")+'</ul>'+(od.length>12?'<button class="tb" id="bellAll">See all '+od.length+'</button>':"")+'</section>';
  $("#main").innerHTML=h;$("#legend").innerHTML="";
  renderNN(db.projects.map(function(P){return {P:P}}))}

/* ---------- gantt ---------- */
function cells(id,name,du,s,f,pct,res){var w=function(v){return '<span>'+v+'</span>'};return '<div class="cols"><div class="c-id">'+id+'</div><div class="c-nm">'+name+'</div><div class="c-du">'+w(du)+'</div><div class="c-st">'+w(s)+'</div><div class="c-fi">'+w(f)+'</div><div class="c-pc">'+w(pct)+'</div><div class="c-rs" title="'+String(res).replace(/"/g,"&quot;")+'">'+w(res)+'</div></div>'}
function renderTime(P){
  var list=items(P);if(!list.length){$("#main").innerHTML='<div class="gp"><div class="empty" style="padding:18px">'+(P.items.length?"Nothing in this area.":'No '+esc(PR.db.settings.itemLabel.toLowerCase())+'s yet. Press <b>+ Add '+esc(PR.db.settings.itemLabel.toLowerCase())+'</b>.')+'</div></div>';return}
  var rg=rangeOf(P,list),ppd=st.ppd,W=(rg.b-rg.a+6)*ppd+130,X=function(d){return (d-rg.a)*ppd},t1="",t2="",gl="",ms=months(rg);
  if(ppd>=4){ms.forEach(function(m){var w=(PR.monthEnd(m.d)-m.d)*ppd;t1+='<span style="left:'+X(m.d)+'px;width:'+w+'px">'+PR.my(m.m,m.y)+'</span>';gl+='<i style="left:'+X(m.d)+'px"></i>'});
    for(var wk=PR.mondayOf(rg.a);wk<rg.b;wk+=7){if(wk<rg.a)continue;t2+='<span style="left:'+X(wk)+'px;width:'+7*ppd+'px">'+(ppd>=8?fmt(wk):dt(wk).getUTCDate())+'</span>'}}
  else{var qs={};ms.forEach(function(m){var q=Math.floor(m.m/3),key=m.y+"Q"+q;if(!qs[key]){qs[key]=1;var qa=PR.dayOf(m.y,q*3,1),qb=PR.dayOf(m.y,q*3+3,1);t1+='<span style="left:'+X(Math.max(qa,rg.a))+'px;width:'+(Math.min(qb,rg.b)-Math.max(qa,rg.a))*ppd+'px">Q'+(q+1)+" "+m.y+'</span>'}
    t2+='<span style="left:'+X(m.d)+'px;width:'+(PR.monthEnd(m.d)-m.d)*ppd+'px">'+(PR.lang==="zh"?String(m.m+1):MON[m.m].charAt(0))+'</span>';gl+='<i style="left:'+X(m.d)+'px"></i>'})}
  if(ppd>=8){for(var dd=rg.a;dd<rg.b;dd++){if(!PR.cal.isWork(dd))gl+='<b class="we'+(PR.cal.holiday(dd)?" ho":"")+'" style="left:'+X(dd)+'px;width:'+ppd+'px"'+(PR.cal.holiday(dd)?' title="'+esc(PR.cal.holiday(dd))+'"':"")+'></b>'}}
  else (PR.db.settings.holidays||[]).forEach(function(hd){if(hd.d>=rg.a&&hd.d<rg.b)gl+='<b class="we ho" style="left:'+X(hd.d)+'px;width:'+Math.max(2,ppd)+'px" title="'+esc(hd.name||"Holiday")+'"></b>'});
  var tx=X(TODAY+.5),rows="",id=0;
  list.forEach(function(m){id++;var col=!!st.collapsed[m.id],idx=m.ph.map(function(p,i){return i}).filter(function(i){return shown(P,i)});
    var dated=idx.filter(function(i){return num(m.ph[i].s)}),sa=dated.length?Math.min.apply(null,dated.map(function(i){return m.ph[i].s})):null,sb=dated.length?Math.max.apply(null,dated.map(function(i){return m.ph[i].e})):null;
    var spct=PR.itemPct(m,idx),kids=dated.length+(st.empty?idx.length-dated.length:0)+(m.stop?1:0);
    rows+='<div class="r sum" data-m="'+m.id+'">'+cells(id,(kids?'<button class="tg" data-tg="'+m.id+'" aria-label="'+(col?"Expand":"Collapse")+'">'+(col?"&#9654;":"&#9660;")+'</button>':'<span class="tg"></span>')+'<span>'+esc(m.name)+'</span>',
      sa!=null?dur(sa,sb):"",fmtP(sa),fmtP(sb),m.delayed?'<span class="pct-dl">Late</span>':spct!=null?spct+"%":"",esc([m.vendor,m.loc].filter(Boolean).join(" · ")))+
      '<div class="trk" style="width:'+W+'px">'+(sa!=null?'<button class="sbar" data-m="'+m.id+'" style="left:'+X(sa)+'px;width:'+Math.max(4,(sb-sa+1)*ppd)+'px" aria-label="'+esc(m.name)+' summary"></button>':"")+'</div></div>';
    if(col)return;
    idx.forEach(function(i){var p=m.ph[i],has=num(p.s);if(!has&&!st.empty)return;id++;var c=PR.pctOf(p),late=PR.isLate(p),ph=P.phases[i];
      var res=[p.exec,p.co].filter(Boolean).join(" · ")+(p.teams.length?(p.exec||p.co?" · ":"")+p.teams.join(", "):"");
      rows+='<div class="r rp'+(has?"":" blank")+'" data-m="'+m.id+'" data-p="'+i+'">'+cells(id,'<i class="dot" style="background:#'+PR.pc(P,i)+'"></i><span>'+esc(ph.name)+'</span>'+(ph.crit?' <span class="cf">!</span>':""),
        has?dur(p.s,p.e):"",has?fmtP(p.s):"",has?fmtP(p.e):"",late?'<span class="pct-dl">Late</span>':(/^n\/a$/i.test(p.status||"")?"N/A":/^on hold$/i.test(p.status||"")?"Hold":c?'<span class="'+(c.est?"est":"")+'">'+c.v+"%</span>":""),esc(res))+'<div class="trk" style="width:'+W+'px">';
      if(has){var bw=Math.max(4,(p.e-p.s+1)*ppd-1),hold=/^on hold$/i.test(p.status||"");
        var brk=PR.links.broken(P,m,i).length;rows+='<button class="bar'+(ph.crit?" crit":"")+(hold?" hold":"")+(brk?" brk":"")+'" data-m="'+m.id+'" data-p="'+i+'" style="left:'+X(p.s)+'px;width:'+bw+'px;background:#'+PR.pc(P,i)+'" aria-label="'+esc(m.name+", "+ph.name)+'">'+(c&&c.v?'<span class="pg" style="width:'+c.v+'%"></span>':"")+'</button>'+
          (num(p.bs)&&num(p.be)?'<span class="bbar" title="Baseline '+fmt(p.bs)+' to '+fmt(p.be)+'" style="left:'+X(p.bs)+'px;width:'+Math.max(3,(p.be-p.bs+1)*ppd-1)+'px"></span>':"")+
          '<span class="blab" style="left:'+(X(p.s)+bw+5)+'px">'+esc(p.co||p.exec||"")+'</span>'}
      rows+='</div></div>'});
    if(m.stop){id++;rows+='<div class="r rs" data-m="'+m.id+'">'+cells(id,"Production stop",m.stop.w+" wks",fmtP(m.stop.s),fmtP(m.stop.e),m.stopNow?'<span class="pct-dl">Now</span>':"",esc(m.out||""))+
      '<div class="trk" style="width:'+W+'px"><button class="stp" data-m="'+m.id+'" data-stop="1" style="left:'+X(m.stop.s)+'px;width:'+Math.max(4,(m.stop.e-m.stop.s+1)*ppd-1)+'px" aria-label="Production stop"></button></div></div>'}
    if(m.ready!=null&&sb!=null){id++;rows+='<div class="r rm" data-m="'+m.id+'">'+cells(id,"Ready for production","0 days",fmtP(m.ready),fmtP(m.ready),m.ready<TODAY?"100%":"0%","")+
      '<div class="trk" style="width:'+W+'px"><button class="msd" data-m="'+m.id+'" data-rd="1" style="left:'+X(m.ready+.5)+'px" aria-label="Ready for production"></button><span class="blab" style="left:'+(X(m.ready+.5)+11)+'px">'+fmt(m.ready)+'</span></div></div>'}});
  var head='<div class="gh"><div class="cols"><div class="c-id">#</div><div class="c-nm">Phase</div><div class="c-du">'+(PR.cal.work()?"Work days":"Duration")+'</div><div class="c-st">Start</div><div class="c-fi">Finish</div><div class="c-pc">% done</div><div class="c-rs">Executed by</div></div><div class="ts" style="width:'+W+'px"><div class="t1">'+t1+'</div><div class="t2">'+t2+'</div>'+(TODAY>=rg.a&&TODAY<rg.b?'<div class="tdl" style="left:'+tx+'px" title="Today"></div>':"")+'</div></div>';
  var keepY=$("#gp")?$("#gp").scrollTop:0,keepX=$("#gp")&&st._keepX!=null?st._keepX:null;
  $("#main").innerHTML='<div class="gp" id="gp"><div class="gx" style="width:max-content">'+head+'<div class="gb"><div class="gl" id="gl" style="width:'+W+'px">'+gl+(TODAY>=rg.a&&TODAY<rg.b?'<i class="now" style="left:'+tx+'px"></i>':"")+'</div>'+rows+'</div></div></div>';
  var gp=$("#gp"),colsW=gp.querySelector(".gh .cols").getBoundingClientRect().width;$("#gl").style.left=colsW+"px";
  gp.scrollTop=keepY;gp.scrollLeft=keepX!=null?keepX:Math.max(0,tx-(gp.clientWidth-colsW)*.25);st._keepX=null;
  gp.addEventListener("scroll",function(){st._sx=gp.scrollLeft});wireDrag(P);if(st.links)drawLinks(P)}
/* arrows from a phase to the phases that wait for it */
function drawLinks(P){var gb=$("#gp .gb"),gl=$("#gl");if(!gb||!gl)return;var o=gl.getBoundingClientRect(),H=gb.scrollHeight,paths="";
  P.items.forEach(function(m){m.ph.forEach(function(q,k){PR.links.preds(P,m,k).forEach(function(r){var a=$('#gp .bar[data-m="'+r.m.id+'"][data-p="'+r.k+'"]'),b=$('#gp .bar[data-m="'+m.id+'"][data-p="'+k+'"]');if(!a||!b)return;
    var A=a.getBoundingClientRect(),B=b.getBoundingClientRect(),x1=A.right-o.left,y1=A.top+A.height/2-o.top,x2=B.left-o.left,y2=B.top+B.height/2-o.top,bad=PR.links.broken(P,m,k).indexOf(r)>=0||PR.links.broken(P,m,k).some(function(z){return z.m===r.m&&z.k===r.k});
    var xm=Math.max(x1+6,Math.min(x2-6,x1+10));if(x2-6<x1+6)xm=x1+6;
    paths+='<path class="'+(bad?"bad":"")+'" d="M'+x1+' '+y1+' H'+xm+' V'+(y2+(y2>y1?-6:6)*0)+' H'+(x2-2)+'" marker-end="url(#ah'+(bad?"b":"")+')"/>'})})});
  if(!paths)return;var sv=document.createElementNS("http://www.w3.org/2000/svg","svg");sv.setAttribute("class","lk");sv.setAttribute("width",gl.style.width);sv.setAttribute("height",H);sv.style.left=gl.style.left;
  sv.innerHTML='<defs><marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" class="hd"/></marker><marker id="ahb" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" class="hd bad"/></marker></defs>'+paths;gb.appendChild(sv)}
/* drag a bar to move it, drag its edges to change the dates.
   Mouse and pen: drag at once. Touch (iPad, phone): press and hold the bar for a moment, then drag; a quick swipe still scrolls. */
function wireDrag(P){
  var gp=$("#gp");if(!gp)return;
  gp.addEventListener("touchmove",function(e){if(PR.dragging)e.preventDefault()},{passive:false});
  gp.addEventListener("contextmenu",function(e){if(e.target.closest(".bar"))e.preventDefault()});
  $$("#gp .bar").forEach(function(b){b.addEventListener("pointerdown",function(ev){
    var touch=ev.pointerType==="touch";if(!touch&&ev.button!==0)return;
    var m=PR.findItem(P,b.dataset.m),i=+b.dataset.p;if(!m)return;var p=m.ph[i];
    var rect=b.getBoundingClientRect(),ez=touch?Math.min(18,rect.width/4):Math.min(7,rect.width/3),x0=ev.clientX,y0=ev.clientY,mode=ev.clientX-rect.left<ez?"l":rect.right-ev.clientX<ez?"r":"m",s0=p.s,e0=p.e,moved=0,ns=s0,ne=e0,left0=parseFloat(b.style.left),w0=parseFloat(b.style.width);
    var armed=!touch,timer=null,lastE=ev,done=false;
    function tip(e){PR.showTip('<b>'+esc(m.name+" · "+P.phases[i].name)+'</b><div class="r2">'+fmt(ns)+" → "+fmtY(ne)+" · "+dur(ns,ne)+'</div>',e)}
    function arm(){armed=true;PR.dragging=true;b.classList.add("dragging");try{if(navigator.vibrate)navigator.vibrate(12)}catch(x){}tip(lastE)}
    if(touch)timer=setTimeout(arm,280);else PR.dragging=true;
    try{b.setPointerCapture(ev.pointerId)}catch(e){}
    function mv(e){lastE=e;
      if(!armed){if(Math.abs(e.clientX-x0)>8||Math.abs(e.clientY-y0)>8)end(true);return}
      var d=Math.round((e.clientX-x0)/st.ppd);if(d===moved)return;moved=d;ns=s0;ne=e0;if(mode!=="r")ns=s0+d;if(mode!=="l")ne=e0+d;if(mode==="l"&&ns>ne)ns=ne;if(mode==="r"&&ne<ns)ne=ns;
      b.style.left=(left0+(ns-s0)*st.ppd)+"px";b.style.width=Math.max(4,(ne-ns+1)*st.ppd-1)+"px";tip(e)}
    function end(cancel){if(done)return;done=true;clearTimeout(timer);b.removeEventListener("pointermove",mv);b.removeEventListener("pointerup",up);b.removeEventListener("pointercancel",cc);
      b.classList.remove("dragging");var wasArmed=armed&&touch;PR.dragging=false;PR.hideTip();
      if(cancel){if(moved){b.style.left=left0+"px";b.style.width=w0+"px"}return}
      if(moved){if(PR.flushHistory)PR.flushHistory();p.s=ns;p.e=ne;PR.suppressClick=Date.now()+450;st._keepX=$("#gp").scrollLeft;PR.changed("Move "+P.phases[i].name,{now:true})}
      else if(wasArmed){PR.suppressClick=Date.now()+450;PR.openPanel(m.id,i)}}
    function up(){end(false)}
    function cc(){end(true)}
    b.addEventListener("pointermove",mv);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",cc)})})}

/* the grid layer sits right of the columns; columns hide or show when the window turns (iPad rotation), so keep it aligned */
PR.alignGantt=function(){var gp=$("#gp"),gl=$("#gl");if(!gp||!gl)return;var c=gp.querySelector(".gh .cols");if(c)gl.style.left=c.getBoundingClientRect().width+"px"};
(function(){var t=null,w=innerWidth;function on(){clearTimeout(t);t=setTimeout(function(){PR.alignGantt();if(innerWidth!==w){w=innerWidth;PR.hideTip()}},120)}addEventListener("resize",on);addEventListener("orientationchange",on)})();

/* ---------- phase matrix ---------- */
function renderMatrix(P){var gis=PR.gateIssues(P),list=items(P),idx=P.phases.map(function(p,i){return i}).filter(function(i){return shown(P,i)});
  var head='<tr><th class="mn">'+esc(PR.L(P))+'</th>'+idx.map(function(i){return '<th style="background:#'+PR.pc(P,i)+';color:#'+PR.pt(P,i)+'">'+esc(P.phases[i].short)+(P.phases[i].crit?" !":"")+'</th>'}).join("")+'</tr>';
  var body=list.map(function(m){return '<tr><td class="mn" data-m="'+m.id+'"><b>'+esc(m.name)+'</b><br><span style="color:var(--muted)">'+esc(m.loc)+'</span></td>'+idx.map(function(i){var p=m.ph[i],k=PR.phStat(p);
    var t=k==="na"?"N/A":num(p.s)?fmt(p.s)+(p.e!==p.s?"<br>"+fmt(p.e):""):"&mdash;",gi=gis.filter(function(g){return g.m===m&&g.k===i});return '<td class="c" data-m="'+m.id+'" data-p="'+i+'"'+(gi.length?' title="'+esc(gi.map(function(g){return g.text}).join("\n"))+'"':"")+'><div class="'+k+(gi.length?" gw":"")+'">'+t+'</div></td>'}).join("")+'</tr>'}).join("");
  $("#main").innerHTML=list.length?'<div class="mx"><table><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>':'<div class="mx"><div class="empty" style="padding:18px">No '+esc(PR.db.settings.itemLabel.toLowerCase())+'s yet.</div></div>'}

/* ---------- line stops ---------- */
function renderStops(P){var list=items(P).filter(function(m){return m.stop}).sort(function(a,b){return a.stop.s-b.stop.s}),none=items(P).filter(function(m){return !m.stop}).map(function(m){return m.name});
  if(!list.length){$("#main").innerHTML='<div class="stops"><div class="empty" style="padding:14px">No production stop is set. Open a '+esc(PR.db.settings.itemLabel.toLowerCase())+' and fill Production stop from / to.</div></div>';return}
  var a=Math.min.apply(null,list.map(function(m){return m.stop.s}).concat([TODAY])),b=Math.max.apply(null,list.map(function(m){return m.stop.e}).concat([TODAY]))+1,Pc=function(d){return ((d-a)/(b-a)*100).toFixed(2)+"%"};
  $("#main").innerHTML='<div class="stops">'+list.map(function(m){return '<div class="srow" data-m="'+m.id+'"><span><b>'+esc(m.name)+'</b><br><span style="color:var(--muted);font-size:12px">'+esc(m.loc)+'</span></span><div class="strk"><i style="left:'+Pc(m.stop.s)+';width:calc('+Pc(m.stop.e+1)+' - '+Pc(m.stop.s)+')"></i>'+(TODAY>=a&&TODAY<=b?'<span class="t" style="left:'+Pc(TODAY)+'"></span>':"")+'</div><span><span class="sw2">'+m.stop.w+' weeks</span><br><span style="font-size:12px;color:var(--muted)">'+fmt(m.stop.s)+' &rarr; '+fmtY(m.stop.e)+'</span></span></div>'}).join("")+
    (none.length?'<div class="empty" style="padding:8px 12px">No production stop set for: '+esc(none.join(", "))+'</div>':"")+'</div>'}

/* ---------- plan table (edit many cells quickly) ---------- */
PR.teamsText=function(p){return (p.teams||[]).join(", ")};
function renderTable(P){
  var list=items(P),S=PR.db.settings,h='<div class="tbl-wrap"><table class="grid"><thead><tr><th>Phase</th><th>Start</th><th>End</th><th>Status</th><th>% done</th><th>Executed by</th><th>Company</th><th>Teams</th><th>Ref no.</th><th>Notes</th></tr></thead><tbody>';
  if(!list.length)h+='<tr><td colspan="10" class="empty">No '+esc(S.itemLabel.toLowerCase())+'s yet. Press + Add '+esc(S.itemLabel.toLowerCase())+'.</td></tr>';
  list.forEach(function(m){h+='<tr class="gh2"><td colspan="10"><b>'+esc(m.name)+'</b> <span class="sub">'+esc([m.vendor,m.loc].filter(Boolean).join(" · "))+'</span> <button class="lnk" data-m="'+m.id+'">Open details</button></td></tr>';
    m.ph.forEach(function(p,i){if(!shown(P,i))return;h+='<tr data-m="'+m.id+'" data-p="'+i+'"><td class="pn"><i class="dot" style="background:#'+PR.pc(P,i)+'"></i> '+esc(P.phases[i].name)+(P.phases[i].crit?' <span class="cf">!</span>':"")+'</td>'+
      '<td><input type="date" data-k="s" value="'+PR.iso(p.s)+'"></td><td><input type="date" data-k="e" value="'+PR.iso(p.e)+'"></td>'+
      '<td><select data-k="status"><option value=""></option>'+PR.STATUSES.map(function(x){return '<option'+(x===p.status?" selected":"")+'>'+x+'</option>'}).join("")+'</select></td>'+
      '<td><input type="number" min="0" max="100" data-k="pct" class="n" value="'+(num(p.pct)?p.pct:"")+'"></td>'+
      '<td><input type="text" data-k="exec" value="'+esc(p.exec)+'"></td><td><input type="text" list="dlCo" data-k="co" value="'+esc(p.co)+'"></td><td><input type="text" data-k="teams" value="'+esc(PR.teamsText(p))+'"></td>'+
      '<td><input type="text" data-k="ref" value="'+esc(p.ref)+'"></td><td><input type="text" data-k="notes" value="'+esc(p.notes)+'"></td></tr>'})});
  h+='</tbody></table></div><datalist id="dlCo">'+(S.companies||[]).map(function(c){return '<option value="'+esc(c)+'">'}).join("")+'</datalist>';
  $("#main").innerHTML=h}
PR.setPhaseField=function(p,k,v){
  if(k==="s"||k==="e"){var d=PR.fromIso(v);if(v!==""&&d==null)return false;
    if(k==="s"){p.s=d;if(d==null)p.e=null;else if(!num(p.e)||p.e<d)p.e=d}
    else{if(d==null)p.e=num(p.s)?p.s:null;else if(!num(p.s))p.s=d,p.e=d;else p.e=Math.max(d,p.s)}}
  else if(k==="pct"){var n=v===""?null:Math.max(0,Math.min(100,Math.round(+v)));p.pct=isNaN(n)?null:n}
  else if(k==="teams")p.teams=String(v).split(/[,;]/).map(function(x){return x.trim()}).filter(Boolean);
  else p[k]=v};

/* ---------- actions ---------- */
function renderActions(P){
  var S=PR.db.settings,list=P.actions.slice().sort(function(a,b){return (a.status==="Done")-(b.status==="Done")||(num(a.due)?a.due:9e9)-(num(b.due)?b.due:9e9)});
  var h='<div class="tbl-wrap"><div class="acth"><button class="tb pri" id="addAct">+ Add action</button><label class="chk"><input type="checkbox" id="actDone"'+(st.actDone?" checked":"")+'> Show done</label></div><table class="grid acts"><thead><tr><th>Action</th><th>'+esc(S.itemLabel)+'</th><th>Owner</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>';
  var shownN=0;list.forEach(function(a){if(a.status==="Done"&&!st.actDone)return;shownN++;var late=a.status!=="Done"&&num(a.due)&&a.due<TODAY;
    h+='<tr data-a="'+a.id+'" class="'+(late?"late":"")+'"><td><input type="text" data-k="text" value="'+esc(a.text)+'" placeholder="What has to happen"></td>'+
      '<td><select data-k="item"><option value="">General</option>'+P.items.map(function(m){return '<option value="'+m.id+'"'+(m.id===a.item?" selected":"")+'>'+esc(m.name)+'</option>'}).join("")+'</select></td>'+
      '<td><input type="text" data-k="owner" list="dlTeam" value="'+esc(a.owner)+'"></td><td><input type="date" data-k="due" value="'+PR.iso(a.due)+'"></td>'+
      '<td><select data-k="status">'+["Open","In progress","Done"].map(function(x){return '<option'+(x===a.status?" selected":"")+'>'+x+'</option>'}).join("")+'</select></td><td><button class="lnk del" data-del="'+a.id+'" aria-label="Delete action">Delete</button></td></tr>'});
  if(!shownN)h+='<tr><td colspan="6" class="empty">No open actions. Use + Add action for decisions, approvals and follow-ups.</td></tr>';
  h+='</tbody></table><datalist id="dlTeam">'+(S.teams||[]).map(function(c){return '<option value="'+esc(c)+'">'}).join("")+'</datalist></div>';
  $("#main").innerHTML=h}

/* ---------- legend ---------- */
function renderLegend(P){var h="";
  if(st.view==="stops")h='<span><i class="dot" style="background:var(--red)"></i>Production stop window</span><span><i class="dot" style="background:var(--today);width:3px"></i>Today</span>';
  else if(PR.isReg(st.view)||st.view==="table"){$("#legend").innerHTML=st.view==="table"?'<span>Changes are kept as you type and saved to the Excel file automatically.</span>':"";return}
  else{if(PR.STY()==="classic"){var seen={};P.phases.forEach(function(p,i){if(!shown(P,i))return;var k=p.crit?"Critical":(p.stage||"Other");if(seen[k])return;seen[k]=1;h+='<span><i class="dot" style="background:#'+PR.pc(P,i)+'"></i>'+esc(k)+(p.crit?" ("+esc(p.name)+")":"")+'</span>'})}
    else h=P.phases.map(function(p,i){return shown(P,i)?'<span><i class="dot" style="background:#'+PR.pc(P,i)+'"></i>'+esc(p.name)+(p.crit?" (critical)":"")+'</span>':""}).join("");
    h+=st.view==="gantt"?'<span><i class="dot" style="background:var(--sum)"></i>Summary</span><span><i class="dot" style="background:var(--ms);transform:rotate(45deg)"></i>Ready for production</span><span><i class="dot" style="background:var(--red)"></i>Production stop</span><span><i class="dot" style="background:#BFBFBF;height:4px;margin-top:3px"></i>Baseline</span><span>Dark line in a bar = % done (italic % = share of planned time passed)</span><span>Drag a bar to move it, drag its ends to change the dates (on a tablet: press and hold, then drag)</span>':'<span>Green = done, yellow = now, red = late, grey = on hold</span>'}
  $("#legend").innerHTML=h}

/* ---------- welcome ---------- */
function demoSvg(){
  var rows=[["URS",0,3,"#8FB8DE"],["Vendor selection",2,4,"#8FB8DE"],["Purchase order",5,2,"#8FB8DE"],["Design qualification",6,3,"#8FB8DE"],["Manufacturing",8,8,"#8FB8DE"],["FAT",16,2,"#8FB8DE"],["Shipping and customs",18,4,"#8FB8DE"],["Installation",22,3,"#3F6FD8"],["IQ",25,2,"#2FA37A"],["OQ",26,3,"#2FA37A"],["PQ",29,4,"#2FA37A"]],
    x0=190,u=13.5,top=46,rh=27,h='<svg viewBox="0 0 640 '+(top+rows.length*rh+14)+'" role="img" aria-label="Sample project timeline from URS to PQ">';
  ["Jan","Feb","Mar","Apr"].forEach(function(m,i){h+='<line x1="'+(x0+i*8*u)+'" x2="'+(x0+i*8*u)+'" y1="26" y2="'+(top+rows.length*rh)+'" stroke="currentColor" opacity=".12"/><text class="gt" x="'+(x0+i*8*u+6)+'" y="20">'+m+'</text>'});
  rows.forEach(function(r,i){var y=top+i*rh;h+='<text class="gn" x="16" y="'+(y+15)+'">'+r[0]+'</text><rect class="gb" style="--i:'+i+'" x="'+(x0+r[1]*u)+'" y="'+(y+3)+'" width="'+r[2]*u+'" height="16" rx="6" fill="'+r[3]+'"/>'});
  h+='<g class="gtoday"><line x1="'+(x0+14*u)+'" x2="'+(x0+14*u)+'" y1="30" y2="'+(top+rows.length*rh)+'" stroke="#E5484D" stroke-width="2"/><rect x="'+(x0+14*u-20)+'" y="26" width="40" height="16" rx="8" fill="#E5484D"/><text x="'+(x0+14*u)+'" y="37.5" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" font-family="inherit">Today</text></g></svg>';
  return h}
function renderWelcome(){
  $("#projHead").hidden=true;$("#ribbon").hidden=true;$("#nn").innerHTML="";$("#legend").innerHTML="";$("#warn").innerHTML="";$("#crumb").innerHTML="<b>Welcome</b>";
  var hint=PR.store.fsa?"":'<p class="sub">This browser cannot save into a file on its own. Save downloads the Excel file, and Open Excel loads it back. For automatic saving use Chrome or Edge on a computer.</p>';
  $("#main").innerHTML='<div class="welcome"><div class="wl"><div><h2>Plan every project from URS to release.</h2><p class="lead">Equipment and facility projects, phase by phase: procurement, FAT, installation, IQ, OQ and PQ. Your plan lives in one master Excel file on your own device. Nothing is uploaded.</p>'+
    '<div class="wbtns"><button class="tb pri big" id="wNew">Start a new project</button><button class="tb big" id="wOpen">Open the master Excel file</button><button class="tb big" id="impPlanBtn">Import a plan from Excel</button><button class="tb big" id="wsConnect">Connect my projects folder</button><button class="tb big" id="wSample">See a sample</button></div>'+hint+'</div><div class="demo" aria-hidden="false"><div class="dh"><i></i><i></i><i></i></div>'+demoSvg()+'</div></div>'+
    '<div class="wfoot"><div><b>1. Add the work</b><span>Create a project, then add each machine or work package. Phases come from a pharma library you can edit.</span></div><div><b>2. Plan it on the Gantt</b><span>Drag bars to move them and pull their ends to change the dates. Add teams, companies and a production stop.</span></div><div><b>3. Save once</b><span>The first Save creates the master Excel file. After that the app saves into it every few seconds.</span></div><div><b>4. Let it read your files</b><span>Connect one folder. Each project gets a subfolder: drop a quotation, a PO, a schedule or minutes there and the app suggests the updates. Meetings and the year showcase are built in.</span></div></div></div>'}

/* ---------- tooltip ---------- */
var tip=null;
PR.showTip=function(h,ev){tip=tip||$("#tip");tip.innerHTML=h;tip.hidden=false;var r=tip.getBoundingClientRect(),x=ev.clientX+14,y=ev.clientY+16;
  if(x+r.width>innerWidth-8)x=ev.clientX-r.width-14;if(y+r.height>innerHeight-8)y=ev.clientY-r.height-14;tip.style.left=Math.max(8,x)+"px";tip.style.top=Math.max(8,y)+"px"};
PR.hideTip=function(){tip=tip||$("#tip");tip.hidden=true};
document.addEventListener("mousemove",function(ev){var t=ev.target.closest&&ev.target.closest(".bar,.stp,.msd,.sbar");if(!t||!PR.P()||(ev.buttons&&t.classList.contains("bar"))){if(!ev.buttons)PR.hideTip();return}
  var P=PR.P(),m=PR.findItem(P,t.dataset.m);if(!m){PR.hideTip();return}
  if(t.dataset.stop)return PR.showTip('<b>'+esc(m.name)+' · production stop</b><div class="r2">'+fmt(m.stop.s)+' → '+fmtY(m.stop.e)+' · '+m.stop.w+' weeks</div><div class="r2">'+esc(m.out||"")+'</div>',ev);
  if(t.dataset.rd)return PR.showTip('<b>'+esc(m.name)+'</b><div class="r2">Ready for production '+fmtY(m.ready)+'</div>',ev);
  if(t.classList.contains("sbar"))return PR.showTip('<b>'+esc(m.name)+'</b><div class="r2">'+fmtY(m.first)+' → '+fmtY(m.last)+'</div><div class="r2">'+esc(m.statusText)+'</div>',ev);
  var i=+t.dataset.p,p=m.ph[i],ph=P.phases[i];
  PR.showTip('<b>'+esc(m.name)+' · '+esc(ph.name)+(ph.crit?" (critical)":"")+'</b><div class="r2">'+fmt(p.s)+' → '+fmtY(p.e)+' · '+dur(p.s,p.e)+'</div><div class="r2">'+esc([p.exec,p.co].filter(Boolean).join(" · ")||"Who: not set")+'</div><div class="r2">'+esc(p.teams.join(", ")||"Teams: not set")+'</div>'+(p.status?'<div class="r2">Status: '+esc(p.status)+'</div>':"")+(p.ref?'<div class="r2">Ref: '+esc(p.ref)+'</div>':"")+PR.links.preds(P,m,i).map(function(r){return '<div class="r2">Waits for '+esc(PR.links.label(P,r.m===m?null:r.m,r.k))+(r.lag?" + "+r.lag+" work days":"")+'</div>'}).join("")+(PR.links.broken(P,m,i).length?'<div class="r2 red">Starts before what it waits for ends</div>':""),ev)});
document.addEventListener("scroll",function(){PR.hideTip()},true);

/* ---------- render everything ---------- */
PR.renderMain=function(){
  var P=PR.P();
  if(!PR.db.projects.length){renderWelcome();return}
  $("#projHead").hidden=false;PR.renderHead();PR.renderRibbon();
  if(st.view==="portfolio"||!P){st.view="portfolio";PR.renderHead();PR.renderRibbon();renderPortfolio();return}
  var w=P.warnings||PR.warnings||[];
  renderNN([{P:P}]);if(PR.isReg(st.view)||st.view==="table"||st.view==="stops")$("#nn").innerHTML="";
  if(st.view==="gantt")renderTime(P);else if(st.view==="matrix")renderMatrix(P);else if(st.view==="stops")renderStops(P);else if(st.view==="table")renderTable(P);else if(st.view==="files")PR.renderFiles(P);else if(st.view==="meet")PR.renderMeet(P);else if(PR.isReg(st.view))PR.renderRegister(P,st.view);else{st.view="gantt";renderTime(P)}
  renderLegend(P)};
PR.renderAll=function(){
  PR.db.projects.forEach(PR.derive);
  if(PR.db.projects.length&&!PR.P()&&st.view!=="portfolio")st.projId=PR.db.projects[0].id;
  renderSide();PR.renderMain();PR.renderWarn();if(PR.paintBell)PR.paintBell();if(PR.paintScan)PR.paintScan();if(PR.paintMeet)PR.paintMeet()};
PR.renderWarn=function(){var w=PR.warnings||[];$("#warn").innerHTML=w.length?'<div class="warn"><b>'+w.length+' cell'+(w.length>1?"s":"")+' could not be read:</b><ul>'+w.slice(0,12).map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+(w.length>12?"<li>and "+(w.length-12)+" more</li>":"")+'</ul><button class="tb" id="dismissWarn">Dismiss</button></div>':""};
PR.msg=function(t,kind){var n=$("#note");n.textContent=t;n.className="note"+(kind?" "+kind:"");n.hidden=!t};
})();
