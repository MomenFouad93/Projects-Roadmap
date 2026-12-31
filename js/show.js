/* Project Roadmap: the year showcase. A separate, bolder deck that presents several projects together:
   the year in numbers, all projects on one year line, one page per project with what was achieved, and what comes next.
   Every figure comes from the data; the highlights are the ones typed in Project info. Works in Present, PowerPoint and PDF. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,st=PR.st,SL=PR.SL,R=SL.R,T=SL.T,Ln=SL.Ln,Dm=SL.Dm,cut=SL.cut,SW=SL.SW,SH=SL.SH;
function pal(){return PR.STY()==="servier"?{bg:"242269",card:"323C8E",ink:"FFFFFF",mute:"C9CBF2",acc:"F55B41",ok:"91C361",late:"FDC300",line:"4A54A8"}:{bg:"0E1A3A",card:"182754",ink:"FFFFFF",mute:"A9B4D6",acc:"F2B84B",ok:"4FCB97",late:"FF8A8F",line:"2B3B73"}}
function inYear(P,y){var a=PR.dayOf(y,0,1),b=PR.dayOf(y+1,0,1)-1,any=false,dated=false;P.items.forEach(function(m){m.ph.forEach(function(p){if(num(p.s)){dated=true;if(p.s<=b&&p.e>=a)any=true}})});
  ["actions","log","meet","files"].forEach(function(g){PR.list(P,g).forEach(function(r){var d=r.date||r.due||r.docdate;if(num(d)&&d>=a&&d<=b)any=true})});return any||!dated}
PR.showDeck=function(o){var c=pal(),y=o.year,ya=PR.dayOf(y,0,1),yb=PR.dayOf(y+1,0,1)-1,Ps=o.projects.map(PR.findProject).filter(Boolean),S=[],L=PR.db.settings.itemLabel;Ps.forEach(PR.derive);
  var base=function(){return [R(0,0,SW,SH,c.bg),R(0,0,0.14,SH,c.acc)]},head=function(t,sub){return base().concat([T(0.75,0.45,11.8,0.6,t,{s:28,b:true,c:c.ink,v:"middle"}),T(0.75,1.02,11.8,0.32,sub||"",{s:12,c:c.mute,v:"middle"})])};
  var inY=function(d){return num(d)&&d>=ya&&d<=yb},money=function(v){return (PR.db.settings.currency||"")+" "+(v>=1e6?(v/1e6).toFixed(v>=1e7?0:1)+"M":v>=1e4?Math.round(v/1e3)+"k":Math.round(v).toLocaleString("en-US"))};
  /* figures */
  var nItems=0,phDone=0,ready=0,docs=0,acts=0,probs=0,bud=0,meets=0;
  Ps.forEach(function(P){nItems+=P.items.length;P.items.forEach(function(m){if(num(m.budget))bud+=m.budget;if(m.ready!=null&&inY(m.ready)&&m.ready<=TODAY&&m.ph.every(function(p){return !num(p.s)||/^(done|n\/a)$/i.test(p.status||"")}))ready++;m.ph.forEach(function(p){if(/^done$/i.test(p.status||"")&&(!num(p.e)||inY(p.e)))phDone++})});
    docs+=P.docs.filter(function(d){return d.status==="Approved"}).length;acts+=P.actions.filter(function(a){return a.status==="Done"}).length;probs+=P.log.filter(function(l){return l.kind==="Problem"&&l.status==="Closed"}).length+P.risks.filter(function(r){return r.status==="Closed"}).length;meets+=P.meet.filter(function(r){return inY(r.date)}).length});
  /* cover */
  var o1=base().concat([T(0.9,2.05,11,0.4,String(y),{s:20,b:true,c:c.acc,sp:6}),T(0.9,2.5,11.6,1.5,o.title||"Projects "+y,{s:48,b:true,c:c.ink,v:"middle"}),Ln(0.95,4.2,3.4,4.2,c.acc,3),T(0.9,4.4,11,0.45,o.name||"",{s:20,b:true,c:c.ink,v:"middle"}),T(0.9,4.9,11,0.4,o.role||"",{s:14,c:c.mute,v:"middle"}),
    T(0.9,6.5,11.6,0.35,Ps.length+" project"+(Ps.length===1?"":"s")+"   |   "+nItems+" "+L.toLowerCase()+"s and topics   |   Status at "+PR.fmtY(TODAY),{s:12,c:c.mute,v:"middle"})]);S.push({dark:true,label:"Cover",p:o1});
  /* the year in numbers */
  var tiles=[[Ps.length,"Projects led"],[nItems,L+"s and topics"],[phDone,"Phases completed"],[ready,L+"s released for use"],[docs,"Documents approved"],[acts,"Actions closed"],[probs,"Problems and risks closed"],bud>0?[money(bud),"Budget managed"]:[meets,"Meetings recorded"]];
  var o2=head("The year in numbers",(o.name?o.name+"  |  ":"")+y);tiles.forEach(function(t,i){var x=0.75+(i%4)*3.05,yy=1.8+Math.floor(i/4)*2.55;o2.push(R(x,yy,2.8,2.25,c.card,{rad:0.12}),R(x,yy,2.8,0.07,i%4===0?c.acc:c.line),T(x+0.25,yy+0.35,2.3,1.1,String(t[0]),{s:String(t[0]).length>6?34:48,b:true,c:c.ink,v:"middle"}),T(x+0.25,yy+1.5,2.3,0.5,t[1],{s:13,c:c.mute,v:"top"}))});S.push({dark:true,label:"Numbers",p:o2});
  /* all projects on the year line */
  var o3=head("The year on one line","Each bar is a project inside "+y+". The bright part is the time already passed. Diamonds mark "+L.toLowerCase()+"s ready for use."),gx=3.6,gw=SW-gx-0.6,X=function(d){return gx+(Math.max(ya,Math.min(yb+1,d))-ya)/(yb-ya+1)*gw},list=Ps.slice(0,12),rh=Math.min(0.62,4.9/Math.max(1,list.length)),gy=1.75;
  for(var mo=0;mo<12;mo++){var mx=X(PR.dayOf(y,mo,1));o3.push(Ln(mx,gy,mx,gy+0.3+list.length*rh,c.line,0.75),T(mx+0.05,gy,gw/12-0.05,0.28,PR.MON[mo],{s:10,b:true,c:c.mute,v:"middle"}))}
  list.forEach(function(P,i){var ry=gy+0.38+i*rh,ss=[],ee=[];P.items.forEach(function(m){if(m.first!=null){ss.push(m.first);ee.push(m.last)}});var hl=PR.health(P);
    o3.push(T(0.75,ry,2.75,rh*0.9,cut(P.name,34),{s:rh>0.5?12:10,b:true,c:c.ink,v:"middle"}));
    if(!ss.length){o3.push(T(gx+0.1,ry,4,rh*0.9,P.kind==="small"?"Follow-up project (no dates)":"Not scheduled yet",{s:10,i:true,c:c.mute,v:"middle"}));return}
    var a=Math.min.apply(null,ss),b=Math.max.apply(null,ee);if(b<ya||a>yb){o3.push(T(gx+0.1,ry,5,rh*0.9,PR.fmtY(a)+" to "+PR.fmtY(b),{s:10,i:true,c:c.mute,v:"middle"}));return}
    var x1=X(a),x2=X(b+1),bh=rh*0.42,by=ry+rh*0.24;o3.push(R(x1,by,Math.max(0.06,x2-x1),bh,c.line,{rad:0.06}));if(TODAY>a){var xt=X(Math.min(TODAY,b+1));if(xt>x1)o3.push(R(x1,by,Math.max(0.06,xt-x1),bh,hl.k==="late"?c.late:c.acc,{rad:0.06}))}
    P.items.forEach(function(m){if(m.ready!=null&&inY(m.ready))o3.push(Dm(X(m.ready)-0.08,by+bh/2-0.08,0.16,c.ok))})});
  if(TODAY>=ya&&TODAY<=yb){var tx=X(TODAY);o3.push(Ln(tx,gy+0.3,tx,gy+0.4+list.length*rh,c.ink,1.25,"dash"),T(tx-0.5,gy+0.45+list.length*rh,1,0.25,"Today",{s:9,b:true,c:c.ink,a:"center"}))}
  if(Ps.length>12)o3.push(T(0.75,6.9,8,0.3,"+ "+(Ps.length-12)+" more projects on the next pages",{s:10,i:true,c:c.mute}));S.push({dark:true,label:"Year line",p:o3});
  /* one page per project */
  if(o.pages!==false)Ps.forEach(function(P){var hl=PR.health(P),k=PR.kpi(P),ss=[],ee=[];P.items.forEach(function(m){if(m.first!=null){ss.push(m.first);ee.push(m.last)}});var pp=PR.pctProject(P),small=P.kind==="small";
    var o4=head(P.name,[P.site,P.owner?"Lead: "+P.owner:"",ss.length?PR.fmtY(Math.min.apply(null,ss))+" to "+PR.fmtY(Math.max.apply(null,ee)):""].filter(Boolean).join("   |   "));
    o4.push(R(SW-2.75,0.5,2.15,0.42,hl.k==="late"?c.late:hl.k==="risk"?c.acc:c.ok,{rad:0.2}),T(SW-2.75,0.5,2.15,0.42,{ok:"On track",risk:"At risk",late:"Off track",none:"Planned"}[hl.k]||hl.t,{s:11,b:true,c:c.bg,a:"center",v:"middle"}));
    var facts=small?[[P.items.length,"Topics"],[P.log.length,"Log entries"],[P.log.filter(function(l){return l.kind==="Problem"}).length,"Problems handled"],[P.actions.filter(function(a){return a.status==="Done"}).length+" / "+P.actions.length,"Actions closed"]]:[[k.n,L+"s"],[pp==null?"-":pp+"%","Time elapsed"],[k.bud?money(k.bud):"-","Budget"],[P.docs.filter(function(d){return d.status==="Approved"}).length+" / "+P.docs.length,"Documents approved"]];
    facts.forEach(function(f,i){var x=0.75+i*1.72;o4.push(R(x,1.65,1.58,1.25,c.card,{rad:0.1}),T(x+0.14,1.75,1.3,0.62,String(f[0]),{s:String(f[0]).length>7?16:24,b:true,c:c.ink,v:"middle"}),T(x+0.14,2.4,1.3,0.4,f[1],{s:9.5,c:c.mute}))});
    /* stage strip */
    var gy2=3.2,np=Math.min(P.phases.length,14),pw=(6.75)/Math.max(1,np);o4.push(T(0.75,gy2,6.8,0.3,small?"Steps":"Stage gates",{s:11,b:true,c:c.mute}));
    P.phases.slice(0,np).forEach(function(ph,i){var n=0,d=0;P.items.forEach(function(m){var p=m.ph[i];if(p&&num(p.s)&&!/^n\/a$/i.test(p.status||"")){n++;if(/^done$/i.test(p.status||""))d++}});var x=0.75+i*pw,full=n&&d===n;
      o4.push(R(x,gy2+0.38,pw-0.06,0.62,full?c.ok:c.card,{rad:0.06}));if(n&&d&&!full)o4.push(R(x,gy2+0.94,(pw-0.06)*d/n,0.06,c.acc));o4.push(T(x,gy2+0.4,pw-0.06,0.34,cut(ph.short||ph.name,pw>0.7?9:6),{s:pw>0.6?9:7.5,b:true,c:full?c.bg:c.ink,a:"center",v:"middle"}),T(x,gy2+0.7,pw-0.06,0.26,n?d+"/"+n:"-",{s:8,c:full?c.bg:c.mute,a:"center",v:"middle"}))});
    /* delivered */
    var rd=P.items.filter(function(m){return m.ready!=null}).sort(function(a,b){return a.ready-b.ready}).slice(0,5);o4.push(T(0.75,4.5,6.8,0.3,small?"Topics":L+"s",{s:11,b:true,c:c.mute}));
    (rd.length?rd:P.items.slice(0,5)).forEach(function(m,i){var yy=4.85+i*0.38,done=m.ready!=null&&m.ready<=TODAY;o4.push(T(0.75,yy,4.2,0.34,cut(m.name,44),{s:11,c:c.ink,v:"middle"}),T(4.95,yy,2.6,0.34,m.ready!=null?(done?"Ready since ":"Ready ")+PR.fmtY(m.ready):m.statusText||"",{s:10,c:done?c.ok:c.mute,a:"right",v:"middle"}))});
    /* highlights */
    var hi=String(P.highlights||"").split(/\r?\n/).map(function(x){return x.replace(/^[-•*\s]+/,"").trim()}).filter(Boolean),auto=[];
    P.phases.forEach(function(ph,i){var n=0,d=0;P.items.forEach(function(m){var p=m.ph[i];if(p&&num(p.s)){n++;if(/^done$/i.test(p.status||"")&&inY(p.e))d++}});if(d)auto.push(ph.name+" completed"+(n>1?" for "+d+" of "+n+" "+L.toLowerCase()+"s":""))});
    var cl=P.log.filter(function(l){return l.kind==="Problem"&&l.status==="Closed"}).length;if(cl)auto.push(cl+" problem"+(cl>1?"s":"")+" solved and logged");var ms=P.meet.filter(function(r){return inY(r.date)}).length;if(ms)auto.push(ms+" meeting"+(ms>1?"s":"")+" with minutes");
    o4.push(R(7.95,1.65,SW-8.55,5.05,c.card,{rad:0.14}),T(8.25,1.82,4.2,0.4,hi.length?"Highlights":"Done this year",{s:14,b:true,c:c.acc,v:"middle"}));var rows=(hi.length?hi:auto.slice(-9)).slice(0,9),lh=Math.min(0.5,4.2/Math.max(1,rows.length));
    rows.forEach(function(t,i){var yy=2.35+i*lh;o4.push(R(8.27,yy+lh/2-0.045,0.09,0.09,c.acc,{rad:0.045}),T(8.5,yy,SW-9.35,lh,cut(t,lh>0.45?96:70),{s:lh>0.45?12:10.5,c:c.ink,v:"middle"}))});
    if(!rows.length)o4.push(T(8.25,2.4,SW-9.2,0.9,"Type the highlights of this project in Project info, one per line, and they appear here.",{s:11,i:true,c:c.mute}));
    S.push({dark:true,label:P.name,P:P,p:o4})});
  /* next */
  var nx=[];Ps.forEach(function(P){P.items.forEach(function(m){if(m.ready!=null&&m.ready>TODAY)nx.push({d:m.ready,t:m.name,p:P.name,k:"Ready for use"});m.ph.forEach(function(p,i){if(num(p.s)&&p.s>TODAY&&p.s<=TODAY+120&&P.phases[i].crit)nx.push({d:p.s,t:m.name+": "+P.phases[i].name,p:P.name,k:"Starts"})})})});nx.sort(function(a,b){return a.d-b.d});
  var o5=head("What comes next","Dates ahead in the plan, from today");nx.slice(0,9).forEach(function(n,i){var yy=1.75+i*0.54;o5.push(R(0.75,yy,SW-1.35,0.46,i%2?c.bg:c.card,{rad:0.06}),T(0.95,yy,1.9,0.46,PR.fmtY(n.d),{s:12,b:true,c:c.acc,v:"middle"}),T(2.9,yy,1.6,0.46,n.k,{s:10,c:c.mute,v:"middle"}),T(4.5,yy,5.2,0.46,cut(n.t,60),{s:12,c:c.ink,v:"middle"}),T(9.75,yy,2.9,0.46,cut(n.p,34),{s:10,c:c.mute,a:"right",v:"middle"}))});
  if(!nx.length)o5.push(T(0.75,2.2,11,0.5,"No future dates in the selected projects.",{s:14,i:true,c:c.mute}));o5.push(T(0.75,6.75,11.8,0.35,"Thank you",{s:16,b:true,c:c.ink,v:"middle"}));S.push({dark:true,label:"Next",p:o5});
  return S};
PR.showcaseDialog=function(){if(!PR.db.projects.length){PR.toast("Nothing to show yet.","err");return}var y0=PR.dt(TODAY).getUTCFullYear(),sel={},year=y0;
  function pick(){sel={};PR.db.projects.forEach(function(P){sel[P.id]=inYear(P,year)})}pick();
  function body(){return '<p class="sub">A separate presentation of your projects for a year-end review: the year in numbers, all projects on one line, one page per project, and what comes next. Figures come from the plan; the highlights are the lines you type in each project\'s Project info.</p><div class="fgrid">'+
    '<label class="fl"><span>Title</span><input type="text" data-k="title" value="'+esc(lsg("prn-show-title","")||"Projects "+year)+'"></label><label class="fl"><span>Year</span><select data-k="year">'+[y0+1,y0,y0-1,y0-2].map(function(y){return '<option'+(y===year?" selected":"")+'>'+y+'</option>'}).join("")+'</select></label>'+
    '<label class="fl"><span>Your name</span><input type="text" data-k="name" value="'+esc(lsg("prn-show-name","")||PR.me())+'"></label><label class="fl"><span>Role or team (optional)</span><input type="text" data-k="role" value="'+esc(lsg("prn-show-role",""))+'"></label>'+
    '<div class="fl wide"><span>Projects to show</span><div class="shp">'+PR.db.projects.map(function(P){return '<label><input type="checkbox" data-sp="'+P.id+'"'+(sel[P.id]?" checked":"")+'> '+esc(P.name)+(String(P.highlights||"").trim()?"":' <small>(no highlights typed)</small>')+'</label>'}).join("")+'</div></div>'+
    '<label class="fl wide chk2"><input type="checkbox" data-k="pages" checked> <span>One page per project</span></label></div>'}
  function lsg(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}}
  function opts(m){var g=function(k){return $('[data-k="'+k+'"]',m.body)},ids=$$("[data-sp]",m.body).filter(function(c){return c.checked}).map(function(c){return c.dataset.sp});if(!ids.length){PR.toast("Tick at least one project.","err");return null}
    try{localStorage.setItem("prn-show-title",g("title").value);localStorage.setItem("prn-show-name",g("name").value);localStorage.setItem("prn-show-role",g("role").value)}catch(e){}
    var o={title:g("title").value.trim(),name:g("name").value.trim(),role:g("role").value.trim(),year:+g("year").value,projects:ids,pages:g("pages").checked};return {projects:ids,parts:{},deck:PR.showDeck(o),name:(o.title||"Projects "+o.year).replace(/[<>:"\/\\|?*]/g," ")}}
  var md=PR.modal({title:"Year showcase",wide:true,noFocus:true,body:body(),buttons:[{label:"Close"},{label:"PDF",onClick:function(m){var o=opts(m);if(!o)return false;m.close();PR.exportPdf(o);return false}},
    {label:"PowerPoint",onClick:function(m){var o=opts(m);if(!o)return false;PR.toast("Building the PowerPoint file...");PR.buildPptx(o).then(function(b){PR.download(b,o.name+".pptx");PR.toast("Saved "+o.name+".pptx.")}).catch(function(e){PR.toast("Could not create the PowerPoint file: "+(e&&e.message||e),"err")});return false}},
    {label:"Present",kind:"pri",onClick:function(m){var o=opts(m);if(!o)return false;m.close();PR.present(o);return false}}]});
  md.body.addEventListener("change",function(e){if(e.target.dataset.k==="year"){year=+e.target.value;try{localStorage.removeItem("prn-show-title")}catch(x){}pick();md.body.innerHTML=body()}})};
document.addEventListener("click",function(ev){if(ev.target.closest&&ev.target.closest("#showBtn"))PR.showcaseDialog()});
})();
