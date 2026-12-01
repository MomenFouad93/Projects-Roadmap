/* Project Roadmap: site availability (the Production Availability Plan) and a timeline of several projects together.
   Site availability: every site machine and every project machine, grouped by building and line, week by week. Red X = stopped, orange = project work around it while it runs.
   Site machines can be stopped by hand (click a week) or by a project machine linked to them ("stops these site machines"). */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,st=PR.st,MON=PR.MON;
st.site=st.site||{from:null,months:12,flip:false,blds:[],lines:[],projs:[],newm:true,view:""};
st.tl=st.tl||{projs:[],ppd:2.2,phases:true,group:"project"};
var WORK=/^(site|qualification)$/i;
function S(){return PR.db.settings}
/* weeks the way the plan sheet counts them: 1-7, 8-14, 15-21, 22 to month end */
PR.siteWeeks=function(from,months){var out=[],d=PR.dt(from),y=d.getUTCFullYear(),mo=d.getUTCMonth();
  for(var i=0;i<months;i++){var a=PR.dayOf(y,mo,1),e=PR.dayOf(y,mo+1,1)-1;[[1,7],[8,14],[15,21],[22,99]].forEach(function(w,j){out.push({m:mo,y:y,w:j+1,a:a+w[0]-1,b:Math.min(e,a+w[1]-1),first:j===0})});mo++;if(mo>11){mo=0;y++}}
  return out};
function split(loc){var p=(loc||"").split("/").map(function(x){return x.trim()});return {b:p[0]||"Unassigned",l:p.slice(1).join(" / ")}}
/* every column that can be shown, before filters */
PR.siteColumns=function(o){o=o||{};var cols=[],db=PR.db;
  (db.assets||[]).forEach(function(a){cols.push({kind:"a",id:a.id,a:a,name:a.name,sub:a.code||"",b:a.bld||"Unassigned",l:a.line||""})});
  if(o.newm!==false)db.projects.forEach(function(P){if(o.projs&&o.projs.length&&o.projs.indexOf(P.id)<0)return;P.items.forEach(function(m){var x=split(m.loc);cols.push({kind:"i",id:m.id,P:P,m:m,name:m.name,sub:m.vendor||P.name,b:x.b,l:x.l})})});
  return cols};
PR.siteModel=function(o){o=o||{};var from=o.from!=null?o.from:PR.monthStart(TODAY),weeks=PR.siteWeeks(from,o.months||12),db=PR.db;
  var all=PR.siteColumns(o),cols=all.filter(function(c){if(o.blds&&o.blds.length&&o.blds.indexOf(c.b)<0)return false;if(o.lines&&o.lines.length&&o.lines.indexOf(c.b+"|"+c.l)<0&&o.lines.some(function(x){return x.split("|")[0]===c.b}))return false;return true});
  var bld={},order=[];cols.forEach(function(c){if(!bld[c.b]){bld[c.b]={name:c.b,lines:{},lorder:[]};order.push(c.b)}var B=bld[c.b];if(!B.lines[c.l]){B.lines[c.l]=[];B.lorder.push(c.l)}B.lines[c.l].push(c)});
  var sorted=[];order.forEach(function(b){bld[b].lorder.forEach(function(l){bld[b].lines[l].forEach(function(c){sorted.push(c)})})});cols=sorted;
  var links={};db.projects.forEach(function(P){P.items.forEach(function(m){(m.stops||[]).forEach(function(aid){(links[aid]=links[aid]||[]).push({P:P,m:m})})})});
  function work(P,m,w){var hit=null;m.ph.forEach(function(p,k){var ph=P.phases[k];if(!hit&&ph&&num(p.s)&&p.s<=w.b&&p.e>=w.a&&WORK.test(ph.stage||"")&&!/^n\/a$/i.test(p.status||""))hit=ph.name});return hit}
  function retireOf(c){if(num(c.a.retire))return {d:c.a.retire,t:"Out of service from "+PR.fmt(c.a.retire)};var nm=c.a.name.toLowerCase(),r=null;(links[c.id]||[]).forEach(function(L){if(L.m.out&&L.m.out.toLowerCase().indexOf(nm)>=0&&L.m.ready!=null&&(r==null||L.m.ready<r.d))r={d:L.m.ready+1,t:"Replaced by "+L.m.name+" ("+L.P.name+"), ready "+PR.fmt(L.m.ready)}});return r}
  function state(c,w){var why=[];
    if(c.kind==="a"){var ret=retireOf(c);if(ret&&w.a>=ret.d)return {s:"o",why:[{t:ret.t}]};(db.astops||[]).forEach(function(x){if(x.a===c.id&&x.s<=w.b&&x.e>=w.a)why.push({t:"Site stop"+(x.why?": "+x.why:"")+" ("+PR.fmt(x.s)+" to "+PR.fmt(x.e)+")",man:x.id})});
      (links[c.id]||[]).forEach(function(L){if(L.m.stop&&L.m.stop.s<=w.b&&L.m.stop.e>=w.a)why.push({t:L.P.name+" · "+L.m.name+" production stop ("+PR.fmt(L.m.stop.s)+" to "+PR.fmt(L.m.stop.e)+")",P:L.P,m:L.m})});
      if(why.length)return {s:"x",why:why};var wk=[];(links[c.id]||[]).forEach(function(L){var h=work(L.P,L.m,w);if(h)wk.push({t:L.P.name+" · "+L.m.name+" · "+h,P:L.P,m:L.m})});return wk.length?{s:"w",why:wk}:{s:"",why:[]}}
    /* a new machine is not in service until it is ready (released) */
    var m=c.m,h=work(c.P,m,w);if(m.ready!=null&&m.ready>=w.a&&m.ready<=w.b)return {s:"r",why:[{t:"Ready for production "+PR.fmt(m.ready),P:c.P,m:m}]};
    if(m.ready==null||w.b<m.ready)return {s:h?"nw":"n",why:[{t:"Not in service yet"+(h?": "+h:"")+(m.ready!=null?" (ready "+PR.fmt(m.ready)+")":" (no dates)"),P:c.P,m:m}]};
    return {s:"",why:[]}}
  var cells=weeks.map(function(w){return cols.map(function(c){return state(c,w)})}),grid=cells.map(function(r){return r.map(function(x){return x.s})});
  var lim=(S().siteWarn||0)/100,run=weeks.map(function(w,i){var o2={};order.forEach(function(b){var n=0,t=0;cols.forEach(function(c,j){if(c.b!==b)return;var g=grid[i][j];if(g==="n"||g==="nw"||g==="o")return;t++;if(g!=="x")n++});o2[b]={n:n,t:t,low:lim>0&&t>1&&n/t<lim}});return o2});
  return {weeks:weeks,cols:cols,order:order,bld:bld,grid:grid,cells:cells,run:run,all:all}};

/* ---------- screen ---------- */
function chip(attr,val,on,label,title){return '<button class="chip" '+attr+'="'+esc(val)+'" aria-pressed="'+on+'"'+(title?' title="'+esc(title)+'"':"")+'>'+label+'</button>'}
PR.renderSite=function(){var s=st.site,from=s.from!=null?s.from:PR.monthStart(TODAY),M=PR.siteModel({from:from,months:s.months,blds:s.blds,lines:s.lines,projs:s.projs,newm:s.newm}),h="",L=S().itemLabel.toLowerCase();
  var opts="",d0=PR.monthStart(TODAY)-370;for(var i=0;i<36;i++){var ds=PR.monthStart(d0+i*30.5+15),x=PR.dt(ds);opts+='<option value="'+ds+'"'+(ds===from?" selected":"")+'>'+MON[x.getUTCMonth()]+" "+x.getUTCFullYear()+'</option>'}
  var views=S().siteViews||[];
  h+='<div class="sitebar"><label>View <select id="siteView"><option value="">Whole site</option>'+views.map(function(v){return '<option value="'+esc(v.id)+'"'+(v.id===s.view?" selected":"")+'>'+esc(v.name)+'</option>'}).join("")+'</select></label><button class="tb" id="siteSave">Save this view</button>'+(s.view?'<button class="lnk del" id="siteDel">Delete view</button>':"")+
    '<label>From <select id="siteFrom">'+opts+'</select></label><label>Show <select id="siteMonths">'+[3,6,12,18,24].map(function(n){return '<option'+(n===s.months?" selected":"")+'>'+n+'</option>'}).join("")+'</select> months</label>'+
    '<div class="row1"><button class="tb" data-sflip="0" aria-pressed="'+!s.flip+'">Weeks down</button><button class="tb" data-sflip="1" aria-pressed="'+s.flip+'">Weeks across</button></div><button class="tb" id="siteEq">'+PR.icon("factory",16)+' Site equipment ('+(PR.db.assets||[]).length+')</button></div>';
  var blds={},lines={};M.all.forEach(function(c){blds[c.b]=1;lines[c.b+"|"+c.l]=1});var bk=Object.keys(blds);
  h+='<div class="scope"><span class="sl">Buildings</span>'+chip("data-sb","",!s.blds.length,"All")+bk.map(function(b){return chip("data-sb",b,s.blds.indexOf(b)>=0,esc(b))}).join("");
  if(s.blds.length){var lk=Object.keys(lines).filter(function(k){return s.blds.indexOf(k.split("|")[0])>=0&&k.split("|")[1]});if(lk.length)h+='<span class="sl">Lines</span>'+lk.map(function(k){return chip("data-sline",k,s.lines.indexOf(k)>=0,esc((s.blds.length>1?k.split("|")[0]+" · ":"")+k.split("|")[1]))}).join("")}
  h+='<span class="sl">Project machines</span>'+chip("data-snew","1",s.newm,s.newm?"Shown":"Hidden","New machines from the projects, as their own columns");
  if(s.newm&&PR.db.projects.length>1)h+=PR.db.projects.map(function(P){return chip("data-sproj",P.id,!s.projs.length||s.projs.indexOf(P.id)>=0,esc(P.name))}).join("");
  h+='</div><div class="sitebar lgrow"><span class="lg"><i class="sx">X</i> Stopped <i class="sw"></i> Project work around it <i class="sr">✓</i> New machine ready <i class="sn">–</i> Not in service yet <i class="so">Out</i> Out of service <i class="sc2"></i> <label>Flag weeks with fewer than <input type="number" id="siteWarn" min="0" max="100" value="'+(S().siteWarn||0)+'">% of a building running</label></span></div>';
  if(!M.cols.length){$("#main").innerHTML=h+'<div class="empty box">Nothing to show yet. Press <b>Site equipment</b> to list the machines of the site (paste them from Excel as Building / Line / Machine), or add '+esc(L)+'s to a project with Area / line written as Building / Line.</div>';return}
  var low=[];M.weeks.forEach(function(w,i){M.order.forEach(function(b){var r=M.run[i][b];if(r.low)low.push(b+" "+MON[w.m]+" W"+w.w)})});
  if(low.length)h+='<div class="capw"><b>'+low.length+' week'+(low.length>1?"s":"")+' with less than '+S().siteWarn+'% of a building running:</b> '+esc(low.slice(0,8).join(", "))+(low.length>8?" and "+(low.length-8)+" more":"")+'</div>';
  var isNow=function(w){return TODAY>=w.a&&TODAY<=w.b};
  function cell(c,i,w,extra){var x=M.cells[i][M.cols.indexOf(c)],t=x.why.map(function(y){return y.t}).join("\n"),man=c.kind==="a",attr=man?' data-acell="'+c.id+'|'+w.a+'|'+w.b+'"':(x.s?' data-proj="'+c.P.id+'" data-sm="'+c.m.id+'"':"");
    var lnk=!man||!x.why.length?"":x.why.filter(function(y){return y.m})[0];if(man&&lnk&&!x.why.some(function(y){return y.man}))attr=' data-proj="'+lnk.P.id+'" data-sm="'+lnk.m.id+'"';
    return '<td class="cl '+x.s+(extra||"")+(man?" am":"")+'"'+attr+' title="'+esc((t?t+"\n":"")+PR.fmt(w.a)+" to "+PR.fmt(w.b)+(man&&!lnk?"\nClick to "+(x.s==="x"?"remove the stop for":"stop it")+" this week":""))+'">'+(x.s==="x"?"X":x.s==="r"?"✓":x.s==="n"||x.s==="nw"?"–":x.s==="o"?"Out":"")+'</td>'}
  function head(c){return '<th class="smh'+(c.kind==="a"?" ah":"")+'" '+(c.kind==="a"?'data-ahead="'+c.id+'"':'data-proj="'+c.P.id+'" data-sm="'+c.m.id+'"')+' title="'+esc(c.kind==="a"?"Site machine. Click to edit it, its stops and when it goes out of service.":c.P.name+(c.m.out?" · replaces "+c.m.out:""))+'"><b>'+esc(c.name)+'</b><small>'+esc(c.kind==="a"?c.sub:"New · "+c.sub)+'</small></th>'}
  if(!s.flip){
    h+='<div class="site"><table><thead><tr><th rowspan="3" class="sh">Month</th><th rowspan="3" class="sh">Week</th><th rowspan="3" class="sh">From</th><th rowspan="3" class="sh">To</th>'+M.order.map(function(b){var n=0;M.cols.forEach(function(c){if(c.b===b)n++});return '<th colspan="'+n+'" class="bh">'+esc(b)+'</th>'}).join("")+M.order.map(function(b){return '<th rowspan="3" class="rh">'+esc(b)+' running</th>'}).join("")+'</tr><tr>';
    M.order.forEach(function(b){M.bld[b].lorder.forEach(function(l){h+='<th colspan="'+M.bld[b].lines[l].length+'" class="lh">'+esc(l||"-")+'</th>'})});
    h+='</tr><tr>'+M.cols.map(head).join("")+'</tr></thead><tbody>';
    M.weeks.forEach(function(w,i){var lowRow=M.order.some(function(b){return M.run[i][b].low});h+='<tr class="'+(w.first?"smf":"")+(isNow(w)?" snow":"")+(lowRow?" cap":"")+'">'+(w.first?'<th rowspan="4" class="mo">'+MON[w.m]+" "+w.y+'</th>':"")+'<td class="wk">W'+w.w+'</td><td class="dd">'+PR.fmt(w.a)+'</td><td class="dd">'+PR.fmt(w.b)+'</td>'+
      M.cols.map(function(c){return cell(c,i,w)}).join("")+M.order.map(function(b){var r=M.run[i][b];return '<td class="run'+(r.n<r.t?" lo":"")+(r.low?" cap":"")+'">'+r.n+' / '+r.t+'</td>'}).join("")+'</tr>'});
    h+='</tbody></table></div>'}
  else{
    h+='<div class="site flip"><table><thead><tr><th class="sh" rowspan="2">Line</th><th class="sh" rowspan="2">Machine</th>';var mm={},mk=[];M.weeks.forEach(function(w){var k=w.y+"-"+w.m;if(!mm[k]){mm[k]=0;mk.push(k)}mm[k]++});
    mk.forEach(function(k){var p=k.split("-");h+='<th colspan="'+mm[k]+'" class="bh">'+MON[+p[1]]+" "+p[0]+'</th>'});h+='</tr><tr>'+M.weeks.map(function(w){return '<th class="wkh'+(isNow(w)?" now":"")+'">W'+w.w+'</th>'}).join("")+'</tr></thead><tbody>';
    var lastB=null;M.cols.forEach(function(c){if(c.b!==lastB){lastB=c.b;h+='<tr class="brow"><th colspan="2">'+esc(c.b)+' running</th>'+M.weeks.map(function(w,i){var r=M.run[i][c.b];return '<td class="run'+(r.n<r.t?" lo":"")+(r.low?" cap":"")+'">'+r.n+'/'+r.t+'</td>'}).join("")+'</tr>'}
      h+='<tr><td class="ln">'+esc(c.l||"-")+'</td>'+head(c)+M.weeks.map(function(w,i){return cell(c,i,w,isNow(w)?" now":"")}).join("")+'</tr>'});
    h+='</tbody></table></div>'}
  h+='<p class="sub">Site machines come from <b>Site equipment</b>; click a week to stop or restart one by hand. A project '+esc(L)+' stops a site machine when you link it in the '+esc(L)+' details (<i>Stops these site machines</i>); its production stop then shows here with the reason. Columns for project '+esc(L)+'s use Area / line written as Building / Line.</p>';
  $("#main").innerHTML=h;var nw=$(".site tr.snow");if(nw&&!s.flip){var sc=$(".site"),th=$(".site thead");sc.scrollTop=Math.max(0,nw.offsetTop-(th?th.offsetHeight:120)-6)}};

/* stop or restart a site machine for one week */
PR.siteToggle=function(aid,a,b){var db=PR.db,list=db.astops,hit=list.filter(function(x){return x.a===aid&&x.s<=b&&x.e>=a});
  if(hit.length){hit.forEach(function(x){var parts=[];if(x.s<a)parts.push({s:x.s,e:a-1});if(x.e>b)parts.push({s:b+1,e:x.e});db.astops=db.astops.filter(function(y){return y!==x});parts.forEach(function(p,i){db.astops.push({id:i?PR.uid():x.id,a:aid,s:p.s,e:p.e,why:x.why})})});PR.changed("Restart "+(PR.findAsset(aid)||{}).name);return}
  var adj=list.filter(function(x){return x.a===aid&&(x.e===a-1||x.s===b+1)}),why=adj.length?adj[0].why:"";
  if(adj.length){var s0=Math.min.apply(null,adj.map(function(x){return x.s}).concat([a])),e0=Math.max.apply(null,adj.map(function(x){return x.e}).concat([b]));db.astops=db.astops.filter(function(x){return adj.indexOf(x)<0});db.astops.push({id:adj[0].id,a:aid,s:s0,e:e0,why:why})}
  else db.astops.push({id:PR.uid(),a:aid,s:a,e:b,why:""});PR.changed("Stop "+(PR.findAsset(aid)||{}).name)};

/* ---------- site equipment list ---------- */
PR.equipDialog=function(){var db=PR.db,rows=db.assets.map(function(a){return {id:a.id,bld:a.bld,line:a.line,name:a.name,code:a.code}});
  function draw(m){m.body.innerHTML='<p class="sub">The machines of the site, also the ones no project touches. Paste a list from Excel below (one machine per line, as <b>Building / Line / Machine</b>, or three columns copied from Excel), or edit the table.</p>'+
    '<textarea id="eqPaste" rows="4" placeholder="Acacia / Compression / Fette 1&#10;Acacia / Compression / Fette 2&#10;Palmier / Line 1 / L1 Blister"></textarea><button class="tb" id="eqAdd">Add these lines</button>'+
    '<table class="grid eqt"><thead><tr><th>Building</th><th>Line / area</th><th>Machine</th><th>Code / room</th><th></th></tr></thead><tbody>'+rows.map(function(r,i){return '<tr data-i="'+i+'"><td><input type="text" data-k="bld" value="'+esc(r.bld)+'"></td><td><input type="text" data-k="line" value="'+esc(r.line)+'"></td><td><input type="text" data-k="name" value="'+esc(r.name)+'"></td><td><input type="text" data-k="code" value="'+esc(r.code)+'"></td><td><button class="lnk" data-up="'+i+'" aria-label="Move up">&#9650;</button><button class="lnk del" data-rm="'+i+'">Delete</button></td></tr>'}).join("")+'</tbody></table><button class="tb" id="eqNew">+ Add a machine</button>'}
  function read(m){$$("tr[data-i]",m.body).forEach(function(tr){var r=rows[+tr.dataset.i];["bld","line","name","code"].forEach(function(k){r[k]=$('[data-k="'+k+'"]',tr).value.trim()})})}
  var md=PR.modal({title:"Site equipment",wide:true,noFocus:true,body:"",buttons:[{label:"Cancel"},{label:"Apply",kind:"pri",onClick:function(m){read(m);var keep={},old={};db.assets.forEach(function(a){old[a.id]=a});
    db.assets=rows.filter(function(r){return r.name}).map(function(r){keep[r.id]=1;var a=old[r.id]||{id:r.id,notes:""};a.bld=r.bld;a.line=r.line;a.name=r.name;a.code=r.code;return a});
    db.astops=db.astops.filter(function(x){return keep[x.a]});db.projects.forEach(function(P){P.items.forEach(function(it){it.stops=(it.stops||[]).filter(function(x){return keep[x]})})});PR.changed("Edit site equipment")}}]});
  draw(md);
  md.body.addEventListener("click",function(e){var t=e.target;
    if(t.id==="eqAdd"){read(md);var n=0;$("#eqPaste",md.body).value.split("\n").forEach(function(l){l=l.trim();if(!l)return;var p=l.indexOf("\t")>=0?l.split("\t"):l.split("/");p=p.map(function(x){return x.trim()});if(p.length===1)p=["","",p[0]];else if(p.length===2)p=[p[0],"",p[1]];var nm=p.slice(2).join(" / ");
      if(rows.some(function(r){return r.name.toLowerCase()===nm.toLowerCase()&&r.bld.toLowerCase()===p[0].toLowerCase()}))return;rows.push({id:PR.uid(),bld:p[0],line:p[1],name:nm,code:""});n++});draw(md);PR.toast("Added "+n+" machine"+(n===1?"":"s")+". Press Apply to keep them.")}
    else if(t.id==="eqNew"){read(md);rows.push({id:PR.uid(),bld:rows.length?rows[rows.length-1].bld:"",line:rows.length?rows[rows.length-1].line:"",name:"",code:""});draw(md);var ins=$$('[data-k="name"]',md.body);if(ins.length)ins[ins.length-1].focus()}
    else if(t.dataset.rm!=null){read(md);rows.splice(+t.dataset.rm,1);draw(md)}
    else if(t.dataset.up!=null){read(md);var i=+t.dataset.up;if(i>0){var x=rows[i];rows[i]=rows[i-1];rows[i-1]=x;draw(md)}}})};
/* one site machine and its stops */
PR.assetDialog=function(id){var a=PR.findAsset(id);if(!a)return;var stops=PR.db.astops.filter(function(x){return x.a===id}).map(function(x){return {id:x.id,s:x.s,e:x.e,why:x.why}});
  var by=[];PR.db.projects.forEach(function(P){P.items.forEach(function(m){if((m.stops||[]).indexOf(id)>=0)by.push(P.name+" · "+m.name+(m.stop?" (stop "+PR.fmt(m.stop.s)+" to "+PR.fmtY(m.stop.e)+")":" (no stop dates yet)"))})});
  function draw(m){m.body.innerHTML='<div class="fgrid"><label class="fl"><span>Machine</span><input type="text" data-k="name" value="'+esc(a.name)+'"></label><label class="fl"><span>Code / room</span><input type="text" data-k="code" value="'+esc(a.code)+'"></label><label class="fl"><span>Building</span><input type="text" data-k="bld" value="'+esc(a.bld)+'"></label><label class="fl"><span>Line / area</span><input type="text" data-k="line" value="'+esc(a.line)+'"></label><label class="fl"><span>Notes</span><input type="text" data-k="notes" value="'+esc(a.notes)+'"></label><label class="fl"><span>Out of service from (empty = in use)</span><input type="date" data-k="retire" value="'+PR.iso(a.retire)+'"></label></div>'+
    '<h3>Stops entered here</h3><table class="grid"><thead><tr><th>From</th><th>To</th><th>Reason</th><th></th></tr></thead><tbody>'+stops.map(function(x,i){return '<tr data-i="'+i+'"><td><input type="date" data-k="s" value="'+PR.iso(x.s)+'"></td><td><input type="date" data-k="e" value="'+PR.iso(x.e)+'"></td><td><input type="text" data-k="why" value="'+esc(x.why)+'" placeholder="PM, shutdown, project..."></td><td><button class="lnk del" data-rm="'+i+'">Delete</button></td></tr>'}).join("")+'</tbody></table><button class="tb" id="asNew">+ Add a stop</button>'+
    '<h3>Stopped by projects</h3>'+(by.length?'<ul>'+by.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul>':'<p class="sub">No project machine is linked to it. Link one in its details panel under <i>Stops these site machines</i>.</p>')}
  function read(m){$$("tr[data-i]",m.body).forEach(function(tr){var x=stops[+tr.dataset.i];x.s=PR.fromIso($('[data-k="s"]',tr).value);x.e=PR.fromIso($('[data-k="e"]',tr).value);x.why=$('[data-k="why"]',tr).value.trim()})}
  var md=PR.modal({title:a.name,wide:true,noFocus:true,body:"",buttons:[{label:"Delete machine",kind:"danger",onClick:function(m){return PR.confirm('Delete "'+a.name+'" from the site equipment, with its stops?',"Delete",true).then(function(ok){if(!ok)return false;m.close();PR.db.assets=PR.db.assets.filter(function(x){return x!==a});PR.db.astops=PR.db.astops.filter(function(x){return x.a!==id});PR.db.projects.forEach(function(P){P.items.forEach(function(it){it.stops=(it.stops||[]).filter(function(x){return x!==id})})});PR.changed("Delete site machine");return false})}},{label:"Cancel"},{label:"Save",kind:"pri",onClick:function(m){read(m);
    ["name","code","bld","line","notes"].forEach(function(k){a[k]=$('[data-k="'+k+'"]',m.body).value.trim()});if(!a.name)a.name="Machine";a.retire=PR.fromIso($('[data-k="retire"]',m.body).value);
    var ok=stops.filter(function(x){if(x.s==null&&x.e==null)return false;if(x.s==null)x.s=x.e;if(x.e==null)x.e=x.s;if(x.e<x.s){var t=x.s;x.s=x.e;x.e=t}return true});PR.db.astops=PR.db.astops.filter(function(x){return x.a!==id}).concat(ok.map(function(x){return {id:x.id,a:id,s:x.s,e:x.e,why:x.why}}));PR.changed("Edit "+a.name)}}]});
  draw(md);md.body.addEventListener("click",function(e){if(e.target.id==="asNew"){read(md);stops.push({id:PR.uid(),s:TODAY,e:TODAY+6,why:""});draw(md)}else if(e.target.dataset.rm!=null){read(md);stops.splice(+e.target.dataset.rm,1);draw(md)}})};
/* saved views (stored in the master file, so a colleague sees them too) */
PR.siteSaveView=function(){var s=st.site;PR.modal({title:"Save this view",body:'<div class="fgrid"><label class="fl wide"><span>Name</span><input type="text" data-k="nm" placeholder="For example: Palmier lines 1 to 3" value="'+esc(s.view?((S().siteViews.filter(function(v){return v.id===s.view})[0]||{}).name||""):"")+'"></label></div>',
  buttons:[{label:"Cancel"},{label:"Save",kind:"pri",onClick:function(m){var nm=$('[data-k="nm"]',m.body).value.trim();if(!nm){PR.toast("Give the view a name.","err");return false}var V=S().siteViews,v=V.filter(function(x){return x.name.toLowerCase()===nm.toLowerCase()})[0];
    if(!v){v={id:PR.uid(),name:nm};V.push(v)}v.blds=s.blds.slice();v.lines=s.lines.slice();v.projs=s.projs.slice();v.months=s.months;v.flip=s.flip;v.newm=s.newm;s.view=v.id;PR.changed("Save site view "+nm)}}]})};
PR.siteApplyView=function(id){var s=st.site,v=(S().siteViews||[]).filter(function(x){return x.id===id})[0];s.view=v?v.id:"";if(!v){s.blds=[];s.lines=[];s.projs=[];s.newm=true;return}s.blds=(v.blds||[]).slice();s.lines=(v.lines||[]).slice();s.projs=(v.projs||[]).slice();s.months=v.months||12;s.flip=!!v.flip;s.newm=v.newm!==false};
PR.siteChip=function(t){var s=st.site;s.view="";
  if(t.dataset.sb!=null){var b=t.dataset.sb;if(!b){s.blds=[];s.lines=[]}else{var i=s.blds.indexOf(b);if(i<0)s.blds.push(b);else{s.blds.splice(i,1);s.lines=s.lines.filter(function(x){return x.split("|")[0]!==b})}}}
  else if(t.dataset.sline!=null){var k=t.dataset.sline,j=s.lines.indexOf(k);if(j<0)s.lines.push(k);else s.lines.splice(j,1)}
  else if(t.dataset.snew!=null)s.newm=!s.newm;
  else if(t.dataset.sproj!=null){var all=PR.db.projects.map(function(P){return P.id}),cur=s.projs.length?s.projs.slice():all.slice(),p=t.dataset.sproj,q=cur.indexOf(p);if(q<0)cur.push(p);else cur.splice(q,1);s.projs=cur.length===all.length?[]:cur;if(!cur.length)s.projs=[p]}};

/* ---------- several projects on one timeline ---------- */
PR.renderMulti=function(){var T=st.tl,db=PR.db,ps=db.projects.filter(function(P){return !T.projs.length||T.projs.indexOf(P.id)>=0}),lo=[TODAY-30],hi=[TODAY+60];
  ps.forEach(function(P){P.items.forEach(function(m){if(m.first!=null){lo.push(m.first);hi.push(m.last)}if(m.stop){lo.push(m.stop.s);hi.push(m.stop.e)}})});
  var a=PR.monthStart(Math.min.apply(null,lo)),b=PR.monthEnd(Math.max.apply(null,hi)),ppd=T.ppd,W=(b-a)*ppd,X=function(d){return (d-a)*ppd};
  var h='<div class="sitebar"><span class="sl">Projects</span>'+chip("data-tlp","",!T.projs.length,"All")+db.projects.map(function(P){var hl=PR.health(P);return chip("data-tlp",P.id,T.projs.indexOf(P.id)>=0,'<i class="hd '+hl.k+'"></i>'+esc(P.name))}).join("")+
    '<div class="row1"><button class="tb" data-tlz="1" aria-pressed="'+(ppd<1.5)+'">Years</button><button class="tb" data-tlz="2.2" aria-pressed="'+(ppd>=1.5&&ppd<3)+'">Quarters</button><button class="tb" data-tlz="4" aria-pressed="'+(ppd>=3)+'">Months</button></div>'+
    '<div class="row1"><button class="tb" data-tlg="project" aria-pressed="'+(T.group!=="bld")+'">By project</button><button class="tb" data-tlg="bld" aria-pressed="'+(T.group==="bld")+'">By building</button></div>'+
    '<label class="chk"><input type="checkbox" id="tlPh"'+(T.phases?" checked":"")+'> Phase colours</label></div>';
  var ax="",gr="",d=PR.dt(a),y=d.getUTCFullYear(),mo=d.getUTCMonth();for(var g=0;g<240;g++){var ms=PR.dayOf(y,mo,1);if(ms>=b)break;var me=PR.dayOf(y,mo+1,1);var show=ppd>=1.5||mo%3===0;
    if(show)ax+='<span style="left:'+X(ms)+'px;width:'+((ppd>=1.5?me:PR.dayOf(y,mo+3,1))-ms)*ppd+'px">'+(ppd>=1.5?MON[mo]+(mo===0||g===0?" "+y:""):"Q"+(Math.floor(mo/3)+1)+" "+y)+'</span>';gr+='<i style="left:'+X(ms)+'px"'+(mo===0?' class="yr"':"")+'></i>';mo++;if(mo>11){mo=0;y++}}
  var rows=[],stages={};
  function itemRow(P,m){var bars="";m.ph.forEach(function(p,k){if(!num(p.s))return;var ph=P.phases[k];stages[(ph.stage||"Other")]=PR.pc(P,k);
      bars+='<i class="seg'+(PR.isLate(p)?" late":"")+'" style="left:'+X(p.s)+'px;width:'+Math.max(2,(p.e-p.s+1)*ppd)+'px;background:'+(T.phases?"#"+PR.pc(P,k):"var(--accent)")+'" title="'+esc(m.name+" · "+ph.name+": "+PR.fmt(p.s)+" to "+PR.fmtY(p.e)+(p.status?" · "+p.status:""))+'"></i>'});
    if(m.stop)bars+='<i class="stp" style="left:'+X(m.stop.s)+'px;width:'+Math.max(3,(m.stop.e-m.stop.s+1)*ppd)+'px" title="Production stop '+PR.fmt(m.stop.s)+" to "+PR.fmtY(m.stop.e)+'"></i>';
    if(m.ready!=null)bars+='<i class="rdy" style="left:'+X(m.ready)+'px" title="Ready for production '+PR.fmtY(m.ready)+'"></i>';
    return '<div class="tlr" data-proj="'+P.id+'" data-sm="'+m.id+'"><div class="tln"><b>'+esc(m.name)+'</b><small>'+esc((T.group==="bld"?P.name:m.loc)||"")+'</small></div><div class="tlt" style="width:'+W+'px">'+bars+'</div></div>'}
  if(T.group==="bld"){var by={},bo=[];ps.forEach(function(P){P.items.forEach(function(m){var k=split(m.loc).b;if(!by[k]){by[k]=[];bo.push(k)}by[k].push({P:P,m:m})})});
    bo.forEach(function(k){rows.push('<div class="tlh"><div class="tln"><b>'+esc(k)+'</b><small>'+by[k].length+' '+esc(S().itemLabel.toLowerCase())+(by[k].length>1?"s":"")+'</small></div><div class="tlt" style="width:'+W+'px"></div></div>');by[k].sort(function(x,y2){return (x.m.first||9e9)-(y2.m.first||9e9)}).forEach(function(x){rows.push(itemRow(x.P,x.m))})})}
  else ps.forEach(function(P){var ss=[],ee=[];P.items.forEach(function(m){if(m.first!=null){ss.push(m.first);ee.push(m.last)}});var pa=ss.length?Math.min.apply(null,ss):null,pb=ee.length?Math.max.apply(null,ee):null,hl=PR.health(P),pp=PR.pctProject(P);
    rows.push('<div class="tlh" data-tlproj="'+P.id+'"><div class="tln"><b><i class="hd '+hl.k+'"></i>'+esc(P.name)+'</b><small>'+esc(hl.t+(pp!=null?" · "+pp+"% of time":""))+'</small></div><div class="tlt" style="width:'+W+'px">'+(pa!=null?'<i class="pbar" style="left:'+X(pa)+'px;width:'+(pb-pa+1)*ppd+'px"><u style="width:'+(pp||0)+'%"></u></i>':"")+'</div></div>');
    P.items.forEach(function(m){rows.push(itemRow(P,m))})});
  h+='<div class="tl" id="tlBox"><div class="tlax"><div class="tln"></div><div class="tlt" style="width:'+W+'px">'+ax+'</div></div><div class="tlb"><div class="tlg" style="width:'+W+'px">'+gr+'<i class="now" style="left:'+X(TODAY)+'px"></i></div>'+rows.join("")+'</div></div>';
  h+='<div class="legend">'+(T.phases?Object.keys(stages).map(function(k){return '<span><i class="dot" style="background:#'+stages[k]+'"></i>'+esc(k)+'</span>'}).join(""):"")+'<span><i class="dot" style="background:var(--red)"></i>Production stop</span><span><i class="dot" style="background:var(--ms);transform:rotate(45deg)"></i>Ready for production</span><span><i class="dot" style="background:var(--today);width:3px"></i>Today</span><span>Click a row to open it.</span></div>';
  $("#main").innerHTML=h;var bx=$("#tlBox");if(bx)bx.scrollLeft=Math.max(0,X(TODAY)-bx.clientWidth*.35)};
PR.tlChip=function(t){var T=st.tl;if(t.dataset.tlp!=null){var p=t.dataset.tlp;if(!p)T.projs=[];else{var i=T.projs.indexOf(p);if(i<0)T.projs.push(p);else T.projs.splice(i,1)}}else if(t.dataset.tlz!=null)T.ppd=+t.dataset.tlz;else if(t.dataset.tlg!=null)T.group=t.dataset.tlg};
})();
