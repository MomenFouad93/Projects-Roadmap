/* Project Roadmap: core model, dates, themes, sample data. No dependencies. */
(function(){
"use strict";
var PR=window.PR={version:"3.0.0",FORMAT:3};
var $=PR.$=function(s,r){return (r||document).querySelector(s)};
PR.$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var esc=PR.esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
PR.uid=function(){return "x"+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4)};
/* deterministic id from names, so two reads of an old file (no ID column) give the same ids */
PR.hid=function(s){var h=2166136261;s=String(s).toLowerCase();for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return "h"+h.toString(36)};
PR.num=function(v){return typeof v==="number"&&!isNaN(v)};
var num=PR.num;

/* ---------- dates: every date in the model is a whole day number (days since 1970-01-01, UTC) ---------- */
PR.fmtEn=function(n){if(!num(n))return "";var x=dt(n);return x.getUTCDate()+" "+PR.MON_EN[x.getUTCMonth()]+" "+x.getUTCFullYear()};
PR.my=function(mo,y){return PR.lang==="zh"?y+"年"+MON[mo]:MON[mo]+" "+y};
var MON=PR.MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],DOW=PR.DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];PR.MON_EN=MON.slice();PR.DOW_EN=DOW.slice();
var dt=PR.dt=function(n){return new Date(n*864e5)};
PR.fmt=function(n){if(!num(n))return "";var x=dt(n);return x.getUTCDate()+" "+MON[x.getUTCMonth()]};
PR.fmtY=function(n){if(!num(n))return "";return PR.fmt(n)+" "+dt(n).getUTCFullYear()};
PR.fmtP=function(n){if(!num(n))return "";var x=dt(n);return DOW[x.getUTCDay()]+" "+("0"+x.getUTCDate()).slice(-2)+"/"+("0"+(x.getUTCMonth()+1)).slice(-2)+"/"+String(x.getUTCFullYear()).slice(2)};
PR.iso=function(n){return num(n)?dt(n).toISOString().slice(0,10):""};
PR.fromIso=function(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||"");if(!m)return null;if(+m[1]<1990||+m[1]>2100)return null;var t=Date.UTC(+m[1],+m[2]-1,+m[3]),d=new Date(t);if(d.getUTCMonth()!==+m[2]-1)return null;return Math.round(t/864e5)};
PR.dayOf=function(y,mo,d){return Math.round(Date.UTC(y,mo,d)/864e5)};
PR.refreshToday=function(){var N=new Date();PR._today=Math.round(Date.UTC(N.getFullYear(),N.getMonth(),N.getDate())/864e5)};
PR.refreshToday();
Object.defineProperty(window,"TODAY",{get:function(){return PR._today},configurable:true});
PR.monthStart=function(n){var d=dt(n);return Math.round(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/864e5)};
PR.monthEnd=function(n){var d=dt(n);return Math.round(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)/864e5)+1};
PR.mondayOf=function(n){return n-((dt(n).getUTCDay()+6)%7)};
/* the days the Excel file can hold and the app reads back (1954 to 2119) */
PR.dayOk=function(n){return num(n)&&n>-5569&&n<54431};
/* a number typed or read as text: 1,250,000 and Arabic digits count too. Anything else stays the text it was */
PR.toNum=function(v){if(num(v))return isFinite(v)?v:"";var s=String(v==null?"":v).trim(),t=s.replace(/[\u0660-\u0669]/g,function(d){return d.charCodeAt(0)-1632}).replace(/[\u06f0-\u06f9]/g,function(d){return d.charCodeAt(0)-1776}).replace(/\u066b/g,".").replace(/[,\u066c]/g,"");
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)&&isFinite(+t)?+t:s};
/* "QA, Production" -> two teams; a known team whose own name has a comma or semicolon stays one team */
PR.splitTeams=function(v,known){var s=String(v==null?"":v),keep=[];
  (known||[]).filter(function(t){return /[,;]/.test(t)}).sort(function(a,b){return b.length-a.length}).forEach(function(t){
    s=s.replace(new RegExp("(^|[,;])\\s*"+t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\s*(?=$|[,;])","g"),function(_,a){keep.push(t);return a+"\u0001"+(keep.length-1)})});
  return s.split(/[,;]/).map(function(x){x=x.trim();return x.charAt(0)==="\u0001"?keep[+x.slice(1)]:x}).filter(Boolean)};
/* read a date typed in Excel or the app. Real dates only: 31/02 is rejected, not rolled over. */
PR.parseDate=function(v,warn,where){
  if(v===""||v==null)return null;
  if(typeof v==="number"){if(v>20000&&v<80000)return Math.floor(v+1e-6)-25569;/* a time of day never moves the date */if(warn)warn.push(where+": "+v+" is not a date.");return null}
  var s=String(v).trim(),m,got=null;
  var mk=function(y,mo,d){var t=Date.UTC(y,mo-1,d),x=new Date(t);return (x.getUTCMonth()===mo-1&&x.getUTCDate()===d)?Math.round(t/864e5):null};
  if((m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/.exec(s))){var y=+m[3];if(y<100)y+=2000;got=mk(y,+m[2],+m[1])}
  else if((m=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)))got=mk(+m[1],+m[2],+m[3]);
  if(got!=null&&PR.dayOk(got))return got;
  if(warn)warn.push(where+': "'+s+'" is not a valid date, so it is left out. Type it as a real date.');return null};

/* ---------- settings, phase library, factories ---------- */
PR.STATUSES=["Not started","In progress","Done","Delayed","On hold","N/A"];
PR.defaultSettings=function(){return {itemLabel:"Machine",currency:"EUR",style:"Classic",autosaveSec:20,
  teams:["Production","Maintenance","Engineering","QA","QC","Validation","EHS","Supply chain","IT / Automation"],companies:[],
  stages:[{name:"Procurement",fill:"9DC3E6",text:"1F3864"},{name:"Site",fill:"4472C4",text:"FFFFFF"},{name:"Qualification",fill:"70AD47",text:"FFFFFF"},{name:"Other",fill:"A5A5A5",text:"FFFFFF"}],
  fields:[],weekend:[5,6],holidays:[],durUnit:"work",autoLink:true,remindDays:3,siteWarn:50,siteViews:[]}};
/* phase library for pharma equipment projects. def:true = in the default phase list of a new project */
PR.LIB=[
 {name:"URS",short:"URS",stage:"Procurement",def:1},
 {name:"Vendor selection",short:"Vendor",stage:"Procurement",def:1},
 {name:"Purchase order",short:"PO",stage:"Procurement",def:1},
 {name:"Design qualification (DQ)",short:"DQ",stage:"Procurement",def:1},
 {name:"Manufacturing at vendor",short:"Mfg",stage:"Procurement",def:1},
 {name:"FAT",short:"FAT",stage:"Procurement",def:1},
 {name:"Shipping and customs",short:"Ship",stage:"Procurement",def:1},
 {name:"Site preparation and utilities",short:"Site prep",stage:"Site",def:1},
 {name:"Installation",short:"Install",stage:"Site",def:1},
 {name:"SAT / commissioning",short:"SAT",stage:"Site",def:1},
 {name:"IQ",short:"IQ",stage:"Qualification",def:1},
 {name:"OQ",short:"OQ",stage:"Qualification",def:1},
 {name:"PQ",short:"PQ",stage:"Qualification",def:1},
 {name:"Risk assessment (FMEA)",short:"FMEA",stage:"Procurement"},
 {name:"Change control",short:"CC",stage:"Other"},
 {name:"Budget approval",short:"Budget",stage:"Procurement"},
 {name:"Format parts and spares",short:"Parts",stage:"Site"},
 {name:"Automation / Track and Trace integration",short:"Auto",stage:"Site"},
 {name:"Cleaning validation",short:"CV",stage:"Qualification"},
 {name:"Process validation batches",short:"PV",stage:"Qualification"},
 {name:"SOPs and operator training",short:"SOP",stage:"Qualification"},
 {name:"Regulatory variation filing",short:"Reg",stage:"Other"},
 {name:"QA release for GMP use",short:"Release",stage:"Qualification"}];
/* standard links: each phase starts after the one it really waits for (site preparation runs alongside manufacturing and shipping) */
PR.STDLINKS=[["FAT","Mfg"],["Ship","FAT"],["Install","Ship"],["SAT","Install"],["IQ","SAT"],["OQ","IQ"],["PQ","OQ"],["Release","PQ"],["PV","PQ"],["CV","OQ"]];
PR.stdLinks=function(phases){var ix=function(n){for(var i=0;i<phases.length;i++)if((phases[i].short||"").toLowerCase()===n.toLowerCase())return i;return -1},n=0;
  PR.STDLINKS.forEach(function(x){var a=ix(x[0]),b=ix(x[1]);if(a>=0&&b>=0&&!phases[a].after){phases[a].after=phases[b].id;n++}});return n};
PR.blankPh=function(){return {s:null,e:null,status:"",pct:null,exec:"",co:"",teams:[],ref:"",notes:"",bs:null,be:null}};
/* small internal projects (a spare part made locally, a system to follow up): a few plain steps, topics instead of machines, and a follow-up log */
PR.SMALL=[{name:"Define the need",short:"Define",stage:"Other"},{name:"Get parts / order",short:"Order",stage:"Other"},{name:"Make / do the work",short:"Work",stage:"Other"},{name:"Test and hand over",short:"Test",stage:"Other"},{name:"Close out",short:"Close",stage:"Other"}];
PR.L=function(P){return P&&P.kind==="small"?"Topic":P&&P.rows==="task"?"Task":PR.db.settings.itemLabel};
PR.newProject=function(name,libNames,kind){
  if(kind==="small"){var sp=PR.newProject(name,[]);sp.kind="small";sp.size="small";sp.phases=PR.SMALL.map(function(l){return {id:PR.uid(),name:l.name,short:l.short,stage:l.stage,crit:false,after:"",lag:0}});return sp}
  var src=libNames?libNames.map(function(n){return PR.LIB.filter(function(l){return l.name===n})[0]}).filter(Boolean):PR.LIB.filter(function(l){return l.def});
  var phs=src.map(function(l){return {id:PR.uid(),name:l.name,short:l.short,stage:l.stage,crit:false,after:"",lag:0}});PR.stdLinks(phs);
  return {id:PR.uid(),name:name||"New project",company:"",site:"",owner:"",notes:"",updated:TODAY,
    phases:phs,items:[],actions:[],docs:[],risks:[],changes:[],punch:[],log:[],files:[],meet:[],folder:"",highlights:"",kind:"",size:"",program:"",rows:"",rag:"",ragNote:"",ragAt:null}};
PR.newItem=function(P,name){return {id:PR.uid(),name:name||"New "+PR.db.settings.itemLabel.toLowerCase(),loc:"",vendor:"",budget:"",spent:"",lead:"",out:"",stopFrom:null,stopTo:null,notes:"",cf:{},ph:P.phases.map(PR.blankPh)}};
PR.newAction=function(item,phase){return {id:PR.uid(),item:item||"",phase:phase||"",text:"",owner:"",due:null,status:"Open",notes:""}};
/* Ids come back from the Excel file and are used inside HTML attributes. An id with a character that could break out of an attribute
   is swapped for a safe one (same input gives the same id, so everybody who opens the file gets the same one). Normal ids are never touched. */
var BADID=/[<>"'`\\\x00-\x1f]/,IDREF={id:1,item:1,phase:1,file:1,after:1,m:1,p:1,a:1,stops:1,projs:1};
PR.safeIds=function(db){var map={},n=0;
  (function find(o){if(!o||typeof o!=="object")return;Object.keys(o).forEach(function(k){var v=o[k];if(k==="id"&&v!=null&&typeof v!=="object"&&BADID.test(v)){v=o[k]=String(v);if(!Object.prototype.hasOwnProperty.call(map,v)){map[v]=PR.hid("id|"+v);n++}}else if(v&&typeof v==="object")find(v)})})(db);
  if(n)(function fix(o,key){Object.keys(o).forEach(function(k){var v=o[k],kk=Array.isArray(o)?key:k;
    if(typeof v==="string"){if(IDREF[kk]&&Object.prototype.hasOwnProperty.call(map,v))o[k]=map[v]}
    else if(v&&typeof v==="object"){if(k==="cf")Object.keys(v).forEach(function(f){if(Object.prototype.hasOwnProperty.call(map,f)){v[map[f]]=v[f];delete v[f]}});fix(v,kk)}})})(db,"");
  return db};
/* keep every item's phase array the same length as the project's phase list */
PR.fixShape=function(db){
  PR.safeIds(db);
  var S=db.settings;S.stages=S.stages&&S.stages.length?S.stages:PR.defaultSettings().stages;
  var hex=/^[0-9A-Fa-f]{6}$/;S.stages.forEach(function(g){g.name=String(g.name||"Other");if(!hex.test(g.fill))g.fill="A5A5A5";if(!hex.test(g.text))g.text="FFFFFF";g.fill=g.fill.toUpperCase();g.text=g.text.toUpperCase()});
  S.currency=String(S.currency==null?"":S.currency).replace(/[<>&"'`]/g,"");S.itemLabel=String(S.itemLabel||"Machine");
  var D0=PR.defaultSettings();["weekend","holidays","durUnit","autoLink","remindDays","fields","teams","companies","siteWarn","siteViews"].forEach(function(k){if(S[k]==null)S[k]=D0[k]});
  if(!Array.isArray(S.weekend))S.weekend=D0.weekend;S.holidays=(S.holidays||[]).filter(function(h){return h&&num(h.d)});S.fields.forEach(function(f){if(!f.id)f.id=PR.hid("f|"+f.name)});
  db.log=Array.isArray(db.log)?db.log:[];db.assets=Array.isArray(db.assets)?db.assets:[];db.astops=(Array.isArray(db.astops)?db.astops:[]).filter(function(x){return x&&num(x.s)&&num(x.e)});
  var aid={};db.assets.forEach(function(a){if(!a.id)a.id=PR.hid("a|"+a.bld+"|"+a.name);aid[a.id]=1;["name","bld","line","code","notes"].forEach(function(k){if(a[k]==null)a[k]=""});if(!num(a.retire))a.retire=null});db.astops=db.astops.filter(function(x){return aid[x.a]});
  db.projects.forEach(function(P){if(!P.id)P.id=PR.hid("p|"+P.name);P.phases=P.phases||[];P.items=P.items||[];P.actions=P.actions||[];P.docs=P.docs||[];P.risks=P.risks||[];P.changes=P.changes||[];P.punch=P.punch||[];P.log=P.log||[];P.files=P.files||[];P.meet=P.meet||[];if(P.folder==null)P.folder="";if(P.size==null)P.size="";if(P.rows==null)P.rows="";if(P.program==null)P.program="";if(P.highlights==null)P.highlights="";if(P.kind!=="small")P.kind="";P.size=P.kind==="small"?"small":P.size==="xl"?"xl":"";/* the same three values the Excel file keeps */
    if(P.rag==null)P.rag="";if(P.ragNote==null)P.ragNote="";
    var seen={};P.phases.forEach(function(ph){if(!ph.id||seen[ph.id])ph.id=PR.hid("ph|"+P.name+"|"+ph.name);seen[ph.id]=1;if(ph.after==null)ph.after="";if(!num(ph.lag))ph.lag=0});
    P.phases.forEach(function(ph){if(ph.after&&!seen[ph.after])ph.after=""});
    P.actions.forEach(function(a){if(a.phase==null)a.phase="";if(a.notes==null)a.notes=""});
    P.items.forEach(function(it){it.ph=it.ph||[];while(it.ph.length<P.phases.length)it.ph.push(PR.blankPh());it.ph.length=P.phases.length;it.cf=it.cf||{};
      it.stops=(it.stops||[]).filter(function(x){return aid[x]});it.ph.forEach(function(p){p.teams=p.teams||[];if(p.link&&!(p.link.m&&p.link.p))p.link=null})})});
  /* dates the Excel file cannot hold (a shift by millions of days) would freeze the timeline */
  db.projects.forEach(function(P){P.items.forEach(function(it){it.ph.forEach(function(p){if(num(p.s)&&!PR.dayOk(p.s)||num(p.e)&&!PR.dayOk(p.e))p.s=p.e=null;if(num(p.bs)&&!PR.dayOk(p.bs)||num(p.be)&&!PR.dayOk(p.be))p.bs=p.be=null});if(num(it.stopFrom)&&!PR.dayOk(it.stopFrom))it.stopFrom=null;if(num(it.stopTo)&&!PR.dayOk(it.stopTo))it.stopTo=null})});
  var tl={},co={};db.projects.forEach(function(P){P.items.forEach(function(it){it.ph.forEach(function(p){p.teams.forEach(function(t){tl[t]=1});if(p.co)co[p.co]=1})})});
  Object.keys(tl).forEach(function(t){if(S.teams.indexOf(t)<0)S.teams.push(t)});Object.keys(co).forEach(function(c){if(S.companies.indexOf(c)<0)S.companies.push(c)});
  return db};
PR.emptyDb=function(){return {settings:PR.defaultSettings(),projects:[],log:[],assets:[],astops:[]}};
PR.newAsset=function(name,bld,line){return {id:PR.uid(),name:name||"New machine",bld:bld||"",line:line||"",code:"",notes:"",retire:null}};
PR.findAsset=function(id){var a=PR.db.assets||[];for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i]};

/* ---------- themes ---------- */
var SV_PH=["CFC3EC","B39DDF","9B7DCD","7B66B8","5A57A6","323C8E","F9B9AC","F55B41","F08A24","FDC300","47BFD9","91C361","4E8F2F"];
var SV_TX=["242269","242269","FFFFFF","FFFFFF","FFFFFF","FFFFFF","242269","FFFFFF","FFFFFF","242269","242269","242269","FFFFFF"];
var THEMES=PR.THEMES={
  classic:{font:"Calibri",css:'Calibri,"Segoe UI",Arial,sans-serif',head:"262626",ink:"262626",muted:"595959",alt:"F2F2F2",grid:"D9D9D9",tint:"DEEAF6",today:"C00000",accent:"2F5597",ms:"262626",msLine:"262626",stop:"C0504D",crit:"E15759",tiles:["2F5597","2F5597","C00000","C55A11","548235"]},
  servier:{font:"Century Gothic",css:'"Century Gothic","Segoe UI",sans-serif',head:"242269",ink:"1D1C3D",muted:"6B6D8F",alt:"F4F5FA",grid:"DDE0EE",tint:"D3DEF2",today:"F55B41",accent:"242269",ms:"FDC300",msLine:"242269",stop:"D9534F",crit:"D9534F",tiles:["242269","323C8E","D9534F","F55B41","4E8F2F"]}};
PR.STY=function(){return /servier/i.test(PR.db.settings.style||"")?"servier":"classic"};
PR.TH=function(){return THEMES[PR.STY()]};
function stageOf(P,i){var n=(P.phases[i].stage||"").toLowerCase(),L=PR.db.settings.stages;for(var k=0;k<L.length;k++)if(L[k].name.toLowerCase()===n)return L[k];return L[L.length-1]||{fill:"A5A5A5",text:"FFFFFF"}}
PR.pc=function(P,i){if(PR.STY()==="servier")return SV_PH[i%SV_PH.length];if(P.phases[i].crit)return THEMES.classic.crit;return stageOf(P,i).fill};
PR.pt=function(P,i){if(PR.STY()==="servier")return SV_TX[i%SV_TX.length];if(P.phases[i].crit)return "FFFFFF";return stageOf(P,i).text};

/* ---------- derived values ---------- */
PR.derive=function(P){
  P.items.forEach(function(m){var ss=[],ee=[];
    m.ph.forEach(function(p){if(num(p.s))ss.push(p.s);if(num(p.e))ee.push(p.e)});
    m.first=ss.length?Math.min.apply(null,ss):null;m.last=ee.length?Math.max.apply(null,ee):null;m.ready=m.last;m.planned=m.first!=null;
    m.stop=(num(m.stopFrom)&&num(m.stopTo))?{s:m.stopFrom,e:m.stopTo,w:Math.round((m.stopTo-m.stopFrom+1)/7*10)/10}:null;
    /* no stop typed, but it replaces or stops a running machine: the line is stopped from the first site phase until the last qualification phase (release) ends */
    if(!m.stop&&!num(m.stopFrom)&&!num(m.stopTo)&&(m.out||(m.stops&&m.stops.length))){var a0=null,b0=null;m.ph.forEach(function(p,k){var ph=P.phases[k];if(!ph||!num(p.s)||/^n\/a$/i.test(p.status||""))return;
      if(/^site$/i.test(ph.stage||"")&&(a0==null||p.s<a0))a0=p.s;if(/^(site|qualification)$/i.test(ph.stage||"")&&(b0==null||p.e>b0))b0=p.e});
      if(a0!=null&&b0!=null)m.stop={s:a0,e:b0,w:Math.round((b0-a0+1)/7*10)/10,auto:true}}
    m.now=-1;m.ph.forEach(function(p,i){if(num(p.s)&&num(p.e)&&TODAY>=p.s&&TODAY<=p.e&&!/^(done|n\/a)$/i.test(p.status||""))m.now=i});
    m.delayed=m.ph.filter(function(p,i){return PR.isLate(p)}).length;
    m.statusText=!m.planned?"Not scheduled":m.now>=0?P.phases[m.now].name:TODAY<m.first?"Not started":TODAY>m.ready?"Ready":"Between phases";
    m.stopNow=!!(m.stop&&TODAY>=m.stop.s&&TODAY<=m.stop.e);
    m.area=(m.loc||"").split("/")[0].trim()||"Unassigned"});
  return P};
/* a phase is late when marked Delayed, or when its end date passed and it is not Done / N/A */
PR.isLate=function(p){var s=(p.status||"").toLowerCase();if(s==="delayed")return true;if(s==="done"||s==="n/a")return false;if(num(p.e)&&p.e<TODAY)return true;return s==="not started"&&num(p.s)&&p.s<TODAY};
PR.phStat=function(p){var s=(p.status||"").toLowerCase();
  if(s==="n/a")return "na";if(s==="delayed")return "dl";if(s==="done")return "dn";if(s==="on hold")return "oh";if(PR.isLate(p))return "dl";if(s==="in progress")return "ip";
  if(!num(p.s)||!num(p.e))return "";if(TODAY>=p.s)return "ip";return "p"};
/* percent: typed value wins; Done = 100; otherwise share of planned time that has passed (est:true) */
PR.pctOf=function(p){var s=(p.status||"").toLowerCase();if(s==="n/a")return null;if(s==="done")return {v:100,est:false};
  if(num(p.pct))return {v:Math.max(0,Math.min(100,Math.round(p.pct))),est:false};
  if(!num(p.s)||!num(p.e))return null;return {v:Math.max(0,Math.min(99,Math.round((TODAY-p.s+1)/(p.e-p.s+1)*100))),est:true}};
PR.itemPct=function(m,idxs){var tot=0,acc=0;(idxs||m.ph.map(function(p,i){return i})).forEach(function(i){var p=m.ph[i];if(!num(p.s))return;var c=PR.pctOf(p);if(c){var d=p.e-p.s+1;tot+=d;acc+=d*c.v}});return tot?Math.round(acc/tot):null};
PR.kpi=function(P){var ms=P.items,bud=0,spent=0,stopNow=0,longest=0,next=null,del=0;
  ms.forEach(function(m){if(num(m.budget))bud+=m.budget;if(num(m.spent))spent+=m.spent;if(m.stopNow)stopNow++;if(m.stop&&m.stop.w>longest)longest=m.stop.w;
    if(m.ready!=null&&m.ready>=TODAY&&(next==null||m.ready<next.ready))next=m;del+=m.delayed});
  return {n:ms.length,bud:bud,spent:spent,stopNow:stopNow,longest:longest,next:next,del:del}};
PR.budText=function(b){var c=PR.db.settings.currency||"";if(b===""||b==null)return "Not set";return num(b)?c+" "+Math.round(b).toLocaleString("en-US"):String(b)};
PR.money=function(n){return (PR.db.settings.currency||"")+" "+Math.round(n).toLocaleString("en-US")};
PR.findPhase=function(P,id){for(var i=0;i<P.phases.length;i++)if(P.phases[i].id===id)return i;return -1};
PR.findItem=function(P,id){for(var i=0;i<P.items.length;i++)if(P.items[i].id===id)return P.items[i]};
PR.findProject=function(id){for(var i=0;i<PR.db.projects.length;i++)if(PR.db.projects[i].id===id)return PR.db.projects[i]};
PR.uniqueName=function(list,base,self){var n=base,k=2;function taken(x){return list.some(function(o){return o!==self&&o.name.toLowerCase()===x.toLowerCase()})}while(taken(n)){n=base+" ("+k+")";k++}return n};

/* ---------- sample (invented data, safe to show anywhere) ---------- */
PR.sample=function(){
  var db=PR.emptyDb();PR.db=db;var base=PR.monthStart(TODAY)-60;
  function add(P,name,loc,vendor,bud,spent,out,start,durs,stop,crit){var it=PR.newItem(P,name);it.loc=loc;it.vendor=vendor;it.budget=bud;it.spent=spent;it.out=out;it.lead="Project engineer";var d=base+start;
    P.phases.forEach(function(ph,i){if(durs[i]==null)return;var p=it.ph[i];p.s=d;p.e=d+durs[i]-1;d+=durs[i];
      p.exec=i<7?"Vendor":i<11?"Contractor":"Validation";p.co=i<7?vendor:i<8?"Civil contractor":i<10?"Installation contractor":"";p.teams=i<7?["Engineering","Production"]:i<10?["Engineering","Maintenance","EHS"]:["Validation","QA","Production"];
      var e=p.e;p.status=e<TODAY?"Done":p.s<=TODAY?"In progress":"Not started"});
    P.items.push(it);return it}
  var A=PR.newProject("Packaging line upgrade");A.company="Sample Pharma Co.";A.site="Building A";A.owner="Project lead";A.phases[7].crit=true;
  var d1=[14,21,10,14,70,5,28,21,10,10,10,14,21];
  add(A,"Blister packing machine","Packaging hall / Line 2","Vendor A",380000,152000,"Old blister machine B2",0,d1,[236,262]);
  add(A,"Cartoner","Packaging hall / Line 2","Vendor B",210000,60000,"Old cartoner C2",20,d1.map(function(x,i){return i===4?56:x}),[262,276]);
  add(A,"Case packer","Packaging hall / Line 4","Vendor C",150000,0,"",60,d1.map(function(x,i){return i===4?42:x}),[300,310]);
  add(A,"Labeling and serialization unit","Packaging hall / Line 4","Vendor D",95000,0,"",0,[10,14,7,null,null,null,null,null,null,null,null,null,null],null);
  A.actions.push({id:PR.uid(),item:"",text:"Confirm utilities shutdown window with Production",owner:"Maintenance",due:TODAY+6,status:"Open"},{id:PR.uid(),item:A.items[0].id,text:"Approve FAT protocol",owner:"Validation",due:TODAY-3,status:"Open"});
  var B=PR.newProject("Granulation expansion",["URS","Vendor selection","Purchase order","Manufacturing at vendor","FAT","Shipping and customs","Installation","SAT / commissioning","IQ","OQ","PQ","QA release for GMP use"]);B.company="Sample Pharma Co.";B.site="Building B";B.owner="Project lead";
  var d2=[10,20,10,84,4,28,28,14,12,14,21,7];
  add(B,"Fluid bed dryer","Granulation / Suite 3","Vendor E",420000,140000,"",-10,d2,[250,285]);
  add(B,"High shear granulator","Granulation / Suite 3","Vendor F",310000,90000,"",5,d2.map(function(x,i){return i===3?70:x}),[270,296]);
  add(B,"Intermediate bulk container blender","Granulation / Suite 4","Vendor G",160000,0,"",30,d2,null);
  PR.fixShape(db);if(PR.stdDocs){PR.stdDocs(A);A.docs.forEach(function(d,i){var it=PR.findItem(A,d.item),k=PR.findPhase(A,d.phase);if(it&&k>=0&&/^done$/i.test(it.ph[k].status||"")){d.status="Approved";d.ver="1.0"}else if(i%3===1)d.status="Draft";if(/FAT protocol/.test(d.type)&&d.item===A.items[0].id){d.status="In review";d.ref="FAT-P-0142"}})}
  var ph=function(P,sh){for(var i=0;i<P.phases.length;i++)if(P.phases[i].short===sh)return P.phases[i].id;return ""};
  A.actions.forEach(function(a){a.phase="";a.notes=""});A.actions[1].phase=ph(A,"FAT");
  A.risks.push({id:PR.uid(),item:A.items[0].id,phase:ph(A,"Install"),kind:"Risk",title:"Utilities shutdown window not agreed with Production",prob:3,impact:5,response:"Agree the window in the weekly production meeting; book contractors early",owner:"Maintenance",due:TODAY+10,status:"Open",notes:""},
    {id:PR.uid(),item:A.items[1].id,phase:ph(A,"Mfg"),kind:"Issue",title:"Vendor reports a 2-week delay on the servo drives",prob:null,impact:3,response:"Ask for a recovery plan; check FAT date",owner:"Engineering",due:TODAY+3,status:"Mitigating",notes:""},
    {id:PR.uid(),item:"",phase:ph(A,"IQ"),kind:"Risk",title:"Validation team booked on another project in the same weeks",prob:2,impact:3,response:"Confirm resource plan with QA",owner:"Validation",due:TODAY+20,status:"Open",notes:""});
  A.changes.push({id:PR.uid(),item:A.items[0].id,phase:ph(A,"Install"),ref:"CC-2026-118",title:"Replace blister machine on Line 2",type:"Equipment",impact:"Notification",owner:"QA",opened:TODAY-40,due:TODAY+30,status:"Open",notes:""});
  db.assets=[["Packaging hall","Line 1","L1 Blister"],["Packaging hall","Line 1","L1 Cartoner"],["Packaging hall","Line 2","Old blister machine B2"],["Packaging hall","Line 2","Old cartoner C2"],["Packaging hall","Line 3","L3 Blister"],["Packaging hall","Line 3","L3 Cartoner"],["Granulation","Suite 1","Granulator G1"],["Granulation","Suite 2","Fluid bed FB2"],["Compression","Room 21","Tablet press 1"],["Compression","Room 22","Tablet press 2"]].map(function(x){return {id:PR.uid(),bld:x[0],line:x[1],name:x[2],code:"",notes:""}});
  A.items[0].stops=[db.assets[2].id];A.items[1].stops=[db.assets[3].id];B.items[0].stops=[db.assets[7].id];
  db.astops=[{id:PR.uid(),a:db.assets[8].id,s:PR.mondayOf(TODAY)+21,e:PR.mondayOf(TODAY)+34,why:"Annual PM"},{id:PR.uid(),a:db.assets[4].id,s:PR.mondayOf(TODAY)+60,e:PR.mondayOf(TODAY)+66,why:"Format change trial"}];
  A.ragNote="Cartoner vendor late on drives; FAT may move. Utilities shutdown window still to agree.";A.ragAt=TODAY;
  db.projects=[A,B];db.settings.companies=["Vendor A","Vendor B","Civil contractor","Installation contractor"];PR.fixShape(db);return db};
})();
