/* Project Roadmap: registers (actions, documents, risks and issues, change control), their links to phases, gate checks and project RAG. */
(function(){
"use strict";
var PR=window.PR,num=PR.num,esc=PR.esc,$=PR.$;
var DOC_TYPES=["URS","Specification (FS / DS)","Vendor assessment","Risk assessment","DQ report","FAT protocol","FAT report","SAT protocol","SAT report","IQ protocol","IQ report","OQ protocol","OQ report","PQ protocol","PQ report","Cleaning validation","SOP","Training record","Drawings / as-built","Manuals","Certificates","Vendor turnover package","Validation plan","Traceability matrix","CSV documents","Validation summary report","Other"];
var LINK=[{k:"item",l:"Item",t:"item"},{k:"phase",l:"Phase",t:"phase"}];
/* one table drives the screens, the Excel sheets, the merge, the alerts and the search */
var R=PR.REG={
  actions:{key:"actions",title:"Actions",one:"action",sheet:"Actions",statuses:["Open","In progress","Done"],closed:["Done"],titleKey:"text",dueLabel:"Due",
    cols:[{k:"text",l:"Action",t:"text",w:44,ph:"What has to happen"},{k:"owner",l:"Owner",t:"owner",w:18},{k:"due",l:"Due",t:"date",w:13},{k:"status",l:"Status",t:"status",w:14}]},
  docs:{key:"docs",title:"Documents",one:"document",sheet:"Documents",statuses:["Not started","Draft","In review","Approved","N/A"],closed:["Approved","N/A"],titleKey:"title",dueLabel:"Due",
    cols:[{k:"title",l:"Document",t:"text",w:36,ph:"Document title"},{k:"type",l:"Type",t:"list",opts:DOC_TYPES,w:20},{k:"ref",l:"Doc no.",t:"text",w:14},{k:"ver",l:"Version",t:"text",w:8},{k:"owner",l:"Owner",t:"owner",w:16},{k:"due",l:"Due",t:"date",w:13,auto:1},{k:"status",l:"Status",t:"status",w:13}]},
  risks:{key:"risks",title:"Risks and issues",one:"risk or issue",sheet:"Risks",statuses:["Open","Mitigating","Closed"],closed:["Closed"],titleKey:"title",dueLabel:"Review by",
    cols:[{k:"kind",l:"Type",t:"list",opts:["Risk","Issue"],w:9,def:"Risk"},{k:"title",l:"Description",t:"text",w:40,ph:"What could go wrong, or what went wrong"},{k:"prob",l:"Likelihood (1-5, risks)",t:"num",min:1,max:5,w:10,def:3},{k:"impact",l:"Impact (1-5)",t:"num",min:1,max:5,w:10,def:3},{k:"score",l:"Rating",t:"score",w:8,calc:1},{k:"response",l:"Response",t:"text",w:32,ph:"Mitigation or fix"},{k:"owner",l:"Owner",t:"owner",w:16},{k:"due",l:"Review by",t:"date",w:13},{k:"status",l:"Status",t:"status",w:12}]},
  changes:{key:"changes",title:"Change control",one:"change control",sheet:"Changes",statuses:["Draft","Open","Approved","Implemented","Closed","Rejected"],closed:["Implemented","Closed","Rejected"],approved:["Approved","Implemented","Closed"],titleKey:"title",dueLabel:"Target",
    cols:[{k:"ref",l:"CC no.",t:"text",w:12},{k:"title",l:"Change",t:"text",w:36,ph:"What changes"},{k:"type",l:"Type",t:"list",opts:["Equipment","Facility / utilities","Process","Computerised system","Documentation","Other"],w:16},{k:"impact",l:"Regulatory impact",t:"list",opts:["None","Notification","Variation filing"],w:15},{k:"owner",l:"Owner",t:"owner",w:16},{k:"opened",l:"Opened",t:"date",w:13},{k:"due",l:"Target",t:"date",w:13},{k:"status",l:"Status",t:"status",w:12}]}};
R.punch={key:"punch",title:"Punch list",one:"punch item",sheet:"Punch list",statuses:["Open","Closed"],closed:["Closed"],titleKey:"title",dueLabel:"Due",
    cols:[{k:"cat",l:"Category",t:"list",opts:["A","B","C"],w:9,def:"B"},{k:"title",l:"Punch item",t:"text",w:40,ph:"What is open (A blocks the next phase)"},{k:"owner",l:"Owner",t:"owner",w:16},{k:"due",l:"Due",t:"date",w:13},{k:"status",l:"Status",t:"status",w:11}]};
R.log={key:"log",title:"Follow-up log",one:"log entry",sheet:"Follow-up log",statuses:["Open","Closed"],closed:["Closed"],titleKey:"title",dueLabel:"Follow up by",
    cols:[{k:"date",l:"Date",t:"date",w:13,today:1},{k:"kind",l:"Kind",t:"list",opts:["Note","Problem","Decision","Meeting","Call / email"],w:13,def:"Note"},{k:"title",l:"What happened / what to remember",t:"text",w:50,ph:"What happened, what was found, what was agreed"},{k:"owner",l:"Who",t:"owner",w:16},{k:"due",l:"Follow up by",t:"date",w:13},{k:"status",l:"Status",t:"status",w:11}]};
/* files read from the project folder or dropped in; hidden columns keep where the file is and what was understood */
R.files={key:"files",title:"Files",one:"file",sheet:"Files",statuses:["New","Applied","Nothing to apply","No readable text","Ignored"],closed:["Applied","Nothing to apply","No readable text","Ignored"],titleKey:"name",dueLabel:"",
    cols:[{k:"name",l:"File",t:"text",w:40},{k:"kind",l:"Kind",t:"text",w:18},{k:"docdate",l:"Document date",t:"date",w:13},{k:"ref",l:"Reference",t:"text",w:16},{k:"summary",l:"What it says",t:"text",w:60},{k:"status",l:"Status",t:"status",w:16},{k:"path",l:"Path",t:"text",w:40},{k:"sig",l:"Signature",t:"text",w:20},{k:"by",l:"Read by",t:"text",w:12},{k:"facts",l:"Understood (data)",t:"text",w:30}]};
R.meet={key:"meet",title:"Meetings",one:"meeting",sheet:"Meetings",statuses:["Draft","Final"],closed:["Final"],titleKey:"title",dueLabel:"",
    cols:[{k:"date",l:"Date",t:"date",w:13},{k:"title",l:"Meeting",t:"text",w:40},{k:"people",l:"Attendees",t:"text",w:40},{k:"status",l:"Status",t:"status",w:10},{k:"minutes",l:"Minutes",t:"text",w:80},{k:"transcript",l:"Transcript",t:"text",w:60},{k:"file",l:"File id",t:"text",w:12}]};
PR.REGS=["actions","docs","risks","changes","punch","log","files","meet"];
PR.DOC_TYPES=DOC_TYPES;
PR.REGLINK=LINK;
PR.newRec=function(reg,item,phase){var d=R[reg],o={id:PR.uid(),item:item||"",phase:phase||"",notes:""};d.cols.forEach(function(c){if(c.calc)return;o[c.k]=c.def!=null?c.def:c.t==="date"?null:c.t==="num"?null:c.t==="status"?d.statuses[0]:""});
  if(reg==="changes")o.opened=TODAY;if(reg==="log"||reg==="meet")o.date=TODAY;return o};
PR.list=function(P,reg){return P[reg]||(P[reg]=[])};
PR.isClosed=function(reg,r){return R[reg].closed.indexOf(r.status)>=0};
PR.recTitle=function(reg,r){return r[R[reg].titleKey]||"(no title)"};
/* risks: likelihood x impact (15 or more is high, 8 or more medium). issues are happening already, so they are rated on impact alone (4 or 5 high, 3 medium) */
PR.score=function(r){var p=num(r.prob)?r.prob:0,i=num(r.impact)?r.impact:0;if(r.kind==="Issue")return i||null;return p&&i?p*i:null};
PR.level=function(sc,r){if(sc==null)return "";if(r&&r.kind==="Issue")return sc>=4?"High":sc>=3?"Medium":"Low";return sc>=15?"High":sc>=8?"Medium":"Low"};
PR.isHigh=function(r){return PR.level(PR.score(r),r)==="High"};
/* due date: typed, or for a document with no date, taken from its phase (protocols before the phase starts, the rest when it ends) */
PR.effDue=function(P,reg,r){if(num(r.due))return {d:r.due,auto:false};
  if(reg!=="docs"||!r.phase)return {d:null,auto:false};var k=PR.findPhase(P,r.phase);if(k<0)return {d:null,auto:false};
  var prot=/protocol/i.test(r.type||""),list=r.item?[PR.findItem(P,r.item)].filter(Boolean):P.items,best=null;
  list.forEach(function(m){var p=m.ph[k];if(!p||!num(p.s))return;var d=prot?p.s-7:p.e;if(best==null||(prot?d<best:d>best))best=d});
  return {d:best,auto:best!=null}};
PR.overdue=function(P,reg,r){if(PR.isClosed(reg,r))return false;var e=PR.effDue(P,reg,r);return e.d!=null&&e.d<TODAY};
PR.linked=function(P,m,k){var ph=P.phases[k],out={};PR.REGS.forEach(function(g){out[g]=PR.list(P,g).filter(function(r){return ph&&r.phase===ph.id&&(!r.item||!m||r.item===m.id)})});return out};
PR.me=function(){try{return localStorage.getItem("prn-user")||""}catch(e){return ""}};
PR.isMine=function(owner){var me=PR.me().trim().toLowerCase();if(!me)return false;var o=" "+String(owner||"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ")+" ",w=me.replace(/[^\p{L}\p{N}]+/gu," ").trim();if(!w)return false;return o.indexOf(" "+w+" ")>=0||o.indexOf(" "+w.split(" ")[0]+" ")>=0};

/* ---------- standard documents for pharma equipment phases ---------- */
var STD=[[/^urs$/i,["URS"]],[/^vendor/i,["Vendor assessment"]],[/^(fmea|risk)/i,["Risk assessment"]],[/^(dq$|design qual)/i,["DQ report"]],[/^fat$/i,["FAT protocol","FAT report"]],[/^install/i,["Drawings / as-built"]],[/^(sat|commission)/i,["SAT protocol","SAT report"]],[/^iq$/i,["IQ protocol","IQ report"]],[/^oq$/i,["OQ protocol","OQ report"]],[/^(pq|ppq)/i,["PQ protocol","PQ report"]],[/^(cv$|cleaning)/i,["Cleaning validation"]],[/^(sop|training)/i,["SOP","Training record"]],[/release/i,["Validation summary report"]]];
PR.stdDocs=function(P){var n=0;P.items.forEach(function(m){P.phases.forEach(function(ph,k){var p=m.ph[k];if(!p||/^n\/a$/i.test(p.status||""))return;
  STD.forEach(function(x){if(!(x[0].test(ph.short||"")||x[0].test(ph.name)))return;x[1].forEach(function(t){
    if(P.docs.some(function(d){return d.item===m.id&&d.phase===ph.id&&d.type===t}))return;var d=PR.newRec("docs",m.id,ph.id);d.type=t;d.title=t+" - "+m.name;
    P.docs.push(d);n++})})})});return n};

/* ---------- gate checks: links between phases, documents and change controls ---------- */
PR.gateIssues=function(P){var out=[];
  P.items.forEach(function(m){m.ph.forEach(function(p,k){var ph=P.phases[k];if(!ph||!num(p.s))return;var st=(p.status||"").toLowerCase(),started=st==="done"||st==="in progress"||p.s<=TODAY,lk=PR.linked(P,m,k);
    if(st==="done"){var open=lk.docs.filter(function(d){return !PR.isClosed("docs",d)});if(open.length)out.push({m:m,k:k,kind:"docs",text:ph.name+" is done but "+open.length+" document"+(open.length>1?"s are":" is")+" not approved"})}
    if(started){var prot=lk.docs.filter(function(d){return /protocol/i.test(d.type||"")&&!PR.isClosed("docs",d)});if(prot.length)out.push({m:m,k:k,kind:"protocol",text:ph.name+" has started but its protocol is not approved"})}
    if(started){var cc=lk.changes.filter(function(c){return R.changes.approved.indexOf(c.status)<0&&c.status!=="Rejected"});if(cc.length)out.push({m:m,k:k,kind:"cc",text:ph.name+" has started but change control "+(cc[0].ref||cc[0].title||"")+" is not approved"})}
    if(started){PR.links.preds(P,m,k).forEach(function(r){if(r.m!==m)return;var pl=PR.linked(P,m,r.k),pn=P.phases[r.k].short||P.phases[r.k].name;
      var rep=pl.docs.filter(function(d){return /report/i.test(d.type||"")&&!PR.isClosed("docs",d)});if(rep.length)out.push({m:m,k:k,kind:"report",text:ph.name+" has started before the "+pn+" report is approved (or a QA conditional release is recorded)"});
      var pa=pl.punch.filter(function(x){return x.cat==="A"&&!PR.isClosed("punch",x)});if(pa.length)out.push({m:m,k:k,kind:"punch",text:ph.name+" has started with "+pa.length+" open category A punch item"+(pa.length>1?"s":"")+" from "+pn})})}
    if(started&&/release/i.test(ph.name)){var od=P.docs.filter(function(d){return d.item===m.id&&!PR.isClosed("docs",d)}).length,oc=P.changes.filter(function(c){return c.item===m.id&&["Closed","Rejected"].indexOf(c.status)<0}).length;
      if(od||oc)out.push({m:m,k:k,kind:"release",text:ph.name+": "+[od?od+" document"+(od>1?"s":"")+" not approved":"",oc?oc+" change control"+(oc>1?"s":"")+" not closed":""].filter(Boolean).join(", ")})}
    if(k===m.ph.length-1||!m.ph.slice(k+1).some(function(x){return num(x.s)})){if(m.stop&&!m.stop.auto&&(m.out||(m.stops&&m.stops.length))){var lastQ=null;m.ph.forEach(function(x,j){if(num(x.e)&&/^(site|qualification)$/i.test(P.phases[j].stage||"")&&(lastQ==null||x.e>lastQ))lastQ=x.e});
      if(lastQ!=null&&m.stop.e<lastQ)out.push({m:m,k:k,kind:"stop",text:"The production stop ends "+PR.fmt(m.stop.e)+", before qualification ends "+PR.fmt(lastQ)+". The line cannot make GMP batches before release."})}}
    var br=PR.links.broken(P,m,k);if(br.length)out.push({m:m,k:k,kind:"link",text:ph.name+" starts before "+PR.links.label(P,br[0].m===m?null:br[0].m,br[0].k)+" ends"})})});
  return out};

/* ---------- project status (RAG): automatic, unless the lead sets it ---------- */
var RAGT={G:["ok","On track"],A:["risk","At risk"],R:["late","Off track"]};
PR.ragAuto=function(P){var k=PR.kpi(P),red=[],amb=[];
  if(!P.items.some(function(m){return m.first!=null}))return {r:"",k:"none",t:"Not scheduled",why:["No dates yet"]};
  var lateCrit=0,slip=0;P.items.forEach(function(m){m.ph.forEach(function(p,j){if(P.phases[j]&&P.phases[j].crit&&PR.isLate(p))lateCrit++});var be=null;m.ph.forEach(function(p){if(num(p.be)&&(be==null||p.be>be))be=p.be});if(be!=null&&m.ready!=null&&m.ready>be)slip++});
  if(lateCrit)red.push(lateCrit+" late critical phase"+(lateCrit>1?"s":""));if(slip)red.push(slip+" "+PR.db.settings.itemLabel.toLowerCase()+(slip>1?"s":"")+" ready later than the baseline");
  if(k.del-lateCrit>0)amb.push((k.del-lateCrit)+" late phase"+(k.del-lateCrit>1?"s":""));
  var hiIss=P.risks.filter(function(r){return r.kind==="Issue"&&!PR.isClosed("risks",r)&&PR.isHigh(r)}).length;if(hiIss)red.push(hiIss+" open high issue"+(hiIss>1?"s":""));
  var od=0;PR.REGS.forEach(function(g){PR.list(P,g).forEach(function(r){if(PR.overdue(P,g,r))od++})});if(od)amb.push(od+" overdue item"+(od>1?"s":"")+" (actions, documents, CCs, reviews)");
  var hiRisk=P.risks.filter(function(r){return r.kind!=="Issue"&&!PR.isClosed("risks",r)&&PR.isHigh(r)}).length;if(hiRisk)amb.push(hiRisk+" open high risk"+(hiRisk>1?"s":""));
  var gi=PR.gateIssues(P).length;if(gi)amb.push(gi+" gate warning"+(gi>1?"s":"")+" (documents, CC or links)");
  var r=red.length?"R":amb.length?"A":"G";return {r:r,k:RAGT[r][0],t:red.length?red[0]:amb.length?(k.del&&!lateCrit?k.del+" late phase"+(k.del>1?"s":""):"At risk"):"On track",why:red.concat(amb)}};
PR.health=function(P){var a=PR.ragAuto(P);
  if(P.rag&&RAGT[P.rag]){var t=RAGT[P.rag];return {k:t[0],t:t[1],manual:true,tip:"Set by the project lead"+(num(P.ragAt)?" on "+PR.fmtY(P.ragAt):"")+(P.ragNote?": "+P.ragNote:"")+(a.why.length?"\nAutomatic check: "+a.why.join("; "):""),auto:a}}
  return {k:a.k,t:a.k==="late"||a.k==="risk"?a.t:a.k==="none"?"Not scheduled":"On track",tip:a.why.length?a.why.join("\n"):"No late phases, nothing overdue",auto:a}};

/* ---------- register screen ---------- */
function fcell(P,reg,r,c){var v=r[c.k];
  if(c.t==="item")return '<select data-k="item"><option value="">General</option>'+P.items.map(function(m){return '<option value="'+m.id+'"'+(m.id===v?" selected":"")+'>'+esc(m.name)+'</option>'}).join("")+'</select>';
  if(c.t==="phase")return '<select data-k="phase"><option value="">-</option>'+P.phases.map(function(p){return '<option value="'+p.id+'"'+(p.id===v?" selected":"")+'>'+esc(p.short||p.name)+'</option>'}).join("")+'</select>';
  if(c.t==="status")return '<select data-k="status" class="stsel s-'+esc(String(v||"").toLowerCase().replace(/[^a-z]/g,""))+'">'+R[reg].statuses.map(function(x){return '<option'+(x===v?" selected":"")+'>'+x+'</option>'}).join("")+'</select>';
  if(c.t==="list")return '<select data-k="'+c.k+'"><option value=""></option>'+c.opts.concat(v&&c.opts.indexOf(v)<0?[v]:[]).map(function(x){return '<option'+(x===v?" selected":"")+'>'+esc(x)+'</option>'}).join("")+'</select>';
  if(c.t==="date"){var h='<input type="date" data-k="'+c.k+'" value="'+PR.iso(v)+'">';if(c.auto&&!num(v)){var e=PR.effDue(P,reg,r);if(e.d!=null)h+='<small class="auto" title="Taken from the phase dates. Type a date to fix it.">auto '+PR.fmt(e.d)+'</small>'}return h}
  if(c.t==="num")return '<input type="number" class="n" min="'+c.min+'" max="'+c.max+'" data-k="'+c.k+'" value="'+(num(v)?v:"")+'">';
  if(c.t==="score"){var sc=PR.score(r),lv=PR.level(sc,r);return sc==null?"":'<span class="lvl '+lv.toLowerCase()+'" title="'+lv+'">'+sc+'</span>'}
  return '<input type="text" data-k="'+c.k+'"'+(c.t==="owner"?' list="dlTeam"':"")+(c.ph?' placeholder="'+esc(c.ph)+'"':"")+' value="'+esc(v)+'">'}
function heat(P){var g={};P.risks.forEach(function(r){if(PR.isClosed("risks",r)||r.kind==="Issue")return;var p=r.prob,i=r.impact;if(!num(p)||!num(i))return;g[p+"_"+i]=(g[p+"_"+i]||0)+1});
  var h='<div class="heat" aria-label="Open risks by likelihood and impact"><span class="hy">Likelihood</span><table>';for(var p=5;p>=1;p--){h+='<tr><th>'+p+'</th>';for(var i=1;i<=5;i++){var n=g[p+"_"+i]||0,lv=PR.level(p*i).toLowerCase();h+='<td class="'+lv+(n?" has":"")+'">'+(n||"")+'</td>'}h+='</tr>'}
  return h+'<tr><th></th>'+[1,2,3,4,5].map(function(i){return '<th>'+i+'</th>'}).join("")+'</tr></table><span class="hx">Impact</span></div>'}
PR.renderRegister=function(P,reg){var st=PR.st;
  var d=R[reg],f=st.rf=st.rf||{status:"open",item:"",mine:false,q:""},S=PR.db.settings,all=PR.list(P,reg),cols=reg==="actions"?[d.cols[0],LINK[0],LINK[1]].concat(d.cols.slice(1)):LINK.concat(d.cols);
  var list=all.filter(function(r){if(f.status==="open"&&PR.isClosed(reg,r))return false;if(f.status==="overdue"&&!PR.overdue(P,reg,r))return false;if(f.item&&r.item!==f.item)return false;if(f.mine&&!PR.isMine(r.owner))return false;
    if(f.q){var hay=d.cols.map(function(c){return r[c.k]}).concat([r.notes]).join(" ").toLowerCase();if(hay.indexOf(f.q.toLowerCase())<0)return false}return true});
  list.sort(function(a,b){var ca=PR.isClosed(reg,a),cb=PR.isClosed(reg,b);if(ca!==cb)return ca-cb;if(reg==="risks"){var x=(PR.score(b)||0)-(PR.score(a)||0);if(x)return x}var da=PR.effDue(P,reg,a).d,db=PR.effDue(P,reg,b).d;return (da==null?9e9:da)-(db==null?9e9:db)});
  var cnt={};all.forEach(function(r){cnt[r.status]=(cnt[r.status]||0)+1});var od=all.filter(function(r){return PR.overdue(P,reg,r)}).length;
  var h='<div class="reg"><div class="regtop"><div class="rsum">'+d.statuses.map(function(s){return cnt[s]?'<span class="sc s-'+s.toLowerCase().replace(/[^a-z]/g,"")+'"><b>'+cnt[s]+'</b> '+esc(s)+'</span>':""}).join("")+(od?'<span class="sc late"><b>'+od+'</b> overdue</span>':"")+(all.length?"":'<span class="sub">Nothing here yet.</span>')+'</div>'+(reg==="risks"&&P.risks.some(function(r){return r.kind!=="Issue"})?heat(P):"")+'</div>';
  h+='<div class="acth"><button class="tb pri" id="'+(reg==="actions"?"addAct":"addRec")+'" data-reg="'+reg+'">+ Add '+esc(d.one)+'</button>'+(reg==="docs"?'<button class="tb" id="stdDocs" title="Adds URS, DQ, FAT, SAT, IQ, OQ and PQ documents for every '+esc(S.itemLabel.toLowerCase())+', linked to their phases">Add the standard documents</button>':"")+
    '<select id="rfStatus" aria-label="Status filter"><option value="open"'+(f.status==="open"?" selected":"")+'>Open only</option><option value="overdue"'+(f.status==="overdue"?" selected":"")+'>Overdue only</option><option value="all"'+(f.status==="all"?" selected":"")+'>All</option></select>'+
    '<select id="rfItem" aria-label="'+esc(S.itemLabel)+' filter"><option value="">All '+esc(PR.L(P).toLowerCase())+'s</option>'+P.items.map(function(m){return '<option value="'+m.id+'"'+(m.id===f.item?" selected":"")+'>'+esc(m.name)+'</option>'}).join("")+'</select>'+
    '<label class="chk" title="'+(PR.me()?"Owner matches "+esc(PR.me()):"Set your name in Sharing first")+'"><input type="checkbox" id="rfMine"'+(f.mine?" checked":"")+'> Only mine</label><input type="search" id="rfQ" placeholder="Filter this list" value="'+esc(f.q)+'"></div>';
  h+='<div class="tbl-wrap"><table class="grid acts regt r-'+reg+'"><thead><tr>'+cols.map(function(c){return '<th>'+esc(c.t==="item"?PR.L(P):c.l)+'</th>'}).join("")+'<th>Notes</th><th></th></tr></thead><tbody>';
  list.forEach(function(r){var late=PR.overdue(P,reg,r);h+='<tr data-r="'+r.id+'" data-reg="'+reg+'"'+(reg==="actions"?' data-a="'+r.id+'"':"")+' class="'+(late?"late":"")+(st.hl===r.id?" hl":"")+(PR.isClosed(reg,r)?" closed":"")+'">'+cols.map(function(c){return '<td class="t-'+c.t+'" data-l="'+esc(PR.t(c.t==="item"?PR.L(P):c.l))+'">'+fcell(P,reg,r,c)+'</td>'}).join("")+'<td class="t-notes" data-l="'+esc(PR.t("Notes"))+'"><input type="text" data-k="notes" value="'+esc(r.notes)+'"></td><td><button class="lnk del" data-rdel="'+r.id+'" data-reg="'+reg+'"'+(reg==="actions"?' data-del="'+r.id+'"':"")+' aria-label="Delete">Delete</button></td></tr>'});
  if(!list.length)h+='<tr><td colspan="'+(cols.length+2)+'" class="empty">'+(all.length?"Nothing matches the filters.":({actions:"No actions yet. Use + Add action for decisions, approvals and follow-ups.",docs:"No documents yet. Add them one by one, or press Add the standard documents to create the usual URS to PQ set.",risks:"No risks or issues yet. Score each one 1 to 5 for likelihood and impact; 15 or more is high.",changes:"No change controls yet. Link each one to the phase it must be approved before.",punch:"No punch items. Category A items block the next phase; B and C can follow.",log:"Nothing logged yet. Write down what happened, problems found and what was agreed, so nothing is forgotten. Give it a follow-up date to be reminded."})[reg])+'</td></tr>';
  h+='</tbody></table><datalist id="dlTeam">'+(S.teams||[]).map(function(c){return '<option value="'+esc(c)+'">'}).join("")+'</datalist></div></div>';
  $("#main").innerHTML=h;
  if(st.hl){var row=$('tr[data-r="'+st.hl+'"]');if(row){row.scrollIntoView({block:"center"});var fi=row.querySelector('[data-k="'+d.titleKey+'"]')||row.querySelector("input,select");if(fi)fi.focus({preventScroll:true})}var was=st.hl;clearTimeout(PR._hlT);PR._hlT=setTimeout(function(){if(st.hl===was)st.hl=null},800)}};
PR.setRecField=function(P,reg,r,k,v){var c=null;LINK.concat(R[reg].cols).forEach(function(x){if(x.k===k)c=x});if(k==="notes"){r.notes=v;return true}if(!c||c.calc)return false;
  if(c.t==="date"){if(v!==""&&PR.fromIso(v)==null)return false;r[k]=PR.fromIso(v);return true}
  if(c.t==="num"){var n=v===""?null:Math.round(+v);if(n!=null&&(isNaN(n)))return false;if(n!=null)n=Math.max(c.min,Math.min(c.max,n));r[k]=n;return true}
  r[k]=v;return true};
PR.findRec=function(P,reg,id){var l=PR.list(P,reg);for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i]};
})();
