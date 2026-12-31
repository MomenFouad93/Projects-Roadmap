/* Project Roadmap Docs: import a project plan made in any Excel layout, and export a plain plan that other people can edit and send back.
   It finds the task table on each sheet (task, start, finish, duration, owner, % done, status, WBS / outline level, phase, project, machine),
   works out the outline (WBS numbers, outline level, indent, bold group rows, rows without dates followed by dated rows),
   sizes each project (small / large / very large), can split a very large one into one project per top group,
   and shows what it understood before anything is changed. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,esc=PR.esc,num=PR.num,I=PR.planImport={};

/* ---------- column names it recognises (English, Arabic, French, Chinese) ---------- */
var F={
  name:["task name","task","name","activity name","activity","description","task description","deliverable","work item","milestone","title","item description","step","action","مهمة","المهمة","النشاط","البند","الوصف","اسم المهمة","任务名称","任务","名称","工作内容","工作","事项","活动","tâche","activité","nom"],
  start:["start","start date","planned start","baseline start","begin","begin date","from","start time","scheduled start","early start","بداية","البداية","تاريخ البداية","من","开始","开始时间","开始日期","计划开始","début","date de début"],
  end:["finish","finish date","end","end date","planned finish","baseline finish","due","due date","to","target date","completion date","deadline","scheduled finish","early finish","date","planned date","plan date","date planned","test date","日期","计划日期","التاريخ","date prévue","نهاية","النهاية","تاريخ النهاية","تاريخ الانتهاء","إلى","الى","完成","完成时间","完成日期","结束","结束时间","结束日期","截止日期","计划完成","fin","date de fin","échéance"],
  dur:["duration","days","dur","duration (days)","work days","length","المدة","مدة","工期","持续时间","天数","durée"],
  pct:["% complete","percent complete","% done","progress","complete","completion","%","done %","pct","نسبة","نسبة الإنجاز","الإنجاز","完成百分比","进度","完成率","avancement","% achevé","完成%","完成比例","% complete (actual)"],
  owner:["owner","responsible","resource names","resources","resource","assigned to","assignee","lead","pic","who","responsible person","by","contractor","vendor","supplier","company","执行单位","承包商","施工单位","المقاول","المورد","المسؤول","مسؤول","المنفذ","负责人","责任人","执行人","responsable"],
  status:["status","state","task status","activity status","result","outcome","pass/fail","结果","النتيجة","résultat","完成情况","完成状态","进展情况","الحالة","状态","statut"],
  wbs:["wbs","wbs code","outline number","task id","activity id","unique id","id","no","no.","#","code","ref","رقم","م","编号","序号","n°"],
  level:["outline level","level","lvl","indent","المستوى","层级","大纲级别","niveau"],
  phase:["phase","stage","workstream","work package","category","group","milestone group","المرحلة","مرحلة","阶段","类别","工作包","étape"],
  project:["project","project name","program","programme","المشروع","اسم المشروع","项目","项目名称","projet"],
  item:["machine","equipment","asset","line","system","unit","المعدة","الماكينة","ماكينة","الخط","设备","机器","产线","équipement","machine name","equipment name"],
  pred:["predecessors","predecessor","depends on","dependency","dependencies","السابق","前置任务","紧前任务","prédécesseurs"],
  notes:["notes","comments","comment","remarks","remark","ملاحظات","备注","说明","commentaires"],
  cost:["budget","cost","amount","value","التكلفة","الميزانية","预算","成本","费用","coût"],
  type:["type","row type","record type","النوع","类型"],
  size:["size","project size","حجم المشروع","规模","项目规模"]};
var norm=function(s){return String(s==null?"":s).replace(/[\u00a0\s]+/g," ").replace(/[:*]+$/,"").trim().toLowerCase()};
function fieldOf(h){h=norm(h);if(!h||h.length>40)return null;
  for(var k in F)if(F[k].indexOf(h)>=0)return k;
  /* not a task name, even with "task" or "activity" in it (MS Project "Task Mode", Primavera "Activity ID") */
  if(/(\bmode\b|\btype\b|calendar|constraint|\bid\b|\bcode\b|\bcount\b|\bcost\b|\bslack\b|\bfloat\b|\bbaseline\b(?! (start|finish)))/.test(h))return /(\bid\b|\bcode\b)/.test(h)?"wbs":null;
  /* loose: "planned start date", "start (planned)", "actual finish" */
  if(/status|状态|情况|الحالة/.test(h))return "status";if(/(%|percent|progress|进度|完成率|نسبة)/.test(h))return "pct";if(/(duration|工期|المدة)/.test(h))return "dur";
  if(/(owner|responsib|resource|contractor|vendor|负责人|责任|承包|المسؤول)/.test(h))return "owner";
  if(/(^|\W)(start|begin|开始|بداية)/.test(h))return "start";if(/(finish|end\b|due|deadline|完成|结束|截止|نهاية|انتهاء)/.test(h))return "end";
  if(/^(planned |plan |target )?date\b|日期$/.test(h))return "end";
  if(/(task|activity|description|deliverable|任务|事项|مهمة)/.test(h))return "name";return null}
var ACTUAL=/actual|实际|فعلي/i,GEN=/^(date|日期|التاريخ)$/;

/* ---------- values ---------- */
var MONS={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12,dece:12,"déce":12,janv:1,"févr":2,fevr:2,mars:3,avr:4,mai:5,juin:6,juil:7,"août":8,aout:8,"déc":12};
function mk(y,m,d){if(y<100)y+=2000;if(y<1990||y>2100)return null;var t=Date.UTC(y,m-1,d),x=new Date(t);return (x.getUTCMonth()===m-1&&x.getUTCDate()===d)?Math.round(t/864e5):null}
/* order: "dmy" or "mdy" for 03/04/2026 style dates (decided per column) */
function dg(v){return typeof v==="string"?v.replace(/[\u0660-\u0669]/g,function(d){return d.charCodeAt(0)-1632}).replace(/[\u06f0-\u06f9]/g,function(d){return d.charCodeAt(0)-1776}).replace(/\u066a/g,"%").replace(/\u066b/g,"."):v}
function monOf(w){w=String(w||"").toLowerCase().replace(/\.$/,"");return MONS[w]!=null?MONS[w]:MONS[w.slice(0,4)]!=null?MONS[w.slice(0,4)]:MONS[w.slice(0,3)]!=null?MONS[w.slice(0,3)]:null}
function toDay(v,order){
  if(v===""||v==null)return null;v=dg(v);
  if(typeof v==="number"){if(v>20000&&v<80000)return Math.floor(v)-25569;return null}
  var s=String(v).trim().replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+/i,"").replace(/^(周|星期)[一二三四五六日天]\s*/,"").replace(/\s+\d{1,2}:\d{2}(:\d{2})?(\s*[ap]m)?$/i,"").replace(/T\d{2}:\d{2}.*$/,"").replace(/\s*(\*|\bA)$/,"").trim(),m;
  if((m=/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/.exec(s)))return mk(+m[1],+m[2],+m[3]);
  if((m=/^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})$/.exec(s)))return mk(+m[1],+m[2],+m[3]);
  if((m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/.exec(s))){var a=+m[1],b=+m[2],y=+m[3];if(order==="mdy"||(a<=12&&b>12))return mk(y,a,b);return mk(y,b,a)}
  if((m=/^(\d{1,2})(?:st|nd|rd|th|er)?[\s\-.\/]*([a-zéûè]{3,9})\.?[\s\-.\/,]*(\d{2,4})$/i.exec(s))&&monOf(m[2])!=null)return mk(+m[3],monOf(m[2]),+m[1]);
  if((m=/^([a-zéûè]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{2,4})$/i.exec(s))&&monOf(m[1])!=null)return mk(+m[3],monOf(m[1]),+m[2]);
  return null}
function looksDate(v){return toDay(v)!=null}
/* which way round are 03/04/2026 dates in this column? a first part over 12 means day first, a second part over 12 means month first */
function orderOf(vals){var d=0,mm=0;vals.forEach(function(v){v=dg(v);var m=typeof v==="string"&&/^(?:\D*\s)?(\d{1,2})[\/.\-](\d{1,2})[\/.\-]\d{2,4}/.exec(v.trim());if(!m)return;if(+m[1]>12)d++;if(+m[2]>12)mm++});return mm>d?"mdy":d>0?"dmy":"?"}
function toDur(v){if(v===""||v==null)return null;v=dg(v);if(typeof v==="number")return v>=0&&v<5000?v:null;var s=String(v).trim().toLowerCase().replace(",","."),m=/^(\d+(?:\.\d+)?)\s*(d|day|days|天|日|يوم|أيام|j|jours?|w|wk|wks|week|weeks|周|星期|أسبوع|mo|mon|mons|month|months|月|شهر|أشهر|h|hr|hrs|hours?|小时|ساعة|e?days?\??)?\??$/.exec(s);
  if(!m)return null;var n=+m[1],u=m[2]||"d";if(/^(w|wk|wks|week|weeks|周|星期|أسبوع)$/.test(u))n*=7;else if(/^(mo|mon|mons|month|months|月|شهر|أشهر)$/.test(u))n*=30;else if(/^(h|hr|hrs|hour|hours|小时|ساعة)$/.test(u))n=Math.ceil(n/8);return n}
function toPct(v){if(v===""||v==null)return null;v=dg(v);if(typeof v==="number"){if(v>=0&&v<=1&&!Number.isInteger(v))return Math.round(v*100);if(v===1)return null;return v>=0&&v<=100?Math.round(v):null}
  var m=/^(\d+(?:\.\d+)?)\s*%?$/.exec(String(v).trim());if(!m)return null;var n=+m[1];return n<=100?Math.round(n):null}
var STAT=[[/(not started|open|planned|to do|todo|new|pending|لم يبدأ|مخطط|未开始|计划|待办|à faire)/i,"Not started"],[/^(done|complete|completed|closed|finished|ok|pass|passed|accepted|yes|✓|✔|منتهي|تم|مكتمل|已完成|完成|关闭|terminé)$/i,"Done"],[/(progress|ongoing|started|wip|active|running|جاري|قيد|进行中|执行中|en cours)/i,"In progress"],
  [/(delay|late|overdue|behind|متأخر|延期|延迟|逾期|en retard)/i,"Delayed"],[/(hold|pause|paused|blocked|stopped|suspend|معلق|متوقف|暂停|挂起|搁置|en attente)/i,"On hold"],
  [/^(n\/a|na|not applicable|cancel|cancelled|canceled|ملغي|取消|不适用)$/i,"N/A"]];
function toStatus(v,pct){var s=String(v==null?"":v).trim();for(var i=0;i<STAT.length;i++)if(s&&STAT[i][0].test(s))return STAT[i][1];if(pct===100)return "Done";if(pct>0)return "In progress";if(pct===0)return "Not started";return ""}
var str=function(v){return v==null?"":String(v).replace(/\s+$/,"")};

/* ---------- 1. find the task table on a sheet ---------- */
/* hidden columns are left out; a value merged down over several rows (Project, Phase, Machine) counts for each of those rows */
function prep(rows){if(rows.$prep)return rows;var hc=rows.$hc||{},R=Object.keys(rows);
  if(Object.keys(hc).length)R.forEach(function(r){var c=rows[r];Object.keys(c).forEach(function(k){if(hc[k])delete c[k]})});
  (rows.$m||[]).forEach(function(m){if(m.r2<=m.r1)return;var v=rows[m.r1]&&rows[m.r1][m.c1];if(v==null||v==="")return;for(var r=m.r1+1;r<=m.r2;r++){rows[r]=rows[r]||{};if(rows[r][m.c1]==null)rows[r][m.c1]=v}});
  try{Object.defineProperty(rows,"$prep",{value:true,enumerable:false})}catch(e){}return rows}
var FOOT=/^(sub-?totals?|totals?|grand total|legend|key|approved by|prepared by|checked by|reviewed by|signatures?|signed|signature and date|rev(ision)?\.?|الإجمالي|الاجمالي|المجموع|合计|总计|小计|图例|批准|批准人|编制|编制人|审核人|签字|签名)(\s*[:：].*)?$/i;
function rowsOf(rows){return Object.keys(rows).map(Number).sort(function(a,b){return a-b})}
function findHeader(rows){
  var R=rowsOf(rows),best=null;
  for(var i=0;i<Math.min(R.length,40);i++){var r=R[i],cells=rows[r],map={},score=0,used={};
    Object.keys(cells).forEach(function(c){var v=cells[c];if(typeof v!=="string")return;var f=fieldOf(v);if(!f)return;
      if(map[f]!=null){if((f==="start"||f==="end")&&ACTUAL.test(String(cells[map[f]]))&&!ACTUAL.test(v)){map[f]=+c}else if(f==="end"&&GEN.test(norm(cells[map[f]]))&&!GEN.test(norm(v))){map[f]=+c}return}
      if((f==="start"||f==="end")&&ACTUAL.test(v)){map["a"+f]=+c;return}
      map[f]=+c;score++});
    /* a "name" column is needed; take the widest text column if the header did not say which one */
    var ok=(map.name!=null||map.item!=null)&&(map.start!=null||map.end!=null||map.dur!=null);
    if(!ok&&score>=2&&(map.start!=null||map.end!=null)){var tc=textCol(rows,R,r,map);if(tc!=null){map.name=tc;ok=true}}
    if(ok&&(!best||score>best.score))best={row:r,map:map,score:score}}
  return best}
function textCol(rows,R,hr,map){var cnt={},taken={};Object.keys(map).forEach(function(k){taken[map[k]]=1});
  R.forEach(function(r){if(r<=hr||r>hr+60)return;var c=rows[r];Object.keys(c).forEach(function(k){if(!taken[k]&&typeof c[k]==="string"&&c[k].length>2&&!looksDate(c[k]))cnt[k]=(cnt[k]||0)+c[k].length})});
  var k=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]})[0];return k==null?null:+k}
/* a timeline grid: a header row with many date (or month) columns and marks in the cells */
function findGrid(rows){
  var R=rowsOf(rows),M=rows.$m||[],fm=rows.$f||{};
  for(var i=0;i<Math.min(R.length,25);i++){var r=R[i],cells=rows[r],dc=[];
    Object.keys(cells).forEach(function(c){var d=gridDate(cells[c]);if(d==null)return;
      /* a month merged over several columns (weeks under it): share the month out */
      var mg=M.filter(function(m){return m.r1===r&&m.c1===+c&&m.c2>m.c1})[0],x=PR.dt(d);
      if(mg&&x.getUTCDate()===1){var n=mg.c2-mg.c1+1,dm=new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)).getUTCDate();for(var j=0;j<n;j++)dc.push({c:mg.c1+j,d:d+Math.round(j*dm/n),w:Math.round((j+1)*dm/n)-Math.round(j*dm/n)})}
      else dc.push({c:+c,d:d})});
    if(dc.length>=6){dc.sort(function(a,b){return a.c-b.c});var first=dc[0].c,tc=null,hr=r;
      /* week labels (W1, 第1周) in the row under the months */
      var nx=rows[R[i+1]];if(nx&&dc.filter(function(x){return typeof nx[x.c]==="string"&&/^(第?\s*\d+\s*周|w(ee)?k?\s*\d+|s\d+|أسبوع\s*\d+)$/i.test(nx[x.c].trim())}).length>=dc.length/2)hr=R[i+1];
      /* the task column: the text column left of the dates with the most text */
      var cnt={};R.forEach(function(x){if(x<=hr)return;var cc=rows[x];Object.keys(cc).forEach(function(k){if(+k<first&&typeof cc[k]==="string"&&cc[k].trim()&&!looksDate(cc[k]))cnt[k]=(cnt[k]||0)+cc[k].length})});
      var oth={};Object.keys(cells).forEach(function(c){if(+c<first&&typeof cells[c]==="string"){var f=fieldOf(cells[c]);if(f)oth[f]=+c}});
      tc=oth.name!=null?oth.name:Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]})[0];if(tc==null)continue;delete oth.name;
      var step=dc.length>1?Math.max(1,Math.round((dc[dc.length-1].d-dc[0].d)/(dc.length-1))):7;
      dc.forEach(function(x,k){if(!x.w)x.w=dc[k+1]&&dc[k+1].d>x.d?dc[k+1].d-x.d:step});
      return {row:hr,hrow:r,name:+tc,dates:dc,step:step,oth:oth}}}
  return null}
function gridDate(v){if(typeof v==="number"&&v>36000&&v<60000)return Math.floor(v)-25569;if(typeof v!=="string")return null;var s=v.trim();
  var d=toDay(s);if(d!=null)return d;var m=/^([a-z]{3})[a-z]*[\s\-'’]*(\d{2,4})$/i.exec(s);if(m&&MONS[m[1].toLowerCase()]){var y=+m[2];if(y<100)y+=2000;return mk(y,MONS[m[1].toLowerCase()],1)}
  m=/^(\d{4})\s*年\s*(\d{1,2})\s*月$/.exec(s);if(m)return mk(+m[1],+m[2],1);return null}

/* ---------- 2. read the rows into tasks with an outline level ---------- */
function readTable(name,rows,h,warn,force){
  var R=rowsOf(rows),M=h.map,fm=rows.$f||{},out=[];
  var col=function(k){return M[k]};
  var ordS=orderOf(R.filter(function(r){return r>h.row}).map(function(r){return rows[r][M.start]})),ordE=orderOf(R.filter(function(r){return r>h.row}).map(function(r){return rows[r][M.end]}));
  var ord=force||(ordS!=="?"?ordS:ordE!=="?"?ordE:"dmy"),w0=warn.length;
  if(!force&&ordS==="?"&&ordE==="?"&&R.some(function(r){var v=rows[r][M.start];return typeof v==="string"&&/^\D*\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}/.test(v)}))warn.push(name+": dates like 03/04/2026 were read day first (3 April). Check them in the preview.");
  var pv=R.filter(function(r){return r>h.row&&typeof rows[r][M.pct]==="number"}).map(function(r){return rows[r][M.pct]}),frac=pv.length>0&&pv.every(function(v){return v>=0&&v<=1});
  var blank=0,foot=0;
  R.forEach(function(r){if(r<=h.row)return;var c=rows[r],g=function(k){var x=M[k];return x==null||c[x]==null?"":c[x]};
    var nm=str(g("name")).replace(/^\s+/,"");var lead=(String(g("name")).match(/^\s*/)||[""])[0].length;
    var it=str(g("item")).trim();if(!nm&&it)nm=it;
    if(!nm){if(Object.keys(c).length===0)return;blank++;if(blank>30)return;return}blank=0;
    if(nm===str(rows[h.row][M.name]).trim())return;
    /* footer lines (Total, legend, Approved by …) are left out, but only when they carry no dates */
    var noDate=toDay(g("start"),ord)==null&&toDay(g("end"),ord)==null;
    if(noDate&&(FOOT.test(nm.trim())||/^[◆◇●○■□▲△★☆►▶•✓✔]\s*[=:]/.test(nm)||/[=:]\s*(milestone|critical|baseline|actual)\b/i.test(nm)||Object.keys(c).some(function(k){return typeof c[k]==="string"&&/^(approved|prepared|checked|reviewed|signed) by\s*:?$/i.test(c[k].trim())}))){foot++;return}
    var s=toDay(g("start"),ord),e=toDay(g("end"),ord),du=toDur(g("dur")),pc=frac&&typeof g("pct")==="number"?Math.round(g("pct")*100):toPct(g("pct"));
    if(s==null&&M.astart!=null)s=toDay(c[M.astart],ord);if(e==null&&M.aend!=null)e=toDay(c[M.aend],ord);
    var bad=[];if(g("start")!==""&&s==null)bad.push("start");if(g("end")!==""&&e==null)bad.push("finish");
    if(bad.length)warn.push(name+" row "+r+': the '+bad.join(" and ")+' of "'+nm+'" is not a date I can read.');
    if(s!=null&&e==null&&du!=null)e=s+Math.max(0,Math.round(du)-1);
    if(e!=null&&s==null&&du!=null)s=e-Math.max(0,Math.round(du)-1);
    if(s!=null&&e==null)e=s;if(e!=null&&s==null)s=e;
    if(s!=null&&e!=null&&e<s){var t=s;s=e;e=t;warn.push(name+" row "+r+': start and finish of "'+nm+'" were the wrong way round, so they were swapped.')}
    var lv=null,w=str(g("wbs")).trim(),f=fm[r]&&fm[r][M.name];
    if(M.level!=null&&num(+g("level"))&&g("level")!=="")lv=+g("level");
    else if(w&&/^\d+(\.\d+)*\.?$/.test(w))lv=w.replace(/\.$/,"").replace(/(\.0+)+$/,"").split(".").length;
    if(M.wbs!=null&&!w)nm=nm.replace(/^[A-Z0-9_\-]+(\.[A-Z0-9_\-]+)+\s+/,"");
    out.push({row:r,name:nm.trim(),wbs:w,lv:lv,indent:f?f.i:0,bold:f?f.b:false,lead:lead,s:s,e:e,dur:du,pct:pc,status:toStatus(g("status"),pc),
      bad:bad.length>0,noid:M.wbs!=null&&!w,size:str(g("size")).trim(),owner:str(g("owner")).trim(),phase:str(g("phase")).trim(),project:str(g("project")).trim(),item:it,notes:str(g("notes")).trim(),cost:g("cost"),pred:str(g("pred")).trim(),type:str(g("type")).trim().toLowerCase()})});
  if(foot)warn.push(name+": "+foot+" footer row"+(foot>1?"s":"")+" (total, legend, approval) left out.");
  /* a plain running number (1, 2, 3 …) is not an outline */
  if(M.level==null&&out.length>3&&out.every(function(t){return t.lv==null||t.lv===1})&&out.some(function(t){return t.lv===1})){var seq=out.filter(function(t){return /^\d+$/.test(t.wbs)}).map(function(t){return +t.wbs}),inc=seq.every(function(v,i){return i===0||v===seq[i-1]+1});if(inc)out.forEach(function(t){t.lv=null})}
  /* the same dates read the other way round (02/03 as 3 February) give fewer finish-before-start rows: use that */
  if(!force&&ordS==="?"&&ordE==="?"&&M.start!=null&&M.end!=null){var sw=function(o){var n=0;R.forEach(function(r){if(r<=h.row)return;var a=toDay(rows[r][M.start],o),b=toDay(rows[r][M.end],o);if(a!=null&&b!=null&&b<a)n++});return n},dm=sw("dmy"),md=sw("mdy");
    if(md<dm){warn.splice(w0-1<0?0:w0,warn.length);for(var q=warn.length-1;q>=0;q--)if(warn[q].indexOf(name+": dates like")===0)warn.splice(q,1);warn.push(name+": dates like 03/04/2026 were read month first (March 4), because read day first many tasks would finish before they start.");return readTable(name,rows,h,warn,"mdy")}}
  /* rows at the end with no dates, status or owner are notes, not tasks */
  var cut=0;while(out.length&&out[out.length-1].s==null&&out[out.length-1].e==null&&!out[out.length-1].status&&!out[out.length-1].owner&&out[out.length-1].pct==null&&out[out.length-1].dur==null&&!out[out.length-1].bad){out.pop();cut++}
  if(cut)warn.push(name+": "+cut+" row"+(cut>1?"s":"")+" at the end without dates, owner or status were left out.");
  outline(out);return out}
function readGrid(name,rows,g,warn){
  var R=rowsOf(rows),out=[];
  var fm=rows.$f||{},txt=function(c,d){var v=c[d.c];return v!=null&&String(v).trim()!==""&&String(v).trim()!=="0"},data=R.filter(function(r){return r>g.row&&str(rows[r][g.name]).trim()});
  var useFill=!data.some(function(r){return g.dates.some(function(d){return txt(rows[r],d)})}),col=function(r,c){return fm[r]&&fm[r][c]&&fm[r][c].fill||""};
  /* shading colours (weekend columns, zebra rows) are not marks: a colour on most rows of a column, or on the task name itself */
  var shade={};if(useFill){data.forEach(function(r){var z=col(r,g.name);if(z)shade[z]=1});g.dates.forEach(function(d){var cnt={};data.forEach(function(r){var k=col(r,d.c);if(k)cnt[k]=(cnt[k]||0)+1});Object.keys(cnt).forEach(function(k){if(data.length>=4&&cnt[k]>=data.length*0.6)shade[k]=1})})}
  var fl=function(r,c){var k=col(r,c);return !!k&&!shade[k]},shadedCol={};
  R.forEach(function(r){if(r<=g.row)return;var c=rows[r],nm=str(c[g.name]).trim();if(!nm||(FOOT.test(nm)&&!g.dates.some(function(d){return txt(c,d)})))return;var zebra=false;
    var on=g.dates.filter(function(d){return txt(c,d)||(useFill&&!zebra&&!shadedCol[d.c]&&fl(r,d.c))});
    var s=on.length?on[0].d:null,e=on.length?on[on.length-1].d+on[on.length-1].w-1:null,lead=(String(c[g.name]).match(/^\s*/)||[""])[0].length,f=rows.$f&&rows.$f[r]&&rows.$f[r][g.name];
    var o=function(k){var x=g.oth[k];return x==null||c[x]==null?"":String(c[x]).trim()};
    out.push({row:r,name:nm,wbs:"",lv:null,indent:f?f.i:0,bold:f?f.b:false,lead:lead,s:s,e:e,dur:null,pct:toPct(o("pct")),status:toStatus(o("status"),toPct(o("pct"))),owner:o("owner"),phase:o("phase"),project:o("project"),item:o("item"),notes:o("notes"),cost:"",pred:"",type:""})});
  warn.push(name+": read as a timeline grid (marks or coloured cells under date columns). Start and finish come from the first and last marked column.");
  outline(out);return out}
/* outline: WBS / outline level when there; otherwise indent, leading spaces, bold rows and rows without dates that head dated rows */
function outline(T){
  if(!T.length)return;
  var hasLv=T.some(function(t){return t.lv!=null});
  if(hasLv){var mn=Math.min.apply(null,T.filter(function(t){return t.lv!=null}).map(function(t){return t.lv}));T.forEach(function(t){t.lv=t.lv==null?mn:t.lv-mn+1})}
  else if(T.some(function(t){return t.indent>0||t.lead>0})){var key=function(t){return t.indent*4+t.lead},ks=T.map(key).filter(function(v,i,a){return a.indexOf(v)===i}).sort(function(a,b){return a-b});T.forEach(function(t){t.lv=ks.indexOf(key(t))+1})}
  else{/* a row is a group if it has no dates and the next row has dates, or it is bold and the rows under it are not */
    var cur=0;T.forEach(function(t,i){var nx=T[i+1],nd=t.s==null&&t.e==null&&!t.bad,bare=!t.owner&&!t.status&&t.pct==null&&t.dur==null;
      /* a row without dates heads the rows under it only when it carries nothing of its own and at least two dated rows follow (or it is bold) */
      var run=0;for(var j=i+1;j<T.length&&(T[j].s!=null||T[j].e!=null||T[j].bad);j++)run++;
      var band=t.noid&&!t.status&&nx&&!nx.noid&&T.filter(function(x){return !x.noid}).length>=T.length/2;if(band){t.lv=1;cur=1;return}
      var grp=(nd&&bare&&nx&&(nx.s!=null||nx.e!=null)&&(run>=2||t.bold||/[:：]$/.test(t.name)))||(t.bold&&nx&&!nx.bold&&bare);
      if(grp){t.lv=1;cur=1}else t.lv=cur?2:1})}
  /* groups: a row followed by deeper rows */
  T.forEach(function(t,i){var nx=T[i+1];t.group=!!(nx&&nx.lv>t.lv)});
  /* path of group names above each row */
  var stack=[];T.forEach(function(t){while(stack.length&&stack[stack.length-1].lv>=t.lv)stack.pop();t.path=stack.map(function(x){return x.name});if(t.group)stack.push(t)});
  /* a group without its own dates spans its rows */
  for(var i=T.length-1;i>=0;i--){var t=T[i];if(!t.group)continue;var kids=[];for(var j=i+1;j<T.length&&T[j].lv>t.lv;j++)kids.push(T[j]);
    var ss=kids.map(function(k){return k.s}).filter(num),ee=kids.map(function(k){return k.e}).filter(num);if(t.s==null&&ss.length)t.s=Math.min.apply(null,ss);if(t.e==null&&ee.length)t.e=Math.max.apply(null,ee)}}

/* ---------- 3. projects from the tasks ---------- */
var SIZE={small:"Small project",large:"Large project",xl:"Very large project"};
I.SIZE=SIZE;
function sizeOf(c){var leaves=c.tasks.filter(function(t){return !t.group}).length,ss=c.tasks.map(function(t){return t.s}).filter(num),ee=c.tasks.map(function(t){return t.e}).filter(num);
  var D=ss.length&&ee.length?Math.max.apply(null,ee)-Math.min.apply(null,ss)+1:0,tops=topGroups(c).length,why;
  if(leaves>120||D>540||(tops>=3&&leaves>60&&D>270)){why=leaves+" tasks over "+months(D)+(tops>=3?", "+tops+" top groups":"");return {size:"xl",why:why,days:D,leaves:leaves,tops:tops}}
  var mach={};c.tasks.forEach(function(t){if(t.item)mach[t.item]=1});
  if(leaves<=15&&D<=120&&Object.keys(mach).length<2){return {size:"small",why:leaves+" tasks over "+months(D),days:D,leaves:leaves,tops:tops}}
  return {size:"large",why:leaves+" tasks over "+months(D),days:D,leaves:leaves,tops:tops}}
function months(d){if(!d)return "no dates";if(d<45)return d+" days";return (Math.round(d/30.4*10)/10)+" months"}
function topGroups(c){var mn=Math.min.apply(null,c.tasks.map(function(t){return t.lv}));return c.tasks.filter(function(t){return t.lv===mn&&t.group})}
/* candidates: by Project column, else one per sheet; a single top row that heads everything is the project's own name */
function candidates(file,sheets){
  var list=[];
  sheets.forEach(function(sh){if(!sh.tasks.length)return;
    var byP={};sh.tasks.forEach(function(t){var k=t.project||"";(byP[k]=byP[k]||[]).push(t)});
    Object.keys(byP).forEach(function(k){var ts=byP[k],nm=k;
      if(!nm){var mn=Math.min.apply(null,ts.map(function(t){return t.lv})),tops=ts.filter(function(t){return t.lv===mn});
        if(tops.length===1&&tops[0].group&&ts.length>2){nm=tops[0].name;ts=ts.slice(ts.indexOf(tops[0])+1);ts.forEach(function(t){t.path=t.path.slice(1)});var m2=Math.min.apply(null,ts.map(function(t){return t.lv}));ts.forEach(function(t){t.lv-=m2-1})}
        else nm=sheets.length>1?sh.title||sh.name:(sh.title||file.replace(/\.[a-z0-9]+$/i,""))}
      list.push({name:nm,sheet:sh.name,tasks:ts})})});
  var SZ={"small project":"small","small":"small","large project":"large","large":"large","very large project":"xl","very large":"xl","xl":"xl"};
  list.forEach(function(c){var z=sizeOf(c),given=c.tasks.map(function(t){return SZ[String(t.size||"").toLowerCase()]}).filter(Boolean);if(given.length&&given.every(function(x){return x===given[0]})){z.size=given[0];z.why="the Size column of the plan"}c.size=z.size;c.why=z.why;c.meta=z;c.split=z.size==="xl"&&z.tops>=2;c.on=true});
  return list}
/* sheet title: a lone text cell above the header ("Line 4 upgrade - master schedule") */
function titleOf(rows,hr){var R=rowsOf(rows),best="",bs=-1;for(var i=0;i<R.length&&R[i]<hr;i++){var c=rows[R[i]],ks=Object.keys(c);if(ks.length>2)continue;var v=c[ks[0]];if(typeof v!=="string")continue;v=v.trim();
    if(v.length<=3||fieldOf(v)||/^(rev(ision)?|date|prepared|approved|printed|page|doc(ument)? no)\b/i.test(v)||/^[\d\s\/.\-:]+$/.test(v))continue;
    var sc=(/(plan|schedule|programme|program|project|roadmap|timeline|gantt|shutdown|master|计划|进度|甘特|项目|خطة|جدول|مشروع|planning|calendrier)/i.test(v)?100:0)+Math.min(v.length,60)-(/(s\.?a\.?e\.?|ltd|inc\.?|llc|gmbh|company|co\.|industries|有限公司|شركة)/i.test(v)?50:0);
    if(sc>bs){bs=sc;best=v}}return best.slice(0,80)}

I.analyse=function(fileName,sh){
  var warn=[],sheets=[];
  Object.keys(sh).forEach(function(k){var rows=sh[k];if(/^(lists?|settings|instructions?|help|readme|read me|lookup)$/i.test(k)||rows.$hidden)return;prep(rows);
    var h=findHeader(rows),tasks=null,title="",kn=rows.$name||k;
    if(h){tasks=readTable(kn,rows,h,warn);title=titleOf(rows,h.row);h.cols=Object.keys(h.map).reduce(function(o,f){o[f]=rows[h.row][h.map[f]];return o},{})}
    else{var g=findGrid(rows);if(g){tasks=readGrid(kn,rows,g,warn);title=titleOf(rows,g.row);h={row:g.row,grid:1,map:{name:g.name},cols:{name:rows[g.hrow][g.name]}};Object.keys(g.oth).forEach(function(k){h.cols[k]=rows[g.hrow][g.oth[k]]})}}
    if(tasks&&tasks.length)sheets.push({name:rows.$name||k,tasks:tasks,head:h,title:title,headers:rows[h.row]})});
  var c=candidates(fileName,sheets);
  /* names from the file (sheets, tasks, owners) are shown as written, also in Chinese mode */
  var K=PR.i18n&&PR.i18n.keep;if(K){var add=function(v){v=String(v||"").replace(/\s+/g," ").trim();if(v&&v.length<160)K.add(v)};add(fileName);sheets.forEach(function(s){add(s.name);add(s.title);s.tasks.forEach(function(t){add(t.name);add(t.owner);add(t.phase);add(t.item);add(t.project)})});c.forEach(function(x){add(x.name)})}
  return {file:fileName,sheets:sheets,cands:c,warn:warn}};
/* is this workbook a plan (and not a document)? used when a file is dropped */
I.isPlan=function(sh){try{var a=I.analyse("x",sh);return a.cands.some(function(c){return c.tasks.filter(function(t){return t.s!=null}).length>=3})}catch(e){return false}};

/* ---------- 4. turn a candidate into Roadmap projects ---------- */
function stageFor(n){n=n.toLowerCase();var L=PR.LIB;for(var i=0;i<L.length;i++){var a=L[i].name.toLowerCase(),b=L[i].short.toLowerCase();if(n===a||n===b||n.indexOf(a)>=0||(b.length>2&&new RegExp("\\b"+b.replace(/[^a-z0-9]/g,"\\$&")+"\\b").test(n)))return L[i].stage}
  if(/(procure|purchas|vendor|tender|quotation|order|po\b|urs|design|fat\b|ship|采购|供应商|设计)/.test(n))return "Procurement";
  if(/(install|site|civil|utilit|commission|sat\b|mechanical|electrical|安装|调试|现场)/.test(n))return "Site";
  if(/(qualif|valid|iq\b|oq\b|pq\b|cqv|release|验证|确认)/.test(n))return "Qualification";return "Other"}
function shortOf(n){var m=/\(([A-Za-z]{2,6})\)/.exec(n);if(m)return m[1];if(n.length<=14)return n;var w=n.replace(/[^\w\u4e00-\u9fa5 .\-]/g," ").trim();return w.length<=14?w:w.split(/\s+/).map(function(x){return x.length>8?x.slice(0,6):x}).slice(0,2).join(" ")}
function cellFrom(ts){var p=PR.blankPh(),ss=ts.map(function(t){return t.s}).filter(num),ee=ts.map(function(t){return t.e}).filter(num);
  if(ss.length)p.s=Math.min.apply(null,ss);if(ee.length)p.e=Math.max.apply(null,ee);
  var st=ts.map(function(t){return t.status}).filter(Boolean),pc=ts.map(function(t){return t.pct}).filter(num);
  if(st.length&&st.every(function(x){return x==="Done"}))p.status="Done";else if(st.indexOf("Delayed")>=0)p.status="Delayed";else if(st.indexOf("On hold")>=0&&st.every(function(x){return x==="On hold"||x==="Done"}))p.status="On hold";else if(st.some(function(x){return x==="In progress"||x==="Done"}))p.status="In progress";else if(st.length)p.status=st[0];
  if(pc.length){var w=0,tot=0;ts.forEach(function(t){if(num(t.pct)){var d=num(t.s)&&num(t.e)?t.e-t.s+1:1;w+=d;tot+=d*t.pct}});p.pct=w?Math.round(tot/w):null}
  var ow=[];ts.forEach(function(t){if(t.owner&&ow.indexOf(t.owner)<0)ow.push(t.owner)});p.exec=ow.slice(0,3).join(", ");
  if(ts.length===1&&ts[0].notes)p.notes=ts[0].notes;else if(ts.length>1)p.notes=ts.map(function(t){return t.name+(num(t.s)?" ("+PR.fmtEn(t.s)+(num(t.e)&&t.e!==t.s?" – "+PR.fmtEn(t.e):"")+")":"")}).join("; ").slice(0,500);return p}
/* one Roadmap project from a list of tasks */
function build(name,ts,size,fileName){
  var P=PR.newProject(name,[]);P.kind=size==="small"?"small":"";P.size=size;P.phases=[];P.items=[];P.updated=TODAY;
  P.notes="Imported from "+fileName+" on "+PR.fmtEn(TODAY)+".";
  var leaves=ts.filter(function(t){return !t.group&&t.type!=="action"}),acts=ts.filter(function(t){return t.type==="action"});
  var hasItem=leaves.some(function(t){return t.item});
  /* machines but no phases (a shutdown list): one row per activity reads better than a phase per activity */
  if(hasItem&&leaves.every(function(t){return !t.phase&&!t.path.length})){var nn={},mm={};leaves.forEach(function(t){nn[t.name]=1;mm[t.item]=1});if(Object.keys(nn).length>Object.keys(mm).length+2){leaves=leaves.map(function(t){return Object.assign({},t,{name:(t.item?t.item+": ":"")+t.name,item:""})});hasItem=false}}
  var phOf=function(t){return t.phase||(t.path.length?t.path[t.path.length-1]:"")};
  var phNames=[];leaves.forEach(function(t){var p=phOf(t);if(hasItem&&!t.phase&&!t.path.length)p=t.name;if(phNames.indexOf(p)<0)phNames.push(p)});
  if(!phNames.length)phNames=[""];
  P.phases=phNames.map(function(n){return {id:PR.uid(),name:n||"Plan",short:shortOf(n||"Plan"),stage:stageFor(n||"plan"),crit:false,after:"",lag:0}});
  var ix=function(n){var i=phNames.indexOf(n);return i<0?0:i};
  if(hasItem){/* machines as rows: the tasks of a machine and phase become that bar */
    var names=[];leaves.forEach(function(t){var k=t.item||name;if(names.indexOf(k)<0)names.push(k)});
    names.forEach(function(nm){var it=PR.newItem(P,nm);it.ph=P.phases.map(function(ph,i){var ts2=leaves.filter(function(t){return (t.item||name)===nm&&ix(hasItem&&!t.phase&&!t.path.length?t.name:phOf(t))===i});return ts2.length?cellFrom(ts2):PR.blankPh()});P.items.push(it)})}
  else{P.rows="task";/* each task is a row with its bar in its group's column, so every task shows on the Gantt */
    leaves.forEach(function(t){var it=PR.newItem(P,t.name);it.lead=t.owner;it.notes=[t.path.join(" › "),t.wbs?"WBS "+t.wbs:"",t.notes].filter(Boolean).join(" · ");if(t.cost!==""&&num(+t.cost))it.budget=+t.cost;
      it.ph=P.phases.map(function(){return PR.blankPh()});it.ph[ix(phOf(t))]=cellFrom([t]);P.items.push(it)})}
  /* actions: rows marked as actions in a plan exported from here, plus open tasks due within 30 days */
  acts.forEach(function(t){var a=PR.newAction(t.item?(PR.findItem&&P.items.filter(function(m){return m.name===t.item})[0]||{}).id||"":"",P.phases[ix(phOf(t))].id);a.text=t.name;a.owner=t.owner;a.due=num(t.e)?t.e:null;a.status=t.status==="Done"?"Done":"Open";a.notes=t.notes;P.actions.push(a)});
  P.log=P.log||[];var lg=PR.newRec("log","","");lg.title="Imported "+leaves.length+" task"+(leaves.length===1?"":"s")+" from "+fileName+".";lg.status="Closed";P.log.push(lg);
  PR.fixShape({settings:PR.db.settings,projects:[P],log:[],assets:PR.db.assets||[],astops:PR.db.astops||[]});
  return P}
I.build=function(a){var out=[];
  a.cands.forEach(function(c){if(!c.on)return;
    if(c.size==="xl"&&c.split){var tops=topGroups(c);
      tops.forEach(function(g){var i=c.tasks.indexOf(g),kids=[];for(var j=i+1;j<c.tasks.length&&c.tasks[j].lv>g.lv;j++)kids.push(c.tasks[j]);
        kids=kids.map(function(t){var x=Object.assign({},t);x.path=t.path.slice(1);x.lv=t.lv-1;return x});
        if(!kids.length)kids=[Object.assign({},g,{group:false,path:[]})];
        var P=build(g.name,kids,sizeOf({tasks:kids}).size,a.file);P.program=c.name;out.push(P)});
      var loose=c.tasks.filter(function(t){return t.lv===tops[0].lv&&!t.group});if(loose.length){var P2=build(c.name+" – other",loose,"small",a.file);P2.program=c.name;out.push(P2)}}
    else out.push(build(c.name,c.tasks,c.size,a.file))});
  return out};

/* ---------- 5. review dialog ---------- */
function fmtD(d){return num(d)?PR.fmtY(d):""}
function previewRows(c){var h="",n=0;c.tasks.some(function(t){if(n++>=12)return true;h+='<tr'+(t.group?' class="grp"':'')+'><td style="padding-left:'+(6+(t.lv-1)*14)+'px">'+esc(t.name)+'</td><td>'+esc(fmtD(t.s))+'</td><td>'+esc(fmtD(t.e))+'</td><td>'+esc(t.owner)+'</td><td>'+esc(t.status||(num(t.pct)?t.pct+"%":""))+'</td></tr>'});
  if(c.tasks.length>12)h+='<tr><td colspan="5" class="sub">… and '+(c.tasks.length-12)+' more row'+(c.tasks.length-12===1?'':'s')+'</td></tr>';return h}
function body(a){
  var h='<div class="rvh"><p><b>'+esc(a.file)+'</b></p><p class="sub">Here is what I understood. Nothing is added until you press Import. Fix the name or size of each project if needed.</p></div>';
  if(!a.cands.length)h+='<p class="rvn">I could not find a task list in this file. A plan needs a column for the task and at least one for dates (start, finish, due) or the duration. A timeline grid with dates across the top also works.</p>';
  a.cands.forEach(function(c,i){var ss=c.tasks.map(function(t){return t.s}).filter(num),ee=c.tasks.map(function(t){return t.e}).filter(num),leaves=c.tasks.filter(function(t){return !t.group}),owners={};leaves.forEach(function(t){if(t.owner)owners[t.owner]=1});
    var tops=topGroups(c);
    h+='<div class="pic" data-i="'+i+'"><div class="pich"><label class="chk2"><input type="checkbox" data-k="on" '+(c.on?"checked":"")+'> Import</label>'+
      '<input type="text" data-k="name" value="'+esc(c.name)+'" aria-label="Project name">'+
      '<select data-k="size" aria-label="Project size" title="Sized from the plan: '+esc(c.why)+'">'+["small","large","xl"].map(function(s){return '<option value="'+s+'"'+(c.size===s?" selected":"")+'>'+SIZE[s]+'</option>'}).join("")+'</select></div>'+
      (function(){var parts=['From sheet "'+esc(c.sheet)+'"',leaves.length+(leaves.length===1?' task':' tasks')];var ng=c.tasks.length-leaves.length;if(ng)parts.push(ng+(ng===1?' group':' groups'));
        parts.push(ss.length?fmtD(Math.min.apply(null,ss))+' to '+fmtD(Math.max.apply(null,ee)):'no dates');var no=Object.keys(owners).length;if(no)parts.push(no+(no===1?' owner':' owners'));
        return '<p class="sub">'+parts.map(function(x){return '<span>'+x+'</span>'}).join(' · ')+'</p>'})()+
      (tops.length>=2?'<label class="chk2 split"'+(c.size==="xl"?"":" hidden")+'><input type="checkbox" data-k="split" '+(c.split?"checked":"")+'> <span>Split into '+tops.length+' projects, one per top group:</span> <span data-noi18n>'+esc(tops.slice(0,4).map(function(t){return t.name}).join(", "))+(tops.length>4?"…":"")+'</span></label>':'')+
      '<div class="tw"><table class="pit"><thead><tr><th>Task</th><th>Start</th><th>Finish</th><th>Owner</th><th>Status</th></tr></thead><tbody>'+previewRows(c)+'</tbody></table></div></div>'});
  if(a.sheets.length){h+='<details class="picol"><summary>Columns I used</summary><ul>';a.sheets.forEach(function(s){var cols=s.head.cols||{};h+='<li><b>'+esc(s.name)+'</b>: '+Object.keys(cols).map(function(f){return '<span>'+esc(LBL[f]||f)+'</span> = <span data-noi18n>"'+esc(cols[f])+'"</span>'}).join(", ")+'</li>'});h+='</ul></details>'}
  if(a.warn.length)h+='<details class="picol"'+(a.warn.length<4?" open":"")+'><summary>'+a.warn.length+' note'+(a.warn.length>1?"s":"")+'</summary><ul>'+a.warn.slice(0,40).map(function(w){return '<li>'+esc(w)+'</li>'}).join("")+(a.warn.length>40?'<li>… '+(a.warn.length-40)+' more</li>':'')+'</ul></details>';
  return h}
var LBL={name:"Task",start:"Start",end:"Finish",astart:"Actual start",aend:"Actual finish",dur:"Duration",pct:"% done",owner:"Owner",status:"Status",wbs:"WBS",level:"Outline level",phase:"Phase",project:"Project",item:"Machine",pred:"Predecessors",notes:"Notes",cost:"Budget",type:"Type"};
I.review=function(a,buf){
  var cfg=PR.docs&&PR.docs.aiCfg?PR.docs.aiCfg():{on:false};
  var btns=[{label:"Cancel"}];
  if(cfg.on)btns.push({label:"Read it with AI",onClick:function(m){return aiRead(a,buf).then(function(b){if(b){m.close();I.review(b,buf)}return false})}});
  btns.push({label:"Import",kind:"pri",onClick:function(m){collect(m,a);var ps=I.build(a);if(!ps.length){PR.toast("Nothing selected to import.","err");return false}
    ps.forEach(function(P){P.name=PR.uniqueName(PR.db.projects,P.name);PR.db.projects.push(P)});PR.st.projId=ps[0].id;PR.st.view=ps.length>1?"portfolio":"gantt";
    PR.changed("Import plan");PR.toast("Imported "+ps.length+" project"+(ps.length>1?"s":"")+" with "+ps.reduce(function(n,P){return n+P.items.length},0)+" rows. Undo reverts it.")}});
  var md=PR.modal({title:"Import a project plan",wide:true,noFocus:true,body:body(a),buttons:btns});
  md.body.addEventListener("change",function(e){var t=e.target,box=t.closest(".pic");if(!box)return;if(t.dataset.k==="size"){var sp=$(".split",box);if(sp)sp.hidden=t.value!=="xl"}});
  return md};
function collect(m,a){PR.$$(".pic",m.body).forEach(function(box){var c=a.cands[+box.dataset.i],g=function(k){return $('[data-k="'+k+'"]',box)};
  c.on=g("on").checked;c.name=g("name").value.trim()||c.name;c.size=g("size").value;c.split=!!(g("split")&&g("split").checked&&c.size==="xl")})}

/* ---------- 6. AI reader for messy sheets (only when the user turned the AI reader on) ---------- */
var AISYS="You read project plans from spreadsheets. Reply with JSON only, no prose: {\"projects\":[{\"name\":string,\"rows\":[{\"task\":string,\"level\":1|2|3,\"group\":boolean,\"phase\":string,\"machine\":string,\"start\":\"YYYY-MM-DD\"|null,\"finish\":\"YYYY-MM-DD\"|null,\"owner\":string,\"status\":string,\"pct\":number|null}]}]}. Keep the order of the sheet. A group row heads the rows under it. Do not invent dates.";
function sheetText(sh){var out=[];Object.keys(sh).forEach(function(k){var rows=sh[k],R=rowsOf(rows).slice(0,500);out.push("### Sheet: "+k);R.forEach(function(r){var c=rows[r],cs=Object.keys(c).map(Number).sort(function(a,b){return a-b});out.push(r+"\t"+cs.map(function(x){var v=c[x];if(typeof v==="number"&&v>36000&&v<60000)v=PR.iso(Math.floor(v)-25569);return String(v).replace(/\s+/g," ")}).join("\t"))})});return out.join("\n").slice(0,120000)}
function aiRead(a,buf){var cfg=PR.docs.aiCfg();PR.toast("Reading the plan with AI…");
  return PR.xlsx.read(buf).then(function(sh){return PR.docs.aiCall(cfg,"File: "+a.file+"\n"+sheetText(sh),null,AISYS)}).then(function(j){
    var ps=j&&Array.isArray(j.projects)?j.projects:null;if(!ps||!ps.length){PR.toast("The AI reply had no plan in it.","err");return null}
    var b={file:a.file,sheets:[],warn:["Read by the AI reader. Check the dates before you import."],cands:[]};
    ps.forEach(function(p){var ts=(p.rows||[]).filter(function(r){return r&&r.task}).map(function(r,i){var s=PR.fromIso(r.start),e=PR.fromIso(r.finish);if(s!=null&&e==null)e=s;if(e!=null&&s==null)s=e;
      var pc=num(r.pct)?Math.max(0,Math.min(100,Math.round(r.pct))):null;return {row:i+1,name:String(r.task).slice(0,200),wbs:"",lv:Math.max(1,Math.min(4,+r.level||1)),indent:0,bold:!!r.group,lead:0,s:s,e:e,dur:null,pct:pc,status:toStatus(r.status,pc),owner:String(r.owner||"").slice(0,80),phase:String(r.phase||"").slice(0,80),project:"",item:String(r.machine||"").slice(0,80),notes:"",cost:"",pred:"",type:""}});
      if(!ts.length)return;outline2(ts);var c={name:String(p.name||a.file).slice(0,80),sheet:"AI",tasks:ts,on:true};var z=sizeOf(c);c.size=z.size;c.why=z.why;c.meta=z;c.split=z.size==="xl"&&z.tops>=2;b.cands.push(c)});
    if(!b.cands.length){PR.toast("The AI reply had no tasks in it.","err");return null}return b}).catch(function(e){PR.toast("AI reader: "+(e&&e.message||e),"err");return null})}
function outline2(T){T.forEach(function(t,i){var nx=T[i+1];t.group=!!(nx&&nx.lv>t.lv)});var stack=[];T.forEach(function(t){while(stack.length&&stack[stack.length-1].lv>=t.lv)stack.pop();t.path=stack.map(function(x){return x.name});if(t.group)stack.push(t)})}

/* ---------- 7. entry points ---------- */
I.fromBuffer=function(fileName,buf){return PR.xlsx.read(buf).then(function(sh){
  /* the app's own master file is opened, not imported as a plan */
  if(PR.xlsx.isMaster(sh)&&PR.openMaster){var f;try{f=new File([buf],fileName)}catch(e){f=new Blob([buf]);f.name=fileName}PR.openMaster(f);return null}
  var a=I.analyse(fileName,sh);I.review(a,buf);return a})};
function readErr(e){var t=String(e&&e.message||e||"");return t==="NOTXLSX"||/zip|central directory|corrupt|signature|end of data/i.test(t)?"That file is not a readable Excel workbook. In Excel use Save As, Excel Workbook (.xlsx), then try again.":"Could not read that file: "+t}
I.readErr=readErr;
I.pick=function(){var f=document.createElement("input");f.type="file";f.accept=".xlsx,.xlsm";f.onchange=function(){var x=f.files[0];if(!x)return;x.arrayBuffer().then(function(b){return I.fromBuffer(x.name,b)}).catch(function(e){PR.toast(readErr(e),"err")})};f.click()};

/* ---------- 8. export a plain plan (one row per bar, plus actions); it imports back the same way ---------- */
I.exportPlan=function(projects){
  var H=["Project","Size","Phase","Machine","Task","Type","Start","Finish","Duration (days)","Owner","Status","% complete","Notes"],rows=[H];
  projects.forEach(function(P){var sz=P.kind==="small"?"Small project":SIZE[P.size||"large"];
    P.items.forEach(function(m){m.ph.forEach(function(p,i){var ph=P.phases[i];if(!ph||(!num(p.s)&&!num(p.e)&&!p.status))return;
      var tr=P.rows==="task";rows.push([P.name,sz,ph.name,tr?"":m.name,tr?m.name:ph.name+" – "+m.name,"Bar",num(p.s)?{date:p.s}:"",num(p.e)?{date:p.e}:"",num(p.s)&&num(p.e)?p.e-p.s+1:"",p.exec||m.lead||"",p.status||"",num(p.pct)?p.pct:"",p.notes||""])})});
    P.actions.forEach(function(a){var m=PR.findItem(P,a.item),ph=P.phases.filter(function(x){return x.id===a.phase})[0];
      rows.push([P.name,sz,ph?ph.name:"",m&&P.rows!=="task"?m.name:"",a.text,"Action","",num(a.due)?{date:a.due}:"","",a.owner||"",a.status==="Done"?"Done":"Not started","",a.notes||""])})});
  return PR.xlsx.simple([{name:"Project plan",rows:rows,cols:[26,14,22,22,40,9,12,12,10,18,12,10,40]},
    {name:"Read me",header:false,rows:[["Project plan exported from Project Roadmap on "+PR.fmtY(TODAY)+"."],["One row per bar (a machine in a phase) and per action. Change dates, owners, status or % complete, add rows, then use Import plan in the app to bring it back."],["Dates are real Excel dates. Status: Not started, In progress, Done, Delayed, On hold, N/A."]],cols:[120]}])};
I.exportDialog=function(){var db=PR.db;if(!db.projects.length){PR.toast("No projects to export yet.","err");return}var cur=PR.st.projId;
  var body='<p class="sub">A plain Excel plan for people who work in Excel: one row per bar and per action. They can edit it and send it back, and Import plan reads it in again.</p><div class="shp">'+db.projects.map(function(P){return '<label><input type="checkbox" value="'+esc(P.id)+'"'+(PR.st.view==="portfolio"||P.id===cur?" checked":"")+'> '+esc(P.name)+'</label>'}).join("")+'</div>';
  PR.modal({title:"Export plan to Excel",wide:true,body:body,buttons:[{label:"Cancel"},{label:"Export",kind:"pri",onClick:function(m){var ids=PR.$$("input:checked",m.body).map(function(x){return x.value}),ps=db.projects.filter(function(P){return ids.indexOf(P.id)>=0});
    if(!ps.length){PR.toast("Pick at least one project.","err");return false}
    return I.exportPlan(ps).then(function(blob){var a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=(ps.length===1?ps[0].name:"Project plans")+" - plan.xlsx";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500);PR.toast("Exported "+ps.length+" project"+(ps.length>1?"s":"")+".")})}}]})};

document.addEventListener("click",function(ev){var t=ev.target.closest&&ev.target.closest("#impPlanBtn,#expPlanBtn");if(!t)return;if(t.id==="impPlanBtn")I.pick();else I.exportDialog()});
/* test hooks */
I._toDay=toDay;I._toDur=toDur;I._toPct=toPct;I._fieldOf=fieldOf;
})();
