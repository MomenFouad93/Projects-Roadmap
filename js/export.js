/* Project Roadmap: slides for Present, PDF, PowerPoint and web page export, plus the export dialog. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,fmt=PR.fmt,fmtY=PR.fmtY,fmtP=PR.fmtP,st=PR.st;
var SW=13.333,SH=7.5;

/* ---------- slide primitives (inches on a 13.333 x 7.5 slide) ---------- */
function R(x,y,w,h,fill,o){o=o||{};return {t:"rect",x:x,y:y,w:w,h:h,fill:fill,line:o.line||null,lw:o.lw||0.75,rad:o.rad||0}}
function T(x,y,w,h,text,o){o=o||{};return {t:"text",x:x,y:y,w:w,h:h,text:String(text==null?"":text),s:o.s||12,c:o.c||PR.TH().ink,b:!!o.b,i:!!o.i,a:o.a||"left",v:o.v||"top",sp:o.sp||0}}
function Ln(x1,y1,x2,y2,c,w,dash){return {t:"line",x:x1,y:y1,w:x2-x1,h:y2-y1,c:c,lw:w||1,dash:dash||null}}
function Dm(x,y,s,fill,line){return {t:"diamond",x:x,y:y,w:s,h:s,fill:fill,line:line||null}}
function Star(x,y,s,fill){return {t:"star",x:x,y:y,w:s,h:s,fill:fill}}
function Ell(x,y,w,h,c,lw,tr){return {t:"ellipse",x:x,y:y,w:w,h:h,c:c,lw:lw,tr:tr}}
function cut(s,n){s=String(s||"");return s.length>n?s.slice(0,n-1)+"…":s}
function sv(){return PR.STY()==="servier"}
function brand(x,y,dark,P){
  if(sv()){var c=dark?"FFFFFF":"242269";return [Star(x,y+0.02,0.26,"F55B41"),T(x+0.32,y,1.2,0.22,"SERVIER",{s:12,b:true,c:c,sp:3,v:"middle"}),T(x+0.32,y+0.22,1.2,0.18,"moved by you",{s:8,i:true,c:"F55B41",v:"middle"})]}
  return P&&P.company?[T(x-1.6,y+0.04,3.1,0.3,cut(P.company,40),{s:10,b:true,c:PR.TH().muted,a:"right",v:"middle"})]:[]}
function frame(title,sub){var t=PR.TH();
  if(sv()){var o=[R(0,0,SW,0.07,"F55B41"),R(0,0.07,SW,0.86,"242269"),T(0.5,0.12,10.6,0.5,title,{s:24,b:true,c:"FFFFFF",v:"middle"})];if(sub)o.push(T(0.5,0.58,11,0.3,sub,{s:11,i:true,c:"C9CBF2",v:"middle"}));return o}
  var o2=[T(0.5,0.22,12.3,0.5,title,{s:24,b:true,c:t.head,v:"middle"}),Ln(0.5,0.98,SW-0.5,0.98,t.accent,1.5)];if(sub)o2.push(T(0.5,0.66,12.3,0.28,sub,{s:11,c:t.muted,v:"middle"}));return o2}
function footer(n,N,label,P){var t=PR.TH();return [Ln(0.5,7.0,SW-0.5,7.0,t.grid,0.75),T(0.5,7.06,8.4,0.3,fmtY(TODAY)+"   |   "+cut(label,60)+"   |   "+n+" / "+N,{s:9,c:t.muted,v:"middle"})].concat(brand(SW-2.0,7.04,false,P))}

function gantt(P,x,y,w,h,list){var o=[],t=PR.TH(),lw=2.6,ax=x+lw,aw=w-lw,rg=PR.rangeOf(P,list),span=rg.b-rg.a+5,X=function(d){return ax+(d-rg.a)/span*aw},ms=PR.months(rg),step=ms.length>14?2:1;
  o.push(R(ax,y,aw,0.32,t.tint));
  ms.forEach(function(m,k){var mx=X(m.d);o.push(Ln(mx,y,mx,y+h,t.grid,0.75));if(k%step===0)o.push(T(mx+0.04,y+0.02,Math.max(0.3,aw/ms.length*step-0.06),0.28,m.label+(m.label==="Jan"||k===0?" "+String(m.y).slice(2):""),{s:9,b:true,c:t.head,v:"middle"}))});
  var rh=Math.min(0.62,(h-0.4)/Math.max(1,list.length)),yy=y+0.4;
  list.forEach(function(m,k){var ry=yy+k*rh;if(k%2===1)o.push(R(x,ry,w,rh,t.alt));
    o.push(T(x+0.05,ry,lw-0.15,rh*0.62,cut(m.name,30),{s:rh>0.45?11:9,b:true,c:t.head,v:"middle"}));o.push(T(x+0.05,ry+rh*0.55,lw-0.15,rh*0.42,cut(m.loc,34),{s:8,c:t.muted}));
    var bh=rh*0.5,by=ry+rh*0.1,ln=PR.lanes(P,m),lh=(bh-(ln.n-1)*0.02)/ln.n;
    m.ph.forEach(function(p,i){if(!num(p.s)||!PR.shown(P,i))return;var bx=X(p.s),bw=Math.max(0.04,X(p.e+1)-bx),ly=by+ln.L[i]*(lh+0.02);
      o.push(R(bx,ly,bw,lh,PR.pc(P,i),P.phases[i].crit?{line:t.today,lw:1}:{}));
      if(bw>0.75&&lh>=0.14)o.push(T(bx+0.03,ly,bw-0.06,lh,cut(P.phases[i].short,Math.floor(bw*9)),{s:lh>=0.22?8:6.5,b:true,c:PR.pt(P,i),v:"middle"}))});
    if(m.stop){var sx=X(m.stop.s);o.push(R(sx,by+bh+rh*0.07,Math.max(0.05,X(m.stop.e+1)-sx),rh*0.13,t.stop))}
    if(m.ready!=null)o.push(Dm(X(m.ready+.5)-0.11,by+bh/2-0.11,0.22,t.ms,t.msLine));
    if(!m.planned)o.push(T(ax+0.1,by,4,bh,"Not scheduled yet",{s:9,i:true,c:t.muted,v:"middle"}))});
  if(TODAY>=rg.a&&TODAY<=rg.b){var tx=X(TODAY+.5);o.push(Ln(tx,y+0.32,tx,yy+list.length*rh,t.today,1.5,"dash"));o.push(R(tx-0.3,y+0.33,0.6,0.2,t.today,{rad:0.04}));o.push(T(tx-0.3,y+0.33,0.6,0.2,"Today",{s:7,b:true,c:"FFFFFF",a:"center",v:"middle"}))}
  return o}
function legendRow(P,x,y,w){var t=PR.TH(),o=[],keys=[];
  if(!sv()){var seen={};P.phases.forEach(function(p,i){if(!PR.shown(P,i))return;var k=p.crit?"Critical ("+p.short+")":(p.stage||"Other");if(!seen[k]){seen[k]=1;keys.push([i,k])}})}
  else P.phases.forEach(function(p,i){if(PR.shown(P,i))keys.push([i,p.short])});
  var cw=Math.min(!sv()?2.2:1.6,(w-3.3)/Math.max(1,keys.length));
  keys.forEach(function(kk,k){var cx=x+k*cw;o.push(R(cx,y,0.16,0.16,PR.pc(P,kk[0])));o.push(T(cx+0.2,y-0.03,cw-0.24,0.22,cut(kk[1],Math.floor((cw-0.24)*13)),{s:7.5,v:"middle"}))});
  var cx=x+keys.length*cw+0.1;o.push(R(cx,y+0.04,0.3,0.08,t.stop));o.push(T(cx+0.36,y-0.03,1.1,0.22,"Production stop",{s:7.5,c:t.stop,b:true,v:"middle"}));
  cx+=1.55;o.push(Dm(cx,y-0.01,0.18,t.ms,t.msLine));o.push(T(cx+0.24,y-0.03,1.3,0.22,"Ready for production",{s:7.5,v:"middle"}));return o}

/* ---------- one project's slides ---------- */
function sel(P,opts){var ids=opts.items&&opts.items[P.id];return ids?P.items.filter(function(m){return ids.indexOf(m.id)>=0}):P.items}
function projectSlides(P,opts,out){
  var ms=sel(P,opts),pt=opts.parts,t=PR.TH(),L=PR.db.settings.itemLabel,k=PR.kpi(P),S=[],lbl=P.name;
  if(pt.cover){
    if(sv())S.push({dark:true,p:[R(0,0,SW,SH,"242269"),Ell(6.2,-3.6,11,10,"FFFFFF",28,88),Ell(8.4,-1.2,8,7.6,"FFFFFF",10,80),R(0,0,SW,0.08,"F55B41"),
      T(0.8,2.2,9,0.4,"PROJECT ROADMAP",{s:14,b:true,c:"F55B41",sp:4}),T(0.8,2.65,10.5,1.6,P.name,{s:40,b:true,c:"FFFFFF"}),
      T(0.8,4.35,10.5,0.45,[P.company,P.site].filter(Boolean).join(", "),{s:16,c:"D3DEF2"}),T(0.8,4.85,10.5,0.4,[P.owner,"Status at "+fmtY(TODAY)].filter(Boolean).join("   |   "),{s:12,i:true,c:"C9CBF2"})].concat(brand(SW-2.1,6.85,true,P))});
    else S.push({dark:true,p:[R(0,0,SW,SH,"FFFFFF"),R(0.8,2.15,0.09,2.75,t.accent),T(1.15,2.1,10,0.35,cut(P.company||"Project roadmap",60).toUpperCase(),{s:13,b:true,c:t.accent,sp:2}),
      T(1.15,2.5,11,1.5,P.name,{s:38,b:true,c:t.head}),T(1.15,4.05,11,0.4,P.site||"",{s:16,c:t.muted}),T(1.15,4.5,11,0.4,[P.owner,"Status at "+fmtY(TODAY)].filter(Boolean).join("   |   "),{s:12,c:t.muted}),
      Ln(0.8,6.9,SW-0.8,6.9,t.grid,0.75),T(0.8,6.95,11.7,0.3,"Project roadmap: schedule, production stops and responsibilities",{s:9,c:t.muted,v:"middle"})]})}
  if(pt.glance&&ms.length){var per=9;for(var a=0;a<ms.length;a+=per){var chunk=ms.slice(a,a+per),pg=ms.length>per?" ("+(a/per+1)+"/"+Math.ceil(ms.length/per)+")":"";
    var tiles=[[k.n,L+"s"],[PR.money(k.bud),"Budget set"],[k.stopNow,"Lines stopped now"],[k.longest?k.longest+" wks":"-","Longest stop"],[k.next?fmtY(k.next.ready):"-","Next ready"]];
    var o=frame("Plan at a glance"+pg,P.name+" · "+(Object.keys(opts.hide||{}).some(function(h){return opts.hide[h]})?"Selected stages only":"From URS to release, every "+L.toLowerCase()+" on one timeline"));
    tiles.forEach(function(tl,i){var tx=0.5+i*2.5,c=t.tiles[i];o.push(R(tx,1.1,2.3,0.78,"FFFFFF",{line:sv()?c:t.grid,lw:sv()?1.5:0.75,rad:sv()?0.08:0}));if(!sv())o.push(R(tx,1.1,0.06,0.78,c));
      o.push(T(tx,1.13,2.3,0.45,tl[0],{s:18,b:true,c:c,a:"center",v:"middle"}));o.push(T(tx,1.56,2.3,0.26,String(tl[1]).toUpperCase(),{s:8,b:true,c:t.muted,a:"center",v:"middle",sp:1}))});
    S.push({p:o.concat(gantt(P,0.5,2.05,SW-1,4.55,chunk)).concat(legendRow(P,0.5,6.72,SW-1))})}}
  if(pt.matrix&&ms.length){var idx=P.phases.map(function(p,i){return i}).filter(function(i){return PR.shown(P,i)}),perM=11;
    for(var b=0;b<ms.length;b+=perM){var ch=ms.slice(b,b+perM),pgm=ms.length>perM?" ("+(b/perM+1)+"/"+Math.ceil(ms.length/perM)+")":"";
      var om=frame("Phase matrix"+pgm,P.name+" · dates of every phase. Green = done, yellow = now, red = late");
      var nw=2.5,cw=(SW-1-nw)/Math.max(1,idx.length),rh=Math.min(0.46,(6.55-1.65)/ch.length);
      om.push(R(0.5,1.15,nw,0.45,t.tint));om.push(T(0.58,1.15,nw-0.1,0.45,L,{s:10,b:true,c:t.head,v:"middle"}));
      idx.forEach(function(i,c){om.push(R(0.5+nw+c*cw,1.15,cw-0.02,0.45,PR.pc(P,i)));om.push(T(0.5+nw+c*cw,1.15,cw-0.02,0.45,cut(P.phases[i].short,Math.max(3,Math.floor(cw*9)))+(P.phases[i].crit?" !":""),{s:8,b:true,c:PR.pt(P,i),a:"center",v:"middle"}))});
      ch.forEach(function(m,r){var ry=1.65+r*rh;if(r%2===1)om.push(R(0.5,ry,SW-1,rh,t.alt));om.push(T(0.58,ry,nw-0.1,rh,cut(m.name,30)+"\n"+cut(m.loc,34),{s:9,b:true,c:t.head,v:"middle"}));
        idx.forEach(function(i,c){var p=m.ph[i],sk=PR.phStat(p),fill=sk==="dn"?"E2EFDA":sk==="ip"?"FFF2CC":sk==="dl"?t.today:sk==="oh"?"D9D9D9":"FFFFFF",tc=sk==="dl"?"FFFFFF":sk==="na"?t.muted:t.ink;
          var tx=sk==="na"?"N/A":num(p.s)?fmt(p.s)+(p.e!==p.s?"\n"+fmt(p.e):""):"-";om.push(R(0.5+nw+c*cw+0.02,ry+0.03,cw-0.06,rh-0.06,fill,{line:t.grid,lw:0.5}));om.push(T(0.5+nw+c*cw+0.02,ry+0.03,cw-0.06,rh-0.06,tx,{s:7.5,c:tc,b:sk==="dl"||sk==="ip",a:"center",v:"middle"}))})});
      S.push({p:om})}}
  var stops=ms.filter(function(m){return m.stop}).sort(function(a,b){return a.stop.s-b.stop.s});
  if(pt.stops){var o2=frame("When production stops",P.name+" · planned production-stop windows, in weeks. Plan output and stock around these dates.");
    if(!stops.length)o2.push(T(0.5,1.4,12,0.5,"No production stop is set yet.",{s:16,i:true,c:t.muted}));
    else{var ra=PR.monthStart(Math.min.apply(null,stops.map(function(m){return m.stop.s}).concat([TODAY]))),rb=PR.monthEnd(Math.max.apply(null,stops.map(function(m){return m.stop.e}).concat([TODAY])));
      var ax=3.4,aw=6.6,X=function(d){return ax+(d-ra)/(rb-ra+3)*aw},rows=stops.slice(0,10),rh2=Math.min(0.5,4.9/rows.length),y0=1.75;
      o2.push(T(0.5,1.2,2.8,0.4,L,{s:10,b:true,c:t.muted,v:"middle"}),T(10.2,1.2,1.0,0.4,"Weeks",{s:10,b:true,c:t.muted,v:"middle",a:"center"}),T(11.2,1.2,1.7,0.4,"Window",{s:10,b:true,c:t.muted,v:"middle"}));
      PR.months({a:ra,b:rb}).forEach(function(m){var mx=X(m.d);o2.push(Ln(mx,1.6,mx,y0+rows.length*rh2,t.grid,0.75));o2.push(T(mx+0.03,1.3,0.6,0.26,m.label,{s:8,b:true,c:t.head,v:"middle"}))});
      rows.forEach(function(m,kk){var ry=y0+kk*rh2;if(kk%2===0)o2.push(R(0.5,ry,SW-1,rh2,t.alt));o2.push(T(0.55,ry,2.8,rh2,cut(m.name,28)+"\n"+cut(m.loc,32),{s:9,c:t.head,v:"middle"}));var sx=X(m.stop.s);o2.push(R(sx,ry+rh2*0.22,Math.max(0.05,X(m.stop.e+1)-sx),rh2*0.56,t.stop));
        o2.push(T(10.2,ry,1.0,rh2,String(m.stop.w),{s:14,b:true,c:t.stop,a:"center",v:"middle"}));o2.push(T(11.2,ry,1.7,rh2,fmt(m.stop.s)+" → "+fmtY(m.stop.e),{s:8.5,v:"middle"}))});
      if(TODAY>=ra&&TODAY<=rb){var tx2=X(TODAY+.5);o2.push(Ln(tx2,1.6,tx2,y0+rows.length*rh2,t.today,1.5,"dash"))}
      var noStop=ms.filter(function(m){return !m.stop}).map(function(m){return m.name});if(noStop.length)o2.push(T(0.5,6.62,12.3,0.32,"No stop set: "+cut(noStop.join(", "),150),{s:8.5,i:true,c:t.muted,v:"middle"}))}
    S.push({p:o2})}
  if(pt.next){var nx=[];ms.forEach(function(m){m.ph.forEach(function(q,i){if(num(q.s)&&PR.shown(P,i)&&q.e>=TODAY&&q.s<=TODAY+28&&!/^(done|n\/a)$/i.test(q.status||""))nx.push({m:m,q:q,i:i})})});nx.sort(function(a,b){return a.q.s-b.q.s});
    for(var b0=0;b0<Math.max(1,nx.length);b0+=11){var part=nx.slice(b0,b0+11);
      var o3=frame("Next 4 weeks"+(nx.length>11?" ("+(b0/11+1)+"/"+Math.ceil(nx.length/11)+")":""),P.name+" · what is running or starting until "+fmtY(TODAY+28)+", who does it and who must attend");
      var cols=[[0.5,2.9,L],[3.4,2.6,"Phase"],[6.0,1.9,"Dates"],[7.9,2.2,"Executed by"],[10.1,2.73,"Teams attending"]];
      o3.push(R(0.5,1.15,SW-1,0.38,t.accent));cols.forEach(function(c){o3.push(T(c[0]+0.08,1.15,c[1]-0.1,0.38,c[2],{s:10,b:true,c:"FFFFFF",v:"middle"}))});
      if(!part.length)o3.push(T(0.6,1.7,12,0.5,"Nothing is running or starting in the next 4 weeks.",{s:14,i:true,c:t.muted}));
      part.forEach(function(e,kk){var ry=1.53+kk*0.46,now=TODAY>=e.q.s;if(kk%2===1)o3.push(R(0.5,ry,SW-1,0.46,t.alt));
        o3.push(T(0.58,ry,2.8,0.46,cut(e.m.name,30),{s:10,b:true,c:t.head,v:"middle"}));o3.push(R(3.42,ry+0.15,0.16,0.16,PR.pc(P,e.i)));
        o3.push(T(3.65,ry,2.35,0.46,cut(P.phases[e.i].name,28)+(P.phases[e.i].crit?" (critical)":""),{s:9.5,v:"middle"}));
        o3.push(T(6.08,ry,1.8,0.46,now?"Now, until "+fmt(e.q.e):fmt(e.q.s)+" → "+fmt(e.q.e),{s:9.5,b:now,c:now?t.today:t.ink,v:"middle"}));
        o3.push(T(7.98,ry,2.1,0.46,cut([e.q.exec,e.q.co].filter(Boolean).join(" · ")||"-",30),{s:9,v:"middle"}));o3.push(T(10.18,ry,2.6,0.46,cut(e.q.teams.join(", ")||"-",44),{s:8.5,v:"middle"}))});
      S.push({p:o3})}}
  if(pt.actions){var acts=P.actions.filter(function(a){return a.status!=="Done"}).sort(function(a,b){return (num(a.due)?a.due:9e9)-(num(b.due)?b.due:9e9)});
    for(var c0=0;c0<Math.max(1,acts.length);c0+=11){var pa=acts.slice(c0,c0+11),o4=frame("Open actions"+(acts.length>11?" ("+(c0/11+1)+"/"+Math.ceil(acts.length/11)+")":""),P.name+" · decisions, approvals and follow-ups still open");
      var cc=[[0.5,6.0,"Action"],[6.5,2.4,L],[8.9,2.0,"Owner"],[10.9,1.1,"Due"],[12.0,0.83,"Status"]];o4.push(R(0.5,1.15,SW-1,0.38,t.accent));cc.forEach(function(c){o4.push(T(c[0]+0.08,1.15,c[1]-0.1,0.38,c[2],{s:10,b:true,c:"FFFFFF",v:"middle"}))});
      if(!pa.length)o4.push(T(0.6,1.7,12,0.5,"No open actions.",{s:14,i:true,c:t.muted}));
      pa.forEach(function(a,kk){var ry=1.53+kk*0.46,it=a.item&&PR.findItem(P,a.item),late=num(a.due)&&a.due<TODAY;if(kk%2===1)o4.push(R(0.5,ry,SW-1,0.46,t.alt));
        o4.push(T(0.58,ry,5.9,0.46,cut(a.text,80),{s:10,v:"middle"}),T(6.58,ry,2.3,0.46,cut(it?it.name:"General",26),{s:9,v:"middle"}),T(8.98,ry,1.9,0.46,cut(a.owner,24),{s:9,v:"middle"}),T(10.98,ry,1.0,0.46,num(a.due)?fmt(a.due):"-",{s:9.5,b:late,c:late?t.today:t.ink,v:"middle"}),T(12.08,ry,0.75,0.46,a.status,{s:8,v:"middle"}))});
      S.push({p:o4})}}
  if(pt.itemPages)ms.forEach(function(m){var ph=P.phases,o5=frame(m.name,[P.name,m.loc,m.vendor].filter(Boolean).join("   |   "));
    var facts=[["Status today",m.statusText,t.tiles[0]],["Budget",PR.budText(m.budget)+(num(m.spent)?" (spent "+PR.money(m.spent)+")":""),t.tiles[1]],["Comes out / replaces",m.out||"Nothing",t.tiles[3]],["Production stop",m.stop?fmt(m.stop.s)+" → "+fmtY(m.stop.e)+" ("+m.stop.w+" wks)":"None set",t.stop],["Ready for production",m.ready!=null?fmtY(m.ready):"Not scheduled",t.tiles[4]]];
    var fw=(SW-1-0.4)/5;facts.forEach(function(f,i){var fx=0.5+i*(fw+0.1);o5.push(R(fx,1.08,fw,0.72,t.alt,{rad:sv()?0.06:0}));o5.push(R(fx,1.08,0.07,0.72,f[2]));
      o5.push(T(fx+0.16,1.12,fw-0.2,0.22,f[0].toUpperCase(),{s:7.5,b:true,c:t.muted,sp:1}));o5.push(T(fx+0.16,1.34,fw-0.22,0.44,cut(f[1],52),{s:10,b:true,c:f[2]}))});
    if(m.notes)o5.push(T(0.5,1.86,SW-1,0.3,cut(m.notes,190),{s:9,i:true,c:t.muted,v:"middle"}));
    var idx=ph.map(function(q,i){return i}).filter(function(i){return PR.shown(P,i)}),top=2.25,rh3=Math.min(0.36,(6.62-(top+0.28)-(m.stop?0.26:0))/Math.max(1,idx.length));
    var lo=[],hi=[];idx.forEach(function(i){var q=m.ph[i];if(num(q.s)){lo.push(q.s);hi.push(q.e)}});if(m.stop){lo.push(m.stop.s);hi.push(m.stop.e)}
    var ra2,rb2;if(lo.length){ra2=PR.monthStart(Math.min.apply(null,lo));rb2=PR.monthEnd(Math.max.apply(null,hi))}
    var ax2=3.0,aw2=5.6,X2=function(d){return ax2+(d-ra2)/(rb2-ra2+2)*aw2};
    o5.push(T(0.5,top-0.02,2.4,0.26,"PHASE",{s:8,b:true,c:t.muted,sp:1}),T(8.75,top-0.02,1.2,0.26,"DATES",{s:8,b:true,c:t.muted,sp:1}),T(10.0,top-0.02,2.9,0.26,"WHO  ·  TEAMS",{s:8,b:true,c:t.muted,sp:1}));
    var gy=top+0.28;
    if(lo.length){var mm=PR.months({a:ra2,b:rb2}),stp=mm.length>8?2:1;mm.forEach(function(q,kk){var mx=X2(q.d);o5.push(Ln(mx,gy,mx,gy+idx.length*rh3,t.grid,0.75));if(kk%stp===0)o5.push(T(mx+0.03,top-0.02,0.6,0.26,q.label,{s:8,b:true,c:t.head}))})}
    idx.forEach(function(i,kk){var q=m.ph[i],ry=gy+kk*rh3,s=PR.phStat(q);if(kk%2===0)o5.push(R(0.5,ry,SW-1,rh3,t.alt));
      o5.push(R(0.55,ry+rh3*0.25,0.12,rh3*0.5,PR.pc(P,i)));o5.push(T(0.75,ry,2.2,rh3,cut(ph[i].name,30)+(ph[i].crit?" *":""),{s:9,b:ph[i].crit,c:ph[i].crit?t.today:t.ink,v:"middle"}));
      if(num(q.s)&&lo.length){var bx=X2(q.s);o5.push(R(bx,ry+rh3*0.2,Math.max(0.05,X2(q.e+1)-bx),rh3*0.6,PR.pc(P,i),ph[i].crit?{line:t.today,lw:1}:{}))}
      var mark=s==="dn"?"✓ ":s==="dl"?"! ":"";
      o5.push(T(8.75,ry,1.25,rh3,num(q.s)?mark+fmt(q.s)+" – "+fmt(q.e):(s==="na"?"N/A":"-"),{s:8.5,c:s==="dl"?t.today:s==="dn"?"548235":t.ink,b:s==="dl"||s==="ip",v:"middle"}));
      o5.push(T(10.0,ry,2.85,rh3,cut([q.exec,q.co].filter(Boolean).join(" · ")+(q.teams.length?"  ·  "+q.teams.join(", "):"")+(q.ref?"  ·  Ref "+q.ref:""),64)||"-",{s:7.5,v:"middle"}))});
    if(!lo.length)o5.push(R(ax2,gy+rh3*0.2,aw2,rh3*1.6,"FFFFFF",{line:t.grid}),T(ax2,gy+rh3*0.2,aw2,rh3*1.6,"No dates set yet.",{s:11,i:true,c:t.muted,a:"center",v:"middle"}));
    if(m.stop&&lo.length){var sy=gy+idx.length*rh3+0.06,sx2=X2(m.stop.s);o5.push(R(sx2,sy,Math.max(0.05,X2(m.stop.e+1)-sx2),0.12,t.stop));o5.push(T(0.75,sy-0.06,2.2,0.24,"Production stop",{s:8.5,b:true,c:t.stop,v:"middle"}))}
    if(lo.length&&TODAY>=ra2&&TODAY<=rb2){var tx3=X2(TODAY+.5);o5.push(Ln(tx3,gy,tx3,gy+idx.length*rh3,t.today,1.25,"dash"))}
    S.push({p:o5})});
  S.forEach(function(s){s.label=lbl;s.P=P});return S}

/* the whole deck: opts = {projects:[ids], parts:{...}, items:{projectId:[itemIds]}, hide:{stage:true}} */
PR.SL={R:R,T:T,Ln:Ln,Dm:Dm,Star:Star,Ell:Ell,cut:cut,SW:SW,SH:SH};
PR.buildSlides=function(opts){
  if(opts.deck)return opts.deck;
  var saved=st.hide;st.hide=opts.hide||{};
  try{
    var Ps=opts.projects.map(PR.findProject).filter(Boolean),S=[];Ps.forEach(PR.derive);
    if(Ps.length>1&&opts.parts.cover){var t=PR.TH(),o;
      if(sv())S.push({dark:true,label:"Portfolio",p:[R(0,0,SW,SH,"242269"),Ell(6.2,-3.6,11,10,"FFFFFF",28,88),R(0,0,SW,0.08,"F55B41"),T(0.8,2.4,9,0.4,"PROJECT PORTFOLIO",{s:14,b:true,c:"F55B41",sp:4}),T(0.8,2.85,10.5,1.4,"Project roadmap overview",{s:38,b:true,c:"FFFFFF"}),T(0.8,4.4,10.5,0.4,Ps.length+" projects | Status at "+fmtY(TODAY),{s:14,c:"D3DEF2"})].concat(brand(SW-2.1,6.85,true))});
      else S.push({dark:true,label:"Portfolio",p:[R(0,0,SW,SH,"FFFFFF"),R(0.8,2.3,0.09,2.4,t.accent),T(1.15,2.25,10,0.35,"PROJECT PORTFOLIO",{s:13,b:true,c:t.accent,sp:2}),T(1.15,2.65,11,1.4,"Project roadmap overview",{s:38,b:true,c:t.head}),T(1.15,4.2,11,0.4,Ps.length+" projects | Status at "+fmtY(TODAY),{s:15,c:t.muted})]});
      o=frame("Portfolio at a glance","All selected projects, status at "+fmtY(TODAY));
      var cols=[[0.5,3.4,"Project"],[3.9,2.2,"Lead"],[6.1,0.9,PR.db.settings.itemLabel+"s"],[7.0,2.2,"Window"],[9.2,1.2,"Time elapsed"],[10.4,1.1,"Late phases"],[11.5,1.33,"Open actions"]];
      o.push(R(0.5,1.15,SW-1,0.4,t.accent));cols.forEach(function(c){o.push(T(c[0]+0.08,1.15,c[1]-0.1,0.4,c[2],{s:10,b:true,c:"FFFFFF",v:"middle"}))});
      Ps.slice(0,10).forEach(function(P,k){var ry=1.55+k*0.5,kp=PR.kpi(P),pp=PR.pctProject(P),a=[],b=[];P.items.forEach(function(m){if(m.first!=null){a.push(m.first);b.push(m.last)}});var op=P.actions.filter(function(x){return x.status!=="Done"}).length;
        if(k%2===1)o.push(R(0.5,ry,SW-1,0.5,t.alt));
        o.push(T(0.58,ry,3.3,0.5,cut(P.name,36),{s:11,b:true,c:t.head,v:"middle"}),T(3.98,ry,2.1,0.5,cut(P.owner||"-",24),{s:9.5,v:"middle"}),T(6.18,ry,0.8,0.5,String(kp.n),{s:11,v:"middle"}),T(7.08,ry,2.1,0.5,a.length?fmt(Math.min.apply(null,a))+" → "+fmtY(Math.max.apply(null,b)):"-",{s:9.5,v:"middle"}),
          T(9.28,ry,1.1,0.5,pp==null?"-":pp+"%",{s:11,v:"middle"}),T(10.48,ry,1.0,0.5,String(kp.del),{s:11,b:kp.del>0,c:kp.del?t.today:t.ink,v:"middle"}),T(11.58,ry,1.2,0.5,String(op),{s:11,v:"middle"}))});
      S.push({label:"Portfolio",p:o})}
    Ps.forEach(function(P){S=S.concat(projectSlides(P,opts,S))});
    if(sv()&&opts.parts.cover)S.push({dark:true,label:"",p:[R(0,0,SW,SH,"242269"),Ell(2.2,-1.6,9,10.6,"FFFFFF",22,86),Star(SW/2-0.45,SH/2-0.45,0.9,"F55B41")]});
    var N=S.length;S.forEach(function(s,i){if(!s.dark)s.p=s.p.concat(footer(i+1,N,s.label||"Project roadmap",s.P))});return S}
  finally{st.hide=saved}};

/* ---------- render a slide as HTML ---------- */
var PX=96;
PR.slideEl=function(sl){var d=document.createElement("div");d.className="slide";d.style.fontFamily=PR.TH().css;var h="";
  sl.p.forEach(function(q){var st2="left:"+q.x*PX+"px;top:"+q.y*PX+"px;width:"+Math.abs(q.w)*PX+"px;height:"+Math.abs(q.h)*PX+"px;";
    if(q.t==="rect")h+='<div class="p" style="'+st2+'background:#'+q.fill+';'+(q.line?"border:"+(q.lw*PX/72).toFixed(2)+"px solid #"+q.line+";":"")+(q.rad?"border-radius:"+q.rad*PX+"px;":"")+'"></div>';
    else if(q.t==="text")h+='<div class="p tx" style="'+st2+'font-size:'+(q.s*PX/72).toFixed(2)+'px;color:#'+q.c+';font-weight:'+(q.b?700:400)+';font-style:'+(q.i?"italic":"normal")+';text-align:'+q.a+';justify-content:'+({top:"flex-start",middle:"center",bottom:"flex-end"})[q.v]+';letter-spacing:'+(q.sp?(q.sp*1.33).toFixed(1)+"px":"normal")+'">'+esc(q.text)+'</div>';
    else if(q.t==="line"){var len=Math.sqrt(q.w*q.w+q.h*q.h)*PX,ang=Math.atan2(q.h,q.w);h+='<div class="p" style="left:'+q.x*PX+'px;top:'+q.y*PX+'px;width:'+len+'px;height:0;border-top:'+(q.lw*PX/72).toFixed(2)+'px '+(q.dash?"dashed":"solid")+' #'+q.c+';transform-origin:0 0;transform:rotate('+ang+'rad)"></div>'}
    else if(q.t==="diamond")h+='<svg class="p" style="'+st2+'overflow:visible" viewBox="0 0 10 10"><polygon points="5,0 10,5 5,10 0,5" fill="#'+q.fill+'"'+(q.line?' stroke="#'+q.line+'" stroke-width="0.9"':"")+'/></svg>';
    else if(q.t==="star")h+='<svg class="p" style="'+st2+'" viewBox="0 0 24 24"><polygon fill="#'+q.fill+'" points="12,0 14.3,6.5 20.5,3.5 17.5,9.7 24,12 17.5,14.3 20.5,20.5 14.3,17.5 12,24 9.7,17.5 3.5,20.5 6.5,14.3 0,12 6.5,9.7 3.5,3.5 9.7,6.5"/></svg>';
    else if(q.t==="ellipse")h+='<div class="p" style="'+st2+'border-radius:50%;border:'+(q.lw*PX/72).toFixed(1)+'px solid rgba(255,255,255,'+((100-q.tr)/100).toFixed(2)+')"></div>'});
  d.innerHTML=h;return d};

/* ---------- present ---------- */
var deck=[],di=0,presFs=false;
function fitStage(){var box=$("#stage"),el=box.firstChild;if(!el)return;var s=Math.min(innerWidth/1280,innerHeight/720);el.style.transform="scale("+s+")";box.style.width=1280*s+"px";box.style.height=720*s+"px"}
function showSlide(i){di=Math.max(0,Math.min(deck.length-1,i));var box=$("#stage");box.innerHTML="";box.appendChild(PR.slideEl(deck[di]));fitStage();$("#pNum").textContent=(di+1)+" / "+deck.length}
PR.present=function(opts){opts=opts||PR.defaultExport();deck=PR.buildSlides(opts);if(!deck.length){PR.toast("Nothing selected to present.","err");return}
  var pb=$("#presentBox");pb.classList.add("on");pb.setAttribute("aria-hidden","false");document.body.classList.add("presenting");showSlide(0);presFs=false;
  try{var r=pb.requestFullscreen&&pb.requestFullscreen();if(r&&r.then)r.then(function(){presFs=true}).catch(function(){})}catch(e){}};
PR.closePresent=function(){var pb=$("#presentBox");pb.classList.remove("on");pb.setAttribute("aria-hidden","true");document.body.classList.remove("presenting");presFs=false;try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}};
PR.presenting=function(){return $("#presentBox").classList.contains("on")};
PR.presentKey=function(ev){if(ev.key==="ArrowRight"||ev.key===" "||ev.key==="PageDown"){ev.preventDefault();showSlide(di+1)}else if(ev.key==="ArrowLeft"||ev.key==="PageUp"){ev.preventDefault();showSlide(di-1)}else if(ev.key==="Escape")PR.closePresent();else if(ev.key==="Home")showSlide(0);else if(ev.key==="End")showSlide(deck.length-1)};
addEventListener("resize",fitStage);
document.addEventListener("fullscreenchange",function(){if(!document.fullscreenElement&&presFs&&PR.presenting())PR.closePresent();else setTimeout(fitStage,50)});
$("#pPrev").addEventListener("click",function(){showSlide(di-1)});$("#pNext").addEventListener("click",function(){showSlide(di+1)});$("#pClose").addEventListener("click",PR.closePresent);$("#stage").addEventListener("click",function(){showSlide(di+1)});

/* ---------- files ---------- */
function base(opts){var Ps=opts.projects.map(PR.findProject).filter(Boolean);return (Ps.length===1?Ps[0].name:"Project_Roadmap_Portfolio").replace(/[^\w\- ]+/g,"").trim().replace(/\s+/g,"_")||"Project_Roadmap"}
PR.exportPdf=function(opts){var root=$("#printRoot");root.innerHTML="";var s=PR.buildSlides(opts);s.forEach(function(x){root.appendChild(PR.slideEl(x))});if(!s.length)return 0;
  setTimeout(function(){window.print()},80);return s.length};
PR.buildPptx=function(opts){
  var slides=PR.buildSlides(opts),pres=new PptxGenJS(),Ps=opts.projects.map(PR.findProject).filter(Boolean);pres.layout="LAYOUT_WIDE";pres.author=(Ps[0]&&Ps[0].owner)||"";pres.company=(Ps[0]&&Ps[0].company)||"";pres.title=Ps.length===1?Ps[0].name:"Project roadmap";
  var SHP=pres.ShapeType||pres.shapes,F=PR.TH().font;
  slides.forEach(function(sl){var s=pres.addSlide();
    sl.p.forEach(function(q){
      if(q.t==="rect"){var o={x:q.x,y:q.y,w:q.w,h:q.h,fill:{color:q.fill},line:q.line?{color:q.line,width:q.lw}:{type:"none"}};if(q.rad){o.rectRadius=Math.min(q.rad,0.5);s.addShape(SHP.roundRect,o)}else s.addShape(SHP.rect,o)}
      else if(q.t==="text"){if(!q.text)return;s.addText(q.text,{x:q.x,y:q.y,w:q.w,h:q.h,fontFace:F,fontSize:q.s,color:q.c,bold:q.b,italic:q.i,align:q.a,valign:q.v,margin:0,isTextBox:true,charSpacing:q.sp||undefined,fit:"none"})}
      else if(q.t==="line")s.addShape(SHP.line,{x:q.x,y:q.y,w:Math.abs(q.w),h:Math.abs(q.h),line:{color:q.c,width:q.lw,dashType:q.dash?"dash":"solid"}});
      else if(q.t==="diamond")s.addShape(SHP.diamond,{x:q.x,y:q.y,w:q.w,h:q.h,fill:{color:q.fill},line:q.line?{color:q.line,width:1}:{type:"none"}});
      else if(q.t==="star")s.addShape(SHP.star8,{x:q.x,y:q.y,w:q.w,h:q.h,fill:{color:q.fill},line:{type:"none"}});
      else if(q.t==="ellipse")s.addShape(SHP.ellipse,{x:q.x,y:q.y,w:q.w,h:q.h,fill:{type:"none"},line:{color:q.c,width:q.lw,transparency:q.tr}})})});
  /* repack without folder entries so the file also opens from OneDrive and SharePoint */
  return pres.write({outputType:"arraybuffer"}).then(function(buf){return JSZip.loadAsync(buf)}).then(function(z){
    var nz=new JSZip(),jobs=[];z.forEach(function(path,f){if(!f.dir)jobs.push(f.async("uint8array").then(function(d){return [path,d]}))});
    return Promise.all(jobs).then(function(all){all.forEach(function(x){nz.file(x[0],x[1],{createFolders:false})});
      return nz.generateAsync({type:"blob",compression:"DEFLATE",mimeType:"application/vnd.openxmlformats-officedocument.presentationml.presentation"})})})};
/* a single self-contained web page: slides one at a time, arrow keys, print to PDF. No data file needed. */
PR.buildHtml=function(opts){
  var slides=PR.buildSlides(opts),Ps=opts.projects.map(PR.findProject).filter(Boolean),title=Ps.length===1?Ps[0].name:"Project roadmap",els=slides.map(function(s){return PR.slideEl(s).outerHTML}).join("\n");
  var css='*{box-sizing:border-box}html,body{margin:0;height:100%;background:#1b1a19;font-family:Calibri,"Segoe UI",Arial,sans-serif}#bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;align-items:center;justify-content:center;padding:8px;background:rgba(30,30,30,.92);color:#fff;font-size:13px;z-index:5}#bar button{background:transparent;border:1px solid #888;color:#fff;padding:4px 12px;border-radius:3px;cursor:pointer}#view{position:fixed;inset:0 0 44px 0;display:flex;align-items:center;justify-content:center;overflow:hidden}.slide{position:relative;width:1280px;height:720px;background:#fff;overflow:hidden;color:#262626;transform-origin:0 0;flex:none}.slide .p{position:absolute;box-sizing:border-box}.slide .tx{display:flex;flex-direction:column;line-height:1.15;overflow:hidden;white-space:pre-wrap;word-break:break-word}#all{display:none}@page{size:13.333in 7.5in;margin:0}@media print{html,body{background:#fff;height:auto}#view,#bar{display:none!important}#all{display:block}#all .slide{page-break-after:always;break-after:page;transform:none!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';
  var js='(function(){var S=Array.prototype.slice.call(document.querySelectorAll("#all .slide")),i=0,v=document.getElementById("view"),n=document.getElementById("num"),box=document.createElement("div");box.style.position="relative";v.appendChild(box);function show(k){i=Math.max(0,Math.min(S.length-1,k));box.innerHTML="";var c=S[i].cloneNode(true);box.appendChild(c);fit();n.textContent=(i+1)+" / "+S.length}function fit(){var c=box.firstChild;if(!c)return;var s=Math.min(innerWidth/1280,(innerHeight-44)/720);c.style.transform="scale("+s+")";box.style.width=1280*s+"px";box.style.height=720*s+"px"}document.getElementById("prev").onclick=function(){show(i-1)};document.getElementById("next").onclick=function(){show(i+1)};document.getElementById("pdf").onclick=function(){window.print()};document.getElementById("fs").onclick=function(){var e=document.documentElement;if(e.requestFullscreen)e.requestFullscreen()};addEventListener("keydown",function(e){if(e.key==="ArrowRight"||e.key===" "||e.key==="PageDown"){e.preventDefault();show(i+1)}else if(e.key==="ArrowLeft"||e.key==="PageUp"){e.preventDefault();show(i-1)}else if(e.key==="Home")show(0);else if(e.key==="End")show(S.length-1)});addEventListener("resize",fit);box.addEventListener("click",function(){show(i+1)});show(0)})();';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+css+'</style></head><body><div id="view"></div><div id="bar"><button id="prev">&#8592; Back</button><span id="num"></span><button id="next">Next &#8594;</button><button id="fs">Full screen</button><button id="pdf">Print / Save as PDF</button></div><div id="all">'+els+'</div><script>'+js+'<\/script></body></html>'};

/* ---------- export dialog ---------- */
PR.defaultExport=function(){var P=PR.P(),ids=st.view==="portfolio"||!P?PR.db.projects.map(function(p){return p.id}):[P.id];
  return {projects:ids,parts:{cover:true,glance:true,matrix:true,stops:true,next:true,actions:true,itemPages:true},items:{},hide:Object.assign({},st.hide)}};
PR.exportDialog=function(){
  var db=PR.db,o=PR.defaultExport(),fmtSel="pdf",P0=PR.P();
  var viewPart={gantt:"glance",matrix:"matrix",stops:"stops",actions:"actions",table:"glance"}[st.view];
  var md=PR.modal({title:"Export",wide:true,noFocus:true,body:"",buttons:[{label:"Close"},{label:"Present",id:"exPresent",onClick:function(){sync();if(check()){PR.present(o);return true}return false}},{label:"Export",kind:"pri",id:"exGo",onClick:function(m){sync();return run(m)}}]});
  function stagesAll(){var s={};db.projects.forEach(function(P){if(o.projects.indexOf(P.id)>=0)P.phases.forEach(function(p){s[p.stage||"Other"]=1})});return Object.keys(s)}
  function draw(){var h='<div class="exg"><div><h3>Format</h3><div class="radios">'+[["pdf","PDF","Opens the print window. Choose Save as PDF."],["pptx","PowerPoint","An editable .pptx file."],["html","Web page","One .html file anyone can open, no data file needed."],["xlsx","Excel copy","A copy of the master Excel file."]].map(function(f){return '<label><input type="radio" name="fmt" value="'+f[0]+'"'+(fmtSel===f[0]?" checked":"")+'><span><b>'+f[1]+'</b><small>'+f[2]+'</small></span></label>'}).join("")+'</div>'+
      '<h3>Quick choice</h3><div class="presets"><button class="tb" data-pre="view">This screen only</button><button class="tb" data-pre="exec">Short summary</button><button class="tb" data-pre="full">Everything</button></div></div>';
    h+='<div><h3>Projects and '+esc(db.settings.itemLabel.toLowerCase())+'s</h3><div class="plist">'+db.projects.map(function(P){var on=o.projects.indexOf(P.id)>=0,ids=o.items[P.id];
      return '<div class="pj"><label class="chk"><input type="checkbox" data-pj="'+P.id+'"'+(on?" checked":"")+'> <b>'+esc(P.name)+'</b> <span class="sub">'+P.items.length+'</span></label>'+(on&&P.items.length?'<div class="its">'+P.items.map(function(m){return '<label class="chk"><input type="checkbox" data-it="'+P.id+':'+m.id+'"'+(!ids||ids.indexOf(m.id)>=0?" checked":"")+'> '+esc(m.name)+'</label>'}).join("")+'</div>':"")+'</div>'}).join("")+'</div></div>';
    h+='<div><h3>Pages to include</h3><div class="parts">'+[["cover","Cover"],["glance","Plan at a glance (Gantt)"],["matrix","Phase matrix"],["stops","Production stops"],["next","Next 4 weeks"],["actions","Open actions"],["itemPages","One page per "+db.settings.itemLabel.toLowerCase()]].map(function(x){return '<label class="chk"><input type="checkbox" data-part="'+x[0]+'"'+(o.parts[x[0]]?" checked":"")+'> '+esc(x[1])+'</label>'}).join("")+'</div>'+
      '<h3>Stages</h3><div class="parts">'+stagesAll().map(function(s){return '<label class="chk"><input type="checkbox" data-stage="'+esc(s.toLowerCase())+'"'+(!o.hide[s.toLowerCase()]?" checked":"")+'> '+esc(s)+'</label>'}).join("")+'</div><p class="sub" id="exCount"></p></div></div>';
    md.body.innerHTML=h;count()}
  function sync(){}
  function count(){var n=0;try{n=o.projects.length?PR.buildSlides(o).length:0}catch(e){}$("#exCount",md.body).textContent=n+" page"+(n===1?"":"s")+" will be created."+(fmtSel==="xlsx"?" (The Excel copy always contains all projects.)":"");
    var go=$("#exGo",md.el);if(go)go.disabled=fmtSel!=="xlsx"&&!n;var pr=$("#exPresent",md.el);if(pr)pr.disabled=!n}
  function check(){if(!o.projects.length){PR.toast("Pick at least one project.","err");return false}if(!PR.buildSlides(o).length){PR.toast("Nothing is selected to export.","err");return false}return true}
  function run(m){
    if(fmtSel==="xlsx"){return PR.xlsx.write(db).then(function(b){PR.download(b,"Project_Roadmap_Master_copy.xlsx");PR.toast("Excel copy downloaded.");return true})}
    if(!check())return false;
    var nm=base(o);
    if(fmtSel==="pdf"){var n=PR.exportPdf(o);PR.msg("In the print window choose Save as PDF, landscape, margins None. "+n+" pages, one slide per page.","ok");return true}
    if(fmtSel==="html"){PR.download(new Blob([PR.buildHtml(o)],{type:"text/html"}),nm+".html");PR.toast("Saved "+nm+".html. Anyone can open it in a browser.");return true}
    return PR.buildPptx(o).then(function(b){PR.download(b,nm+".pptx");PR.toast("Saved "+nm+".pptx. It opens and edits in PowerPoint.")}).catch(function(e){PR.toast("Could not create the PowerPoint file: "+(e&&e.message||e),"err");return false})}
  md.body.addEventListener("change",function(ev){var t=ev.target;
    if(t.name==="fmt"){fmtSel=t.value;count();return}
    if(t.dataset.pj!=null){var i=o.projects.indexOf(t.dataset.pj);if(t.checked&&i<0)o.projects.push(t.dataset.pj);else if(!t.checked&&i>=0)o.projects.splice(i,1);draw();return}
    if(t.dataset.it){var a=t.dataset.it.split(":"),P=PR.findProject(a[0]);var ids=o.items[a[0]]||P.items.map(function(m){return m.id}),k=ids.indexOf(a[1]);if(t.checked&&k<0)ids.push(a[1]);else if(!t.checked&&k>=0)ids.splice(k,1);o.items[a[0]]=ids.length===P.items.length?null:ids;if(!o.items[a[0]])delete o.items[a[0]];count();return}
    if(t.dataset.part){o.parts[t.dataset.part]=t.checked;count();return}
    if(t.dataset.stage){if(t.checked)delete o.hide[t.dataset.stage];else o.hide[t.dataset.stage]=true;count()}});
  md.body.addEventListener("click",function(ev){var p=ev.target.dataset.pre;if(!p)return;
    var set=function(a){Object.keys(o.parts).forEach(function(k){o.parts[k]=a.indexOf(k)>=0})};
    if(p==="full"){o.projects=db.projects.map(function(x){return x.id});set(["cover","glance","matrix","stops","next","actions","itemPages"]);o.items={}}
    else if(p==="exec")set(["cover","glance","stops","next"]);
    else if(p==="view"){set(viewPart?[viewPart]:["glance"]);if(P0&&st.view!=="portfolio")o.projects=[P0.id]}
    draw()});
  draw()};
})();
