/* Project Roadmap: master Excel writer and reader (uses JSZip from the pptxgen bundle). */
(function(){
"use strict";
var PR=window.PR,num=PR.num,X=PR.xlsx={};
function colL(n){var s="";n++;while(n>0){var m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s}
function xe(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]}).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g,"")}
function serial(d){return d+25569}

/* ================= writer ================= */
var S={def:0,hdr:1,date:2,wrap:3,title:4,note:5,int:6,wk:7,mon:8,grid:9,kpiL:10,kpiV:11,dgrid:12,tgrid:13};
function stylesXml(font,accent){
  var f='<font><sz val="11"/><name val="'+font+'"/></font>';
  function fnt(extra,sz,color){return '<font>'+extra+'<sz val="'+sz+'"/><color rgb="FF'+color+'"/><name val="'+font+'"/></font>'}
  var fonts=[f,fnt("<b/>",11,"FFFFFF"),fnt("<b/>",16,accent),fnt("<i/>",9,"595959"),fnt("<b/>",9,"262626"),fnt("<b/>",14,accent)];
  function fill(c){return '<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>'}
  var fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>',fill(accent),fill("F2F2F2"),fill("DEEAF6")];
  var b='<border><left style="thin"><color rgb="FFD9D9D9"/></left><right style="thin"><color rgb="FFD9D9D9"/></right><top style="thin"><color rgb="FFD9D9D9"/></top><bottom style="thin"><color rgb="FFD9D9D9"/></bottom><diagonal/></border>';
  var borders=['<border><left/><right/><top/><bottom/><diagonal/></border>',b];
  function xf(nf,fo,fi,bo,al){return '<xf numFmtId="'+nf+'" fontId="'+fo+'" fillId="'+fi+'" borderId="'+bo+'" xfId="0"'+(nf?' applyNumberFormat="1"':'')+(fo?' applyFont="1"':'')+(fi?' applyFill="1"':'')+(bo?' applyBorder="1"':'')+(al?' applyAlignment="1">'+al+'</xf>':'/>')}
  var xfs=[xf(0,0,0,0),
    xf(0,1,2,1,'<alignment horizontal="center" vertical="center" wrapText="1"/>'),
    xf(164,0,0,0,'<alignment horizontal="left"/>'),
    xf(0,0,0,0,'<alignment vertical="top" wrapText="1"/>'),
    xf(0,2,0,0),xf(0,3,0,0),xf(166,0,0,0),
    xf(165,4,3,1,'<alignment horizontal="center" vertical="center" textRotation="90"/>'),
    xf(0,4,0,0),xf(0,0,0,1),
    xf(0,4,4,1,'<alignment horizontal="center" vertical="center" wrapText="1"/>'),
    xf(0,5,4,1,'<alignment horizontal="center" vertical="center"/>'),
    xf(164,0,0,1,'<alignment horizontal="left"/>'),xf(0,0,0,1)];
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
    '<numFmts count="3"><numFmt numFmtId="164" formatCode="dd\\-mmm\\-yy"/><numFmt numFmtId="165" formatCode="d\\ mmm"/><numFmt numFmtId="166" formatCode="#,##0"/></numFmts>'+
    '<fonts count="'+fonts.length+'">'+fonts.join("")+'</fonts><fills count="'+fills.length+'">'+fills.join("")+'</fills><borders count="2">'+borders.join("")+'</borders>'+
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.join("")+'</cellXfs>'+
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>__DXFS__</styleSheet>'}
function dxfXml(list){return '<dxfs count="'+list.length+'">'+list.map(function(c){return '<dxf><fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor rgb="FF'+c+'"/></patternFill></fill></dxf>'}).join("")+'</dxfs>'}
function cellXml(ref,c){
  if(c==null||c==="")return "";
  var o=(typeof c==="object")?c:{v:c},s=o.s?' s="'+o.s+'"':"";
  if(o.f!=null){var cv=o.v,t=typeof cv==="string"?' t="str"':"";return '<c r="'+ref+'"'+s+t+'><f>'+xe(o.f)+'</f>'+(cv==null?"":'<v>'+xe(cv)+'</v>')+'</c>'}
  if(typeof o.v==="number")return '<c r="'+ref+'"'+s+'><v>'+o.v+'</v></c>';
  if(o.v==null||o.v==="")return s?'<c r="'+ref+'"'+s+'/>':"";
  return '<c r="'+ref+'"'+s+' t="inlineStr"><is><t xml:space="preserve">'+xe(o.v)+'</t></is></c>'}
function sheetXml(cfg){
  var rows=cfg.rows,maxC=0,out="";
  rows.forEach(function(r,i){var rn=i+1,cs="";r.forEach(function(c,j){cs+=cellXml(colL(j)+rn,c);if(j+1>maxC)maxC=j+1});
    var ht=cfg.heights&&cfg.heights[rn];if(cs||ht)out+='<row r="'+rn+'"'+(ht?' ht="'+ht+'" customHeight="1"':"")+'>'+cs+'</row>'});
  var fr=cfg.freeze||[0,0],view='<sheetViews><sheetView workbookViewId="0"'+(cfg.hideGrid?' showGridLines="0"':"")+(cfg.zoom?' zoomScale="'+cfg.zoom+'"':"")+(cfg.first?' tabSelected="1"':"")+'>';
  if(fr[0]||fr[1]){var tl=colL(fr[1])+(fr[0]+1),pane=fr[0]&&fr[1]?"bottomRight":fr[0]?"bottomLeft":"topRight";
    view+='<pane'+(fr[1]?' xSplit="'+fr[1]+'"':"")+(fr[0]?' ySplit="'+fr[0]+'"':"")+' topLeftCell="'+tl+'" activePane="'+pane+'" state="frozen"/>'+
      (fr[0]&&fr[1]?'<selection pane="topRight"/><selection pane="bottomLeft"/><selection pane="bottomRight" activeCell="'+tl+'" sqref="'+tl+'"/>':'<selection pane="'+pane+'" activeCell="'+tl+'" sqref="'+tl+'"/>')}
  view+='</sheetView></sheetViews>';
  var x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">';
  x+='<sheetPr>'+(cfg.tab?'<tabColor rgb="FF'+cfg.tab+'"/>':"")+'<pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:'+colL(Math.max(0,maxC-1))+Math.max(1,rows.length)+'"/>'+view+'<sheetFormatPr defaultRowHeight="15"/>';
  if(cfg.cols)x+='<cols>'+cfg.cols.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'}).join("")+'</cols>';
  x+='<sheetData>'+out+'</sheetData>';
  if(cfg.filter)x+='<autoFilter ref="'+cfg.filter+'"/>';
  if(cfg.merges&&cfg.merges.length)x+='<mergeCells count="'+cfg.merges.length+'">'+cfg.merges.map(function(m){return '<mergeCell ref="'+m+'"/>'}).join("")+'</mergeCells>';
  var pr=1;(cfg.cf||[]).forEach(function(g){x+='<conditionalFormatting sqref="'+g.sqref+'">'+g.rules.map(function(r){return '<cfRule type="expression" dxfId="'+r.dxf+'" priority="'+(pr++)+'"><formula>'+xe(r.f)+'</formula></cfRule>'}).join("")+'</conditionalFormatting>'});
  if(cfg.dv&&cfg.dv.length)x+='<dataValidations count="'+cfg.dv.length+'">'+cfg.dv.map(function(d){
    if(d.list)return '<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Not in the list" error="Pick a value from the list." sqref="'+d.sqref+'"><formula1>"'+xe(d.list)+'"</formula1></dataValidation>';
    return '<dataValidation type="date" operator="between" allowBlank="1" showErrorMessage="1" errorTitle="Not a date" error="Type a real date, for example 15/03/2027." sqref="'+d.sqref+'"><formula1>36526</formula1><formula2>73415</formula2></dataValidation>'}).join("")+'</dataValidations>';
  x+='<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToHeight="0"/></worksheet>';
  return x}
function hdrRow(names){return names.map(function(n){return {v:n,s:S.hdr}})}
var D=function(d){return num(d)?{v:serial(d),s:S.date}:null};
var V=function(s){return s==null||s===""?null:s};

X.write=function(db,marks){
  var set=db.settings,sv=/servier/i.test(set.style||""),font=sv?"Century Gothic":"Calibri",accent=sv?"242269":"2F5597";
  var sheets=[],P=db.projects;
  /* data sheets */
  var projRows=[hdrRow(["Project","Company","Site","Owner","Notes","Last updated","RAG","RAG comment","RAG date","Type","Folder","Highlights","ID","Program","Rows"])];
  P.forEach(function(p){projRows.push([p.name,V(p.company),V(p.site),V(p.owner),V(p.notes),D(p.updated),V({G:"Green",A:"Amber",R:"Red"}[p.rag]||""),V(p.ragNote),D(p.ragAt),p.kind==="small"?"Small project":p.size==="xl"?"Very large project":"Equipment project",V(p.folder),V(p.highlights),p.id,V(p.program),p.rows==="task"?"Tasks":null])});
  var itemH=["Project","Item","Area / line","Vendor","Budget","Spent","Lead","Replaces / comes out","Stop from","Stop to","Notes"],fl=set.fields||[],fixed=itemH.map(function(x){return x.toLowerCase()}).concat(["id","stops site machines"]);
  var fnames=fl.map(function(f){var n=f.name;if(fixed.indexOf(n.toLowerCase())>=0)n+=" (custom)";return n});
  var itemRows=[hdrRow(itemH.concat(fnames,["Stops site machines","ID"]))],anm=function(id){var a=(db.assets||[]).filter(function(x){return x.id===id})[0];return a?(a.bld?a.bld+" / ":"")+a.name:null};
  P.forEach(function(p){p.items.forEach(function(m){
    var r=[p.name,m.name,V(m.loc),V(m.vendor),num(m.budget)?{v:m.budget,s:S.int}:V(m.budget),num(m.spent)?{v:m.spent,s:S.int}:V(m.spent),V(m.lead),V(m.out),D(m.stopFrom),D(m.stopTo),V(m.notes)];
    fl.forEach(function(f){var v=(m.cf||{})[f.id];r.push(f.type==="date"?D(v):f.type==="number"&&num(v)?v:V(v))});r.push(V((m.stops||[]).map(anm).filter(Boolean).join("; ")),m.id);itemRows.push(r)})});
  var taskH=["Project","Item","Phase","Start","End","Status","% done","Executed by","Company","Teams","Ref no.","Notes","Baseline start","Baseline end","Stage (auto)","Critical (auto)","Phase ID","Item ID","Waits for","Wait lag (work days)"];
  var taskRows=[hdrRow(taskH)],tl=[];
  P.forEach(function(p){p.items.forEach(function(m){p.phases.forEach(function(ph,i){var q=m.ph[i];
    taskRows.push([p.name,m.name,ph.name,D(q.s),D(q.e),V(q.status),num(q.pct)?q.pct:null,V(q.exec),V(q.co),V((q.teams||[]).join(", ")),V(q.ref),V(q.notes),D(q.bs),D(q.be),ph.stage||"Other",ph.crit?"Yes":"No",ph.id,m.id].concat(lnk(p,q)));
    tl.push({p:p.name,m:m.name,ph:ph.name,s:q.s,e:q.e,st:q.status||"",stage:ph.stage||"Other",crit:ph.crit?"Yes":"No"})})})});
  function lnk(p,q){if(!q.link)return [null,null];var m2=PR.findItem(p,q.link.m),k2=m2?PR.findPhase(p,q.link.p):-1;return k2<0?[null,null]:[m2.name+" / "+p.phases[k2].name,q.link.lag||0]}
  var phRows=[hdrRow(["Project","#","Phase","Short name","Stage","Critical","Starts after","Lag (work days)","ID"])];
  P.forEach(function(p){p.phases.forEach(function(ph,i){var a=ph.after?PR.findPhase(p,ph.after):-1;phRows.push([p.name,i+1,ph.name,V(ph.short),V(ph.stage),ph.crit?"Yes":"No",a>=0?p.phases[a].name:null,a>=0?(ph.lag||0):null,ph.id])})});
  /* registers: the first columns of Actions stay where version 1 put them */
  var regSheets=PR.REGS.map(function(g){var d=PR.REG[g],head=g==="actions"?["Project","Item","Action","Owner","Due","Status","Phase"]:["Project","Item","Phase"].concat(d.cols.map(function(c){return c.l}));head=head.concat(["Notes","ID"]);
    var rows=[hdrRow(head)];P.forEach(function(p){PR.list(p,g).forEach(function(r){var it=r.item&&PR.findItem(p,r.item),k=r.phase?PR.findPhase(p,r.phase):-1,phn=k>0||k===0?p.phases[k].name:null;
      var vals=d.cols.map(function(c){var v=r[c.k];if(c.calc)return PR.score(r);return c.t==="date"?D(v):c.t==="num"?(num(v)?v:null):V(v)});
      rows.push(g==="actions"?[p.name,it?it.name:null].concat(vals,[phn,V(r.notes),r.id]):[p.name,it?it.name:null,phn].concat(vals,[V(r.notes),r.id]))})});
    var off=g==="actions"?0:3,dv=[];d.cols.forEach(function(c,j){var col=colL(g==="actions"?[2,3,4,5][j]:off+j);if(c.t==="date")dv.push({sqref:col+"2:"+col+"3000",date:1});if(c.t==="status")dv.push({sqref:col+"2:"+col+"3000",list:d.statuses.join(",")});if(c.t==="list"&&c.opts.join(",").length<250)dv.push({sqref:col+"2:"+col+"3000",list:c.opts.join(",")})});
    return {name:d.sheet,rows:rows,widths:(g==="actions"?[26,28,48,18,13,14,18]:[26,26,18].concat(d.cols.map(function(c){return c.w||14}))).concat([30,12]),dv:dv}});
  var logRows=[hdrRow(["When","Who","Project","What","ID"])];(db.log||[]).slice(-500).forEach(function(e){logRows.push([V(new Date(e.at).toISOString().replace("T"," ").slice(0,16)),V(e.by),V(e.proj),V(e.what),e.id])});
  var DN=PR.DOW_EN,seRows=[hdrRow(["Setting","Value","Extra 1","Extra 2","Extra 3"]),["formatVersion",PR.FORMAT],["itemLabel",set.itemLabel],["currency",set.currency],["style",set.style],["autosaveSec",set.autosaveSec],
    ["weekend",(set.weekend||[]).map(function(d){return DN[d]}).join(", ")],["durationUnit",set.durUnit==="cal"?"calendar days":"working days"],["autoLink",set.autoLink?"Yes":"No"],["remindDays",set.remindDays]];
  (set.holidays||[]).forEach(function(h){seRows.push(["holiday",PR.iso(h.d),V(h.name)])});seRows.push(["siteWarn",set.siteWarn]);
  (set.siteViews||[]).forEach(function(v){seRows.push(["siteView",v.name,JSON.stringify({id:v.id,blds:v.blds,lines:v.lines,projs:v.projs,months:v.months,flip:v.flip,newm:v.newm})])});
  var aRows=[hdrRow(["Building","Line / area","Machine","Code / room","Notes","Out of service from","ID"])];(db.assets||[]).forEach(function(a){aRows.push([V(a.bld),V(a.line),a.name,V(a.code),V(a.notes),D(a.retire),a.id])});
  var sRows=[hdrRow(["Building","Machine","Stop from","Stop to","Reason","ID"])];(db.astops||[]).forEach(function(x){var a=(db.assets||[]).filter(function(y){return y.id===x.a})[0];if(a)sRows.push([V(a.bld),a.name,D(x.s),D(x.e),V(x.why),x.id])});
  (set.teams||[]).forEach(function(t){seRows.push(["team",t])});(set.companies||[]).forEach(function(c){seRows.push(["company",c])});
  (set.stages||[]).forEach(function(s){seRows.push(["stage",s.name,s.fill,s.text])});
  fl.forEach(function(f){seRows.push(["field",f.name,f.type,(f.options||[]).join(", "),f.id])});
  seRows.push(["savedBy","Project Roadmap app "+PR.version],["savedAt",new Date().toISOString()]);if(marks&&marks.length)seRows.push(["saveMarks",marks.join(" ")]);
  /* timeline sheet: formulas read the Tasks sheet, colours come from conditional formatting */
  var weeks=0,w0=PR.mondayOf(TODAY),lo=[],hi=[];
  tl.forEach(function(t){if(num(t.s)){lo.push(t.s);hi.push(t.e)}});
  if(lo.length){w0=PR.mondayOf(Math.min.apply(null,lo));weeks=Math.ceil((Math.max.apply(null,hi)-w0)/7)+3}else weeks=26;
  weeks=Math.max(20,Math.min(weeks,260));
  var spare=150,nRows=tl.length+spare,top=7,last=top+nRows-1,wc0=8,lastC=colL(wc0+weeks-1);
  var trows=[];
  trows[0]=[{v:"Project timeline",s:S.title}];
  trows[1]=[{v:"Drawn from the Tasks sheet by formulas, so it updates by itself. Edit the plan in the Project Roadmap app (or in the Tasks sheet), not here.",s:S.note}];
  var kl=["Items","Delayed phases","Stopped lines now","Starting in 28 days"],
    kf=['COUNTIF(Items!B2:B5000,"?*")','COUNTIF(Tasks!F2:F20000,"Delayed")','COUNTIFS(Items!I2:I5000,"<="&TODAY(),Items!J2:J5000,">="&TODAY())','COUNTIFS(Tasks!D2:D20000,">="&TODAY(),Tasks!D2:D20000,"<="&TODAY()+28)'];
  var kv=[P.reduce(function(a,p){return a+p.items.length},0),tl.filter(function(t){return /^delayed$/i.test(t.st)}).length,
    P.reduce(function(a,p){return a+p.items.filter(function(m){return num(m.stopFrom)&&num(m.stopTo)&&TODAY>=m.stopFrom&&TODAY<=m.stopTo}).length},0),
    tl.filter(function(t){return num(t.s)&&t.s>=TODAY&&t.s<=TODAY+28}).length];
  trows[2]=kl.map(function(x){return {v:x,s:S.kpiL}});trows[3]=kf.map(function(f,i){return {f:f,v:kv[i],s:S.kpiV}});
  var mrow=[null,null,null,null,null,null,null,null],hrow=hdrRow(["Project","Item","Phase","Start","End","Status","Stage","Critical"]);
  for(var w=0;w<weeks;w++){var c=colL(wc0+w),pc=colL(wc0+w-1),wd=w0+w*7;
    mrow.push({f:w===0?'TEXT('+c+'6,"mmm yy")':'IF(MONTH('+c+'6)<>MONTH('+pc+'6),TEXT('+c+'6,"mmm yy"),"")',v:(w===0||PR.dt(wd).getUTCMonth()!==PR.dt(wd-7).getUTCMonth())?PR.MON_EN[PR.dt(wd).getUTCMonth()]+" "+String(PR.dt(wd).getUTCFullYear()).slice(2):"",s:S.mon});
    hrow.push(w===0?{v:serial(w0),s:S.wk}:{f:pc+'6+7',v:serial(wd),s:S.wk})}
  trows[4]=mrow;trows[5]=hrow;
  var tcols=["A","B","C","D","E","F","O","P"],tcell=function(k,j,v,st){var f='IF(Tasks!$C'+k+'="","",IF(Tasks!'+tcols[j]+k+'="","",Tasks!'+tcols[j]+k+'))';return {f:f,v:v==null||v===""?"":v,s:st}};
  for(var n=0;n<nRows;n++){var t=tl[n],k=n+2,row=[];
    row.push(tcell(k,0,t&&t.p,S.tgrid),tcell(k,1,t&&t.m,S.tgrid),tcell(k,2,t&&t.ph,S.tgrid));
    var sd=t&&num(t.s)?serial(t.s):"",ed=t&&num(t.e)?serial(t.e):"";
    row.push(tcell(k,3,sd,S.dgrid),tcell(k,4,ed,S.dgrid),tcell(k,5,t&&t.st,S.tgrid),tcell(k,6,t&&t.stage,S.tgrid),tcell(k,7,t&&t.crit,S.tgrid));
    for(var w2=0;w2<weeks;w2++)row.push({v:null,s:S.grid});
    trows[top-1+n]=row}
  for(var q=0;q<trows.length;q++)if(!trows[q])trows[q]=[];
  var dx=[],dxIdx=function(c){var i=dx.indexOf(c);if(i<0){dx.push(c);i=dx.length-1}return i};
  var base='AND($D7<>"",$E7<>"",I$6+6>=$D7,I$6<=$E7)',rules=[{dxf:dxIdx(PR.THEMES.classic.crit),f:'AND($H7="Yes",'+base+')'}];
  (set.stages||[]).forEach(function(s){rules.push({dxf:dxIdx(s.fill),f:'AND($G7="'+s.name.replace(/"/g,'""')+'",'+base+')'})});
  rules.push({dxf:dxIdx("A5A5A5"),f:base});
  var tdx=dxIdx("FFF2CC"),hdx=dxIdx(sv?"F55B41":"C00000");
  var rng='I7:'+lastC+last;
  var tlSheet={rows:trows,cols:[22,24,28,11,11,12,14,9].concat(Array(weeks).fill(3.4)),freeze:[6,8],hideGrid:true,tab:accent,first:true,heights:{1:26,6:46},
    cf:[{sqref:rng,rules:rules.concat([{dxf:tdx,f:'AND(TODAY()>=I$6,TODAY()<I$6+7)'}])},{sqref:'I6:'+lastC+'6',rules:[{dxf:hdx,f:'AND(TODAY()>=I$6,TODAY()<I$6+7)'}]}]};
  var stat=PR.STATUSES.join(",");
  var nI=Math.max(itemRows.length+300,500),nT=Math.max(taskRows.length+500,2000);
  sheets.push({name:"Timeline",x:sheetXml(tlSheet)});
  /* site availability: the same weeks-down layout as the plan sheet, values written at save time */
  try{db.projects.forEach(PR.derive);var SM=PR.siteModel({from:PR.monthStart(TODAY),months:12,newm:!(db.assets||[]).length});if(SM.cols.length){var nc=SM.cols.length,sr=[],c0=4;
    sr[0]=[{v:"Site availability",s:S.title}];sr[1]=[{v:"Written by the Project Roadmap app at each save. X = stopped, W = project work around it, R = new machine ready, - = new machine not in service yet, Out = taken out of service. Edit the plan in the app.",s:S.note}];
    var bRow=[null,null,null,null],lRow=[null,null,null,null],nRow=hdrRow(["Month","Week","From","To"]),mg=[];
    var col=c0;SM.order.forEach(function(b){var B=SM.bld[b],n=0;B.lorder.forEach(function(l){var k=B.lines[l].length;lRow[col+n]={v:l||"-",s:S.kpiL};if(k>1)mg.push(colL(col+n)+"4:"+colL(col+n+k-1)+"4");n+=k});bRow[col]={v:b,s:S.hdr};if(n>1)mg.push(colL(col)+"3:"+colL(col+n-1)+"3");col+=n});
    SM.cols.forEach(function(c,j){nRow[c0+j]={v:c.name,s:S.hdr}});SM.order.forEach(function(b,j){nRow[c0+nc+j]={v:b+" running",s:S.hdr}});
    sr[2]=bRow;sr[3]=lRow;sr[4]=nRow;
    SM.weeks.forEach(function(w,i){var r=[w.first?{v:PR.MON_EN[w.m]+" "+w.y,s:S.kpiL}:null,{v:"W"+w.w,s:S.tgrid},{v:serial(w.a),s:S.dgrid},{v:serial(w.b),s:S.dgrid}];
      SM.cols.forEach(function(c,j){var x=SM.grid[i][j];r.push({v:x==="x"?"X":x==="w"||x==="nw"?"W":x==="r"?"R":x==="n"?"-":x==="o"?"Out":"",s:S.grid})});SM.order.forEach(function(b){var q=SM.run[i][b];r.push({v:q.n+" / "+q.t,s:S.tgrid})});sr.push(r);if(w.first&&i+3<SM.weeks.length)mg.push("A"+(sr.length)+":A"+(sr.length+3))});
    var last=sr.length,rg2="E6:"+colL(c0+nc-1)+last,dx2=dxIdx;
    sheets.push({name:"Site availability",x:sheetXml({rows:sr,cols:[12,7,10,10].concat(SM.cols.map(function(){return 13})).concat(SM.order.map(function(){return 12})),freeze:[5,4],hideGrid:true,tab:"D9534F",heights:{1:26,5:44},merges:mg,
      cf:[{sqref:rg2,rules:[{dxf:dx2("E15759"),f:'E6="X"'},{dxf:dx2("F6C343"),f:'E6="W"'},{dxf:dx2("8CCB7A"),f:'E6="R"'}]}]})})}}catch(e){}
  sheets.push({name:"Projects",x:sheetXml({rows:projRows,cols:[28,24,22,20,40,14,10,40,13,16,24,40,12],freeze:[1,0],filter:"A1:M"+Math.max(2,projRows.length),tab:"548235",heights:{1:24},dv:[{sqref:"F2:F500",date:1},{sqref:"I2:I500",date:1},{sqref:"G2:G500",list:"Green,Amber,Red"}]})});
  sheets.push({name:"Items",x:sheetXml({rows:itemRows,cols:[26,28,24,20,13,13,18,24,13,13,36].concat(fl.map(function(){return 18})),freeze:[1,2],filter:"A1:"+colL(itemH.length+fl.length+1)+Math.max(2,itemRows.length),tab:"548235",heights:{1:30},dv:[{sqref:"I2:J"+nI,date:1}]})});
  sheets.push({name:"Tasks",x:sheetXml({rows:taskRows,cols:[26,28,30,13,13,13,9,18,20,28,14,36,13,13,14,10,12,12,30,10],freeze:[1,3],filter:"A1:T"+Math.max(2,taskRows.length),tab:"548235",heights:{1:30},dv:[{sqref:"D2:E"+nT,date:1},{sqref:"M2:N"+nT,date:1},{sqref:"F2:F"+nT,list:stat},{sqref:"M2:N"+nT,date:1}]})});
  sheets.push({name:"Phases",x:sheetXml({rows:phRows,cols:[26,6,36,14,16,10,30,12,12],freeze:[1,0],filter:"A1:I"+Math.max(2,phRows.length),tab:"548235",heights:{1:24},dv:[{sqref:"F2:F500",list:"Yes,No"}]})});
  regSheets.forEach(function(g){sheets.push({name:g.name,x:sheetXml({rows:g.rows,cols:g.widths,freeze:[1,0],filter:"A1:"+colL(g.widths.length-1)+Math.max(2,g.rows.length),tab:"C55A11",heights:{1:30},dv:g.dv})})});
  sheets.push({name:"Site equipment",x:sheetXml({rows:aRows,cols:[20,22,30,16,36,14,12],freeze:[1,0],filter:"A1:G"+Math.max(2,aRows.length),tab:"D9534F",heights:{1:24},dv:[{sqref:"F2:F3000",date:1}]})});
  sheets.push({name:"Site stops",x:sheetXml({rows:sRows,cols:[20,30,13,13,40,12],freeze:[1,0],filter:"A1:F"+Math.max(2,sRows.length),tab:"D9534F",heights:{1:24},dv:[{sqref:"C2:D3000",date:1}]})});
  sheets.push({name:"Activity",x:sheetXml({rows:logRows,cols:[17,18,26,60,12],freeze:[1,0],tab:"7F7F7F",heights:{1:24}})});
  sheets.push({name:"Settings",x:sheetXml({rows:seRows,cols:[16,34,16,40,12],freeze:[1,0],tab:"7F7F7F",heights:{1:24}})});
  var zip=new JSZip(),ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
  var wb='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>',
    rels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
  sheets.forEach(function(s,i){var n=i+1;ct+='<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    wb+='<sheet name="'+s.name+'" sheetId="'+n+'" r:id="rId'+n+'"/>';rels+='<Relationship Id="rId'+n+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+n+'.xml"/>';
    zip.file("xl/worksheets/sheet"+n+".xml",s.x,{createFolders:false})});
  wb+='</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';rels+='<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  zip.file("[Content_Types].xml",ct+'</Types>',{createFolders:false});
  zip.file("_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',{createFolders:false});
  zip.file("xl/workbook.xml",wb,{createFolders:false});zip.file("xl/_rels/workbook.xml.rels",rels,{createFolders:false});
  zip.file("xl/styles.xml",stylesXml(font,accent).replace("__DXFS__",dxfXml(dx)),{createFolders:false});
  return zip.generateAsync({type:"blob",compression:"DEFLATE",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})};

/* a plain workbook (any sheets of rows) in the same look, for exports that other people edit in Excel */
X.simple=function(list){
  var zip=new JSZip(),n=list.length,ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    wb='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>',
    rels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
  list.forEach(function(s,i){var k=i+1;ct+='<Override PartName="/xl/worksheets/sheet'+k+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    wb+='<sheet name="'+xe(s.name)+'" sheetId="'+k+'" r:id="rId'+k+'"/>';rels+='<Relationship Id="rId'+k+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+k+'.xml"/>';
    var rows=s.rows.map(function(r,j){return j===0&&s.header!==false?hdrRow(r):r.map(function(c){return typeof c==="object"&&c&&c.date!=null?D(c.date):c})});
    zip.file("xl/worksheets/sheet"+k+".xml",sheetXml({rows:rows,cols:s.cols,freeze:[1,0],filter:s.rows.length>1?"A1:"+colL(s.rows[0].length-1)+s.rows.length:null,first:i===0}),{createFolders:false})});
  zip.file("[Content_Types].xml",ct+'</Types>',{createFolders:false});
  zip.file("_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',{createFolders:false});
  zip.file("xl/workbook.xml",wb+'</sheets></workbook>',{createFolders:false});zip.file("xl/_rels/workbook.xml.rels",rels+'<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',{createFolders:false});
  zip.file("xl/styles.xml",stylesXml("Calibri","2F5597").replace("__DXFS__",dxfXml([])),{createFolders:false});
  return zip.generateAsync({type:"blob",compression:"DEFLATE",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})};

/* ================= reader ================= */
function colIdx(ref){var m=/^([A-Z]+)/.exec(ref)[1],n=0;for(var i=0;i<m.length;i++)n=n*26+(m.charCodeAt(i)-64);return n-1}
function xml(t){return new DOMParser().parseFromString(t,"application/xml")}
function tags(el,t){return Array.prototype.slice.call(el.getElementsByTagNameNS("*",t))}
function txt(el){return tags(el,"t").filter(function(t){return !t.parentNode||t.parentNode.localName!=="rPh"}).map(function(t){return t.textContent}).join("")}
X.read=function(buf){
  return JSZip.loadAsync(buf).then(function(zip){
    /* a small file can unpack to gigabytes and freeze the page */
    var big=0;zip.forEach(function(p,f){big+=(f._data&&f._data.uncompressedSize)||0});if(big>6e8)throw new Error("This Excel file is too big to open here.");
    var get=function(n){var f=zip.file(n);return f?f.async("string"):Promise.resolve("")};
    return Promise.all([get("xl/workbook.xml"),get("xl/_rels/workbook.xml.rels"),get("xl/sharedStrings.xml"),get("xl/styles.xml")]).then(function(r){
      if(!r[0])throw new Error("NOTXLSX");
      var wb=xml(r[0]),rels=xml(r[1]),sst=r[2]?tags(xml(r[2]),"si").map(txt):[],shs=tags(wb,"sheet");
      /* cell look (indent, bold) helps the plan importer find the outline of a plan; kept off the row keys */
      var XF=[];try{if(r[3]){var stx=xml(r[3]),fb=tags(tags(stx,"fonts")[0]||stx,"font").map(function(f){return tags(f,"b").length>0}),cx=tags(stx,"cellXfs")[0];
        var fl=tags(tags(stx,"fills")[0]||stx,"fill").map(function(f){var p=tags(f,"patternFill")[0],t=p&&p.getAttribute("patternType"),fg=p&&tags(p,"fgColor")[0],rgb=fg&&(fg.getAttribute("rgb")||"");return t&&t!=="none"&&!/^(FF)?FFFFFF$/i.test(rgb)?(rgb||(fg&&("t"+(fg.getAttribute("theme")||"")+"/"+(fg.getAttribute("tint")||"")))||t):false});
        if(cx)tags(cx,"xf").forEach(function(x){var al=tags(x,"alignment")[0];XF.push({i:al?+(al.getAttribute("indent")||0):0,b:!!fb[+(x.getAttribute("fontId")||0)],fill:fl[+(x.getAttribute("fillId")||0)]||false})})}}catch(e){XF=[]}
      return Promise.all(shs.map(function(sh){
        var rid=sh.getAttribute("r:id")||sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id");
        var rel=tags(rels,"Relationship").filter(function(x){return x.getAttribute("Id")===rid})[0];if(!rel)return {name:sh.getAttribute("name"),rows:{}};
        var target=rel.getAttribute("Target");target=target.charAt(0)==="/"?target.slice(1):"xl/"+target;
        return get(target).then(function(sx){var rows={},fm={},sd=xml(sx),hc={},mg=[];Object.defineProperty(rows,"$f",{value:fm,enumerable:false});
          /* hidden sheets and columns, merged cells and filled cells help the plan importer; kept off the row keys */
          var st=sh.getAttribute("state");Object.defineProperty(rows,"$hidden",{value:st==="hidden"||st==="veryHidden",enumerable:false});
          tags(sd,"col").forEach(function(c){if(c.getAttribute("hidden")==="1"||c.getAttribute("hidden")==="true")for(var k=+c.getAttribute("min");k<=+c.getAttribute("max")&&k<16384;k++)hc[k-1]=1});
          tags(sd,"mergeCell").forEach(function(m){var p=(m.getAttribute("ref")||"").split(":");if(p.length===2)mg.push({r1:+/\d+$/.exec(p[0])[0],c1:colIdx(p[0]),r2:+/\d+$/.exec(p[1])[0],c2:colIdx(p[1])})});
          Object.defineProperty(rows,"$hc",{value:hc,enumerable:false});Object.defineProperty(rows,"$m",{value:mg,enumerable:false});
          tags(sd,"c").forEach(function(c){var ref=c.getAttribute("r"),t=c.getAttribute("t"),v=tags(c,"v")[0],val="",si=c.getAttribute("s");
            if(t==="s")val=v?sst[+v.textContent]:"";else if(t==="inlineStr")val=txt(c);else if(t==="str"||t==="e")val=v?v.textContent:"";else if(t==="b")val=v?(v.textContent==="1"?"TRUE":"FALSE"):"";else val=v&&v.textContent!==""?Number(v.textContent):"";
            var rr=+/\d+$/.exec(ref)[0],cc=colIdx(ref),xf=si!=null&&XF[+si];if(xf&&(xf.i||xf.b||xf.fill))(fm[rr]=fm[rr]||{})[cc]=xf;
            if(val==="")return;(rows[rr]=rows[rr]||{})[cc]=val});
          return {name:sh.getAttribute("name"),rows:rows}})})).then(function(list){var out={};list.forEach(function(s){try{Object.defineProperty(s.rows,"$name",{value:s.name,enumerable:false})}catch(e){}out[(s.name||"").trim().toLowerCase()]=s.rows});return out})})})};

/* a sheet laid out as a table: find the header row, return records keyed by lower-case header */
function table(rows){
  if(!rows)return {recs:[],H:{}};
  var R=Object.keys(rows).map(Number).sort(function(a,b){return a-b}),hr=-1;
  for(var i=0;i<Math.min(R.length,6);i++){if(Object.keys(rows[R[i]]).length>=2){hr=R[i];break}}
  if(hr<0)return {recs:[],H:{}};
  var H={};Object.keys(rows[hr]).forEach(function(c){H[String(rows[hr][c]).trim().toLowerCase()]=+c});
  var recs=[];R.forEach(function(r){if(r<=hr)return;recs.push({row:r,get:function(n){var c=H[n];if(c==null)return "";var v=rows[r][c];return v==null?"":v}})});
  return {recs:recs,H:H}}
var yes=function(v){return /^(y|yes|true|1)$/i.test(String(v).trim())};
var str=function(v){return v==null?"":String(v).trim()};
var strs=function(a){return Array.isArray(a)?a.filter(function(x){return typeof x==="string"}).slice(0,500):[]};

/* a master file saved by this app: Projects and Tasks sheets plus its Settings (or Phases / Timeline) sheet; a plan that only happens to have sheets named Projects and Tasks is not one */
X.isMaster=function(sh){if(!sh||!sh.projects||!sh.tasks)return false;if(sh.settings||sh.phases||sh.timeline)return true;var r=sh.projects[1]||sh.projects[Object.keys(sh.projects)[0]]||{},h=Object.keys(r).map(function(k){return String(r[k]).toLowerCase()});return h.indexOf("rag")>=0||h.indexOf("rag comment")>=0};
X.fromSheets=function(sh){
  if(X.isMaster(sh))return fromMaster(sh);
  if(sh.plan)return fromLegacy(sh.plan);
  throw new Error('This Excel file is not a Project Roadmap file. It needs the sheets Projects and Tasks (saved by this app) or a tab named "Plan" (the older template).')};

function fromMaster(sh){
  var warn=[],db=PR.emptyDb(),S0=db.settings,byName={},fv=1,marks=[];
  function proj(name){var k=name.toLowerCase();if(!byName[k]){var p=PR.newProject(name);p.id=PR.hid("p|"+name);p.phases=[];p.updated=null;byName[k]=p;db.projects.push(p)}return byName[k]}
  /* settings */
  table(sh.settings).recs.forEach(function(r){var k=str(r.get("setting")).toLowerCase(),v=str(r.get("value"));
    if(k==="formatversion")fv=+v||1;else if(k==="savemarks")marks=v.split(/\s+/).filter(function(x){return /^[a-z0-9]{4,24}$/.test(x)}).slice(-200);
    else if(k==="weekend"){S0.weekend=v.split(/[,; ]+/).map(function(x){return ["sun","mon","tue","wed","thu","fri","sat"].indexOf(x.slice(0,3).toLowerCase())}).filter(function(x){return x>=0})}
    else if(k==="durationunit")S0.durUnit=/cal/i.test(v)?"cal":"work";else if(k==="autolink")S0.autoLink=!/^(no|false|0)$/i.test(v);else if(k==="reminddays"&&v!==""&&!isNaN(+v))S0.remindDays=Math.max(0,Math.round(+v));
    else if(k==="holiday"&&v){var hd=PR.parseDate(r.get("value"),null,"");if(hd!=null)S0.holidays.push({d:hd,name:str(r.get("extra 1"))})}
    else if(k==="sitewarn"&&v!==""&&!isNaN(+v))S0.siteWarn=Math.max(0,Math.min(100,Math.round(+v)));
    else if(k==="siteview"&&v){try{var sv=JSON.parse(str(r.get("extra 1")));S0.siteViews.push({id:sv.id||PR.hid("sv|"+v),name:v,blds:strs(sv.blds),lines:strs(sv.lines),projs:strs(sv.projs),months:Math.max(1,Math.min(60,Math.round(+sv.months)||12)),flip:!!sv.flip,newm:sv.newm!==false})}catch(e){warn.push('Settings: the saved site view "'+v+'" could not be read.')}}
    else if(k==="itemlabel"&&v)S0.itemLabel=v;else if(k==="currency")S0.currency=v;else if(k==="style"&&v)S0.style=v;else if(k==="autosavesec"&&+v>=5)S0.autosaveSec=Math.round(+v);
    else if(k==="team"&&v){if(!S0._t){S0.teams=[];S0._t=1}S0.teams.push(v)}else if(k==="company"&&v){if(!S0._c){S0.companies=[];S0._c=1}S0.companies.push(v)}
    else if(k==="stage"&&v){if(!S0._s){S0.stages=[];S0._s=1}S0.stages.push({name:v,fill:str(r.get("extra 1"))||"A5A5A5",text:str(r.get("extra 2"))||"FFFFFF"})}
    else if(k==="field"&&v){S0.fields.push({id:str(r.get("extra 3"))||PR.hid("f|"+v),name:v,type:/^(number|date|list)$/.test(str(r.get("extra 1")))?str(r.get("extra 1")):"text",options:str(r.get("extra 2")).split(",").map(function(x){return x.trim()}).filter(Boolean)})}});
  delete S0._t;delete S0._c;delete S0._s;
  table(sh.projects).recs.forEach(function(r){var n=str(r.get("project"));if(!n)return;var p=proj(n);p.company=str(r.get("company"));p.site=str(r.get("site"));p.owner=str(r.get("owner"));p.notes=str(r.get("notes"));p.updated=PR.parseDate(r.get("last updated"),warn,n+", last updated");
    if(str(r.get("id")))p.id=str(r.get("id"));p.rag={green:"G",amber:"A",red:"R",g:"G",a:"A",r:"R"}[str(r.get("rag")).toLowerCase()]||"";p.ragNote=str(r.get("rag comment"));p.kind=/small/i.test(str(r.get("type")))?"small":"";p.size=/very large/i.test(str(r.get("type")))?"xl":p.kind==="small"?"small":"";p.program=str(r.get("program"));p.rows=/task/i.test(str(r.get("rows")))?"task":"";p.folder=str(r.get("folder"));p.highlights=str(r.get("highlights"));p.ragAt=PR.parseDate(r.get("rag date"),warn,n+", RAG date")});
  var ph=table(sh.phases).recs.map(function(r){var lg=r.get("lag (work days)");return {p:str(r.get("project")),o:+r.get("#")||0,n:str(r.get("phase")),s:str(r.get("short name")),st:str(r.get("stage")),c:yes(r.get("critical")),id:str(r.get("id")),af:str(r.get("starts after")),lag:num(lg)?Math.round(lg):(+lg||0)}}).filter(function(x){return x.p&&x.n});
  ph.sort(function(a,b){return a.o-b.o});ph.forEach(function(x){var p=proj(x.p);if(!p.phases.some(function(q){return q.name.toLowerCase()===x.n.toLowerCase()}))p.phases.push({id:x.id||PR.hid("ph|"+p.name+"|"+x.n),name:x.n,short:x.s||x.n,stage:x.st||"Other",crit:x.c,after:"",lag:x.lag,_af:x.af})});
  db.projects.forEach(function(p){p.phases.forEach(function(q){if(q._af){var j=phIdx(p,q._af);if(j>=0&&p.phases[j]!==q)q.after=p.phases[j].id;else warn.push(p.name+", "+q.name+': starts after "'+q._af+'", which is not a phase of this project.')}delete q._af})});
  function phIdx(p,n){n=String(n||"").trim().toLowerCase();if(!n)return -1;for(var i=0;i<p.phases.length;i++)if(p.phases[i].id.toLowerCase()===n||p.phases[i].name.toLowerCase()===n)return i;for(var j=0;j<p.phases.length;j++)if((p.phases[j].short||"").toLowerCase()===n)return j;return -1}
  function item(p,name,id){var k=name.toLowerCase(),f=id?p.items.filter(function(m){return m.id===id})[0]:null;if(!f)f=p.items.filter(function(m){return m.name.toLowerCase()===k})[0];if(!f){f=PR.newItem(p,name);f.id=id||PR.hid("i|"+p.name+"|"+name);f.ph=[];p.items.push(f)}return f}
  var fieldCols=S0.fields.map(function(f){return f.name.toLowerCase()});
  table(sh["site equipment"]).recs.forEach(function(r){var nm=str(r.get("machine"));if(!nm)return;var b=str(r.get("building"));db.assets.push({id:str(r.get("id"))||PR.hid("a|"+b+"|"+nm),name:nm,bld:b,line:str(r.get("line / area")),code:str(r.get("code / room")),notes:str(r.get("notes")),retire:PR.parseDate(r.get("out of service from"),warn,nm+", out of service from")})});
  function assetBy(t){t=String(t||"").trim().toLowerCase();if(!t)return null;return db.assets.filter(function(a){return ((a.bld?a.bld+" / ":"")+a.name).toLowerCase()===t})[0]||db.assets.filter(function(a){return a.name.toLowerCase()===t})[0]||null}
  table(sh["site stops"]).recs.forEach(function(r){var a=assetBy((str(r.get("building"))?str(r.get("building"))+" / ":"")+str(r.get("machine")))||assetBy(r.get("machine"));if(!a){if(str(r.get("machine")))warn.push('Site stops: "'+str(r.get("machine"))+'" is not in Site equipment.');return}
    var s1=PR.parseDate(r.get("stop from"),warn,a.name+", stop from"),e1=PR.parseDate(r.get("stop to"),warn,a.name+", stop to");if(s1==null&&e1==null)return;if(s1==null)s1=e1;if(e1==null)e1=s1;if(e1<s1){var t0=s1;s1=e1;e1=t0}
    db.astops.push({id:str(r.get("id"))||PR.hid("as|"+a.id+"|"+s1),a:a.id,s:s1,e:e1,why:str(r.get("reason"))})});
  table(sh.items).recs.forEach(function(r){var pn=str(r.get("project")),nm=str(r.get("item"));if(!pn||!nm)return;var p=proj(pn),m=item(p,nm,str(r.get("id"))),w=pn+", "+nm;
    m.loc=str(r.get("area / line"));m.vendor=str(r.get("vendor"));var b=r.get("budget"),s=r.get("spent");m.budget=PR.toNum(b);m.spent=PR.toNum(s);m.lead=str(r.get("lead"));m.out=str(r.get("replaces / comes out"));
    m.stops=str(r.get("stops site machines")).split(";").map(function(x){var a=assetBy(x);if(x.trim()&&!a)warn.push(w+': stops "'+x.trim()+'", which is not in Site equipment.');return a&&a.id}).filter(Boolean);m.stopFrom=PR.parseDate(r.get("stop from"),warn,w+", stop from");m.stopTo=PR.parseDate(r.get("stop to"),warn,w+", stop to");m.notes=str(r.get("notes"));
    S0.fields.forEach(function(f){var nl=f.name.toLowerCase(),clash=["project","item","area / line","vendor","budget","spent","lead","replaces / comes out","stop from","stop to","notes"].indexOf(nl)>=0,v=clash?r.get(nl+" (custom)"):r.get(nl);if(!clash&&(v===""||v==null))v=r.get(nl+" (custom)");if(v===""||v==null)return;m.cf[f.id]=f.type==="date"?PR.parseDate(v,warn,w+", "+f.name):f.type==="number"?(num(v)?v:+v||null):str(v)})});
  var links=[];
  table(sh.tasks).recs.forEach(function(r){var pn=str(r.get("project")),nm=str(r.get("item")),pnm=str(r.get("phase"));if(!pn||!nm||!pnm)return;
    var p=proj(pn),m=item(p,nm,str(r.get("item id"))),w=pn+", "+nm+", "+pnm,pid=str(r.get("phase id")),k=pid?PR.findPhase(p,pid):-1;if(k<0)k=p.phases.map(function(x){return x.name.toLowerCase()}).indexOf(pnm.toLowerCase());
    if(k<0){p.phases.push({id:pid||PR.hid("ph|"+p.name+"|"+pnm),after:"",lag:0,name:pnm,short:pnm,stage:str(r.get("stage (auto)"))||"Other",crit:yes(r.get("critical (auto)"))});k=p.phases.length-1}
    while(m.ph.length<p.phases.length)m.ph.push(PR.blankPh());
    var q=m.ph[k];q.s=PR.parseDate(r.get("start"),warn,w+", start");q.e=PR.parseDate(r.get("end"),warn,w+", end");
    if(PR.num(q.s)&&!PR.num(q.e))q.e=q.s;if(PR.num(q.e)&&!PR.num(q.s))q.s=q.e;
    if(PR.num(q.s)&&q.e<q.s){warn.push(w+": end is before start, so the two dates were swapped.");var t=q.s;q.s=q.e;q.e=t}
    var st=str(r.get("status")),hit=PR.STATUSES.filter(function(x){return x.toLowerCase()===st.toLowerCase()})[0];q.status=hit||"";if(st&&!hit)warn.push(w+': status "'+st+'" is not one of '+PR.STATUSES.join(", ")+", so it is left blank.");
    var pc=r.get("% done");q.pct=num(pc)?pc:(pc!==""&&!isNaN(+pc)?+pc:null);q.exec=str(r.get("executed by"));q.co=str(r.get("company"));q.teams=PR.splitTeams(r.get("teams"),S0.teams);
    q.ref=str(r.get("ref no."));q.notes=str(r.get("notes"));q.bs=PR.parseDate(r.get("baseline start"),warn,w+", baseline start");q.be=PR.parseDate(r.get("baseline end"),warn,w+", baseline end");
    var wf=str(r.get("waits for"));if(wf)links.push({p:p,q:q,t:wf,lag:+r.get("wait lag (work days)")||0,w:w})});
  links.forEach(function(L){var m2=null,k2=-1;/* item and phase names may hold " / " themselves (SAT / commissioning): try every place to cut */
    for(var cut=L.t.lastIndexOf(" / ");cut>0&&k2<0;cut=L.t.lastIndexOf(" / ",cut-1)){var inm=L.t.slice(0,cut).trim().toLowerCase(),mx=L.p.items.filter(function(m){return m.name.toLowerCase()===inm})[0],kx=mx?phIdx(L.p,L.t.slice(cut+3)):-1;if(kx>=0){m2=mx;k2=kx}}
    if(k2<0){warn.push(L.w+': waits for "'+L.t+'", which was not found. Write it as Item / Phase.');return}L.q.link={m:m2.id,p:L.p.phases[k2].id,lag:Math.round(L.lag)}});
  /* registers */
  var has={};PR.REGS.forEach(function(g){var d=PR.REG[g],T=sh[d.sheet.toLowerCase()];has[g]=!!T;var dup={};
    table(T).recs.forEach(function(r){var pn=str(r.get("project")),tk=g==="actions"?"action":d.cols.filter(function(c){return c.k===d.titleKey})[0].l.toLowerCase(),tx=str(r.get(tk));if(!pn)return;
      var any=d.cols.some(function(c){return !c.calc&&str(r.get(c.l.toLowerCase()))});if(!any)return;var p=proj(pn),inm=str(r.get("item")),it=inm?item(p,inm):null,w=pn+", "+d.one+" "+(tx||"");
      var rec=PR.newRec(g,it?it.id:"","");var pk=phIdx(p,r.get("phase"));if(str(r.get("phase"))&&pk<0)warn.push(w+': phase "'+str(r.get("phase"))+'" is not in this project.');rec.phase=pk>=0?p.phases[pk].id:"";
      d.cols.forEach(function(c){if(c.calc)return;var v=r.get(c.l.toLowerCase());if(c.t==="date")rec[c.k]=PR.parseDate(v,warn,w+", "+c.l);else if(c.t==="num"){var n=num(v)?v:(v!==""&&!isNaN(+v)?+v:null);rec[c.k]=n==null?null:Math.max(c.min,Math.min(c.max,Math.round(n)))}
        else if(c.t==="status"){var sv=str(v),hit=d.statuses.filter(function(x){return x.toLowerCase()===sv.toLowerCase()})[0];if(sv&&!hit)warn.push(w+': status "'+sv+'" is not one of '+d.statuses.join(", ")+".");rec[c.k]=hit||d.statuses[0]}else rec[c.k]=str(v)});
      rec.notes=str(r.get("notes"));if(g==="changes"&&!str(r.get("opened")))rec.opened=null;
      var base="r|"+g+"|"+pn+"|"+tx,n=dup[base]=(dup[base]||0)+1;rec.id=str(r.get("id"))||PR.hid(base+"|"+n);PR.list(p,g).push(rec)})});
  table(sh.activity).recs.forEach(function(r){var wh=str(r.get("when")),t=Date.parse(wh.replace(" ","T")+":00Z");if(!wh||isNaN(t))return;db.log.push({id:str(r.get("id"))||PR.hid("l|"+wh+"|"+str(r.get("what"))),at:t,by:str(r.get("who")),proj:str(r.get("project")),what:str(r.get("what"))})});
  db.projects.forEach(function(p){if(!p.phases.length)p.phases=PR.newProject("x").phases;if(!p.updated)p.updated=TODAY});
  PR.fixShape(db);return {db:db,warnings:warn,format:"master",fv:fv,has:has,marks:marks}}

/* the older one-sheet template: a Plan tab with a Phase list and one block per machine */
function fromLegacy(rows){
  var warn=[],R=Object.keys(rows).map(Number).sort(function(a,b){return a-b});
  var cell=function(r,c){var x=(rows[r]||{})[c];return x==null?"":x},s=function(r,c){return String(cell(r,c)).trim()},low=function(r,c){return s(r,c).toLowerCase()};
  var pr=-1,pcI=-1;R.some(function(r){for(var c in rows[r]){if(/^phase list/i.test(String(rows[r][c]).trim())){pr=r;pcI=+c;return true}}return false});
  if(pr<0)throw new Error('Could not find the "Phase list" table on the Plan tab.');
  var phases=[];for(var r=pr+1;r<pr+40&&s(r,pcI);r++)phases.push({name:s(r,pcI),short:s(r,pcI+1)||s(r,pcI),stage:s(r,pcI+2)||"Other",crit:/^y/i.test(s(r,pcI+3))});
  var NP=phases.length;if(!NP)throw new Error("The Phase list is empty.");
  var db=PR.emptyDb(),P=PR.newProject("Imported project");P.phases=phases;P.updated=null;
  R.forEach(function(r){if(r>pr+NP)return;var k=low(r,0);
    if(k==="project")P.name=s(r,1)||P.name;else if(k==="company")P.company=s(r,1);else if(k==="site")P.site=s(r,1);else if(k==="prepared by")P.owner=s(r,1);
    else if(k==="style")db.settings.style=s(r,1)||"Classic";else if(k==="last updated")P.updated=PR.parseDate(cell(r,1),warn,"Last updated")});
  if(!P.updated)P.updated=TODAY;
  var hr=-1,H={};R.some(function(r){if(r<=pr)return false;var names={};for(var c in rows[r])names[String(rows[r][c]).trim().toLowerCase()]=+c;if("phase" in names&&"start" in names&&"end" in names){hr=r;H=names;return true}return false});
  if(hr<0)throw new Error("Could not find the machine table header (Phase, Start, End) on the Plan tab.");
  var col=function(n){return n in H?H[n]:-1},cS=col("start"),cE=col("end"),cSt=col("status"),cX=col("executed by"),cCo=col("company"),cT=col("teams attending"),cN=col("phase notes");
  var labC=col("machine details");if(labC<0)labC=0;var valC=labC+1,lastRow=R.length?R[R.length-1]:hr;
  for(var r0=hr+1;r0<=lastRow;r0++){if(low(r0,labC)!=="machine")continue;var name=s(r0,valC);if(!name){r0+=NP-1;continue}
    var f={};for(var k=0;k<NP+2;k++){var lb=low(r0+k,labC);if(k>0&&lb==="machine")break;if(lb&&!(lb in f))f[lb]=cell(r0+k,valC)}
    var gv=function(l){return l in f?f[l]:""},m=PR.newItem(P,name);m.id=PR.hid("i|"+P.name+"|"+name);var bud=gv("budget (eur)");m.budget=PR.toNum(bud);m.loc=String(gv("building / line")).trim();m.vendor=String(gv("vendor")).trim();
    m.out=String(gv("comes out / replaces")).trim();m.lead=String(gv("lead")).trim();m.notes=String(gv("notes")).trim();
    m.stopFrom=PR.parseDate(gv("production stop from"),warn,name+", production stop from");m.stopTo=PR.parseDate(gv("production stop to"),warn,name+", production stop to");
    for(var i=0;i<NP;i++){var rr=r0+i,p=m.ph[i];p.s=cS<0?null:PR.parseDate(cell(rr,cS),warn,name+", "+phases[i].name+" start");p.e=cE<0?null:PR.parseDate(cell(rr,cE),warn,name+", "+phases[i].name+" end");
      var st=cSt<0?"":s(rr,cSt);p.status=PR.STATUSES.filter(function(x){return x.toLowerCase()===st.toLowerCase()})[0]||"";p.exec=cX<0?"":s(rr,cX);p.co=cCo<0?"":s(rr,cCo);
      p.teams=cT<0?[]:s(rr,cT).split(/[,;]/).map(function(t){return t.trim()}).filter(Boolean);p.notes=cN<0?"":s(rr,cN);
      if(num(p.s)&&!num(p.e))p.e=p.s;if(num(p.e)&&!num(p.s))p.s=p.e;if(num(p.s)&&num(p.e)&&p.e<p.s){var t=p.s;p.s=p.e;p.e=t}}
    P.items.push(m);r0+=NP-1}
  if(!P.items.length)throw new Error("No machines found on the Plan tab.");
  P.id=PR.hid("p|"+P.name);P.phases.forEach(function(q){q.id=PR.hid("ph|"+P.name+"|"+q.name);q.after="";q.lag=0});db.projects=[P];PR.fixShape(db);return {db:db,warnings:warn,format:"legacy",fv:0,has:{}}}

X.parse=function(buf){return X.read(buf).then(X.fromSheets)};
})();
