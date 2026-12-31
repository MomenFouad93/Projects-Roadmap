/* Project Roadmap: English / Chinese (simplified). The app is written in English; in Chinese mode every text on screen
   (labels, buttons, messages, dialogs, tooltips, print and PowerPoint exports) is swapped for its Chinese text from js/i18n-zh.js.
   What people type (project names, notes, minutes) is not changed. The master Excel file stays the same in both languages. */
(function(){
"use strict";
var PR=window.PR=window.PR||{},KEY="prn-lang";
var lang="en";try{lang=localStorage.getItem(KEY)||((navigator.language||"").toLowerCase().indexOf("zh")===0?"zh":"en")}catch(e){}
if(lang!=="zh")lang="en";
PR.lang=lang;
var I=PR.i18n={lang:lang};
I.set=function(l){try{localStorage.setItem(KEY,l)}catch(e){}PR._updating=true;try{if(PR.store&&PR.db&&PR.db.projects.length&&PR.store.saveDraft){var p=PR.store.saveDraft();if(p&&p.then){p.then(function(){location.reload()},function(){location.reload()});setTimeout(function(){location.reload()},1500);return}}}catch(e){}location.reload()};
PR.t=function(s){return s};
/* the switch in the top bar shows the other language */
function langBtn(){var b=document.getElementById("langBtn");if(!b)return;b.textContent=lang==="zh"?"EN":"中文";b.title=lang==="zh"?"Switch to English":"切换到中文";b.setAttribute("data-noi18n","");b.onclick=function(){I.set(lang==="zh"?"en":"zh")}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",langBtn);else langBtn();
document.documentElement.lang=lang==="zh"?"zh-CN":"en";
if(lang!=="zh")return;

var Z=window.PR_ZH||{exact:{},tpl:[]},EX=Z.exact,cache=new Map(),LEX={};Object.keys(EX).forEach(function(k){var l=k.toLowerCase();if(LEX[l]==null)LEX[l]=EX[k]});delete LEX.sat;/* SAT is site acceptance testing, not Saturday */
var normS=function(s){return s.replace(/\s+/g," ").trim()};
/* templates: "Imported {0} projects" -> regex; the Chinese side may reorder {0} {1} */
var TP=(Z.tpl||[]).map(function(p){var src=normS(p[0]),parts=src.split(/(\{\d+\})/),ids=[],re="",lit="";
  parts.forEach(function(x,j){var m=/^\{(\d+)\}$/.exec(x);if(m){ids.push(+m[1]);var pl=j>0&&/[a-z]$/i.test(parts[j-1])&&!/^[a-z]/i.test(parts[j+1]||"");re+=pl?"((?:e?s)?)":"(.+?)"}else{re+=x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");if(x.length>lit.length)lit=x}});
  return {re:new RegExp("^"+re+"$"),rei:new RegExp("^"+re+"$","i"),ids:ids,dst:p[1],lit:lit.trim(),len:src.replace(/\{\d+\}/g,"").length}}).sort(function(a,b){return b.len-a.len||b.ids.length-a.ids.length});
function sub(v){var x=normS(v);if(!x)return v;var e=EX[x];if(e!=null)return e;if(/^[\d\s.,:%+\-–\/()]*$/.test(x))return v;var t=tpl(x);if(t!=null)return t;t=dates(x);if(t!=null)return t;if(/; |\s[|·]\s/.test(x)){t=tr(x);if(t!==x)return t}return v}
function tpl(s){var caps=/[A-Z]{2}/.test(s)&&s===s.toUpperCase(),ls=caps?s.toLowerCase():s;for(var i=0;i<TP.length;i++){var T=TP[i];if(T.lit&&ls.indexOf(caps?T.lit.toLowerCase():T.lit)<0)continue;var m=(caps?T.rei:T.re).exec(s);if(!m)continue;
    if(T.len<6&&T.ids.some(function(id,k){var v=m[k+1];return /[a-z]{2,} [a-z]{2,}/i.test(v)&&!/[\u3400-\u9fff]/.test(sub(v))}))continue;
    var val={};T.ids.forEach(function(id,k){var v=m[k+1];val[id]=typed(null,v)?v:sub(v)});return T.dst.replace(/\{(\d+)\}/g,function(_,d){return val[d]!=null?val[d]:""})}return null}
function tr(s){if(s==null)return s;if(typeof s==="string"&&s.indexOf("\n")>0&&/\S\n\s*\S/.test(s))return s.split("\n").map(function(l){return tr(l)}).join("\n");var x=normS(String(s));if(!x)return s;if(cache.has(x))return keepWs(s,cache.get(x));
  var out=EX[x];if(out==null&&/[A-Z]{2}/.test(x)&&x===x.toUpperCase())out=LEX[x.toLowerCase()];if(out==null)out=dates(x);if(out==null){var y=inl(x);out=EX[y];if(out==null)out=tpl(y);if(out==null&&y!==x)out=y}
  if(out==null){var sp=/\s+[|·]\s+|; /.exec(x);if(sp){var bits=x.split(/(\s+[|·]\s+|; )/),ch=false;bits=bits.map(function(b,i){if(i%2)return b==="; "?"；":b;var o=tr(b);if(o!==b)ch=true;return o});if(ch)out=bits.join("")}}if(out==null&&/[.!?。] +[A-Z"“(]/.test(x)){var ss=x.split(/(?<=[.!?。])\s+(?=[A-Z"“(])/);if(ss.length>1){var ch2=false,o3=[],i0=0;
    while(i0<ss.length){var got=false;for(var j0=ss.length;j0>i0;j0--){if(i0===0&&j0===ss.length)continue;var cand=ss.slice(i0,j0).join(" "),o=tr(cand);if(o!==cand){o3.push(o);ch2=true;i0=j0;got=true;break}}if(!got){o3.push(ss[i0]);i0++}}
    if(ch2)out=o3.join(" ").replace(/([。！？]) /g,"$1")}}
  if(out==null)out=x;
  if(cache.size>20000)cache.clear();cache.set(x,out);return keepWs(s,out)}
function keepWs(orig,out){if(out===normS(orig))return orig;var a=/^\s*/.exec(orig)[0],b=/\s*$/.exec(orig)[0];return (a?" ":"")+out+(b&&!/[。！？：；，、）]$/.test(out)?" ":"")}
PR.t=function(s){return tr(s)};
I.t=tr;

/* ---------- dates in Chinese ---------- */
var MZ=["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"],DZ=["周日","周一","周二","周三","周四","周五","周六"];
var MEN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],MENL=["January","February","March","April","May","June","July","August","September","October","November","December"],DEN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function mi(s){var i=MEN.indexOf(s);if(i<0)i=MENL.indexOf(s);return i}
function dates(s){var m;
  if((m=/^(\d{1,2}) ([A-Z][a-z]{2,8}) (\d{4})$/.exec(s))&&mi(m[2])>=0)return m[3]+"年"+(mi(m[2])+1)+"月"+(+m[1])+"日";
  if((m=/^(\d{1,2}) ([A-Z][a-z]{2,8})$/.exec(s))&&mi(m[2])>=0)return (mi(m[2])+1)+"月"+(+m[1])+"日";
  if((m=/^([A-Z][a-z]{2,8}) (\d{4})$/.exec(s))&&mi(m[1])>=0)return m[2]+"年"+(mi(m[1])+1)+"月";
  if((m=/^([A-Z][a-z]{2,8}) '?(\d{2})$/.exec(s))&&mi(m[1])>=0)return "20"+m[2]+"年"+(mi(m[1])+1)+"月";
  if((m=/^([A-Z][a-z]{2})$/.exec(s))&&mi(m[1])>=0)return MZ[mi(m[1])];
  if((m=/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d{2}\/\d{2}\/\d{2})$/.exec(s)))return DZ[DEN.indexOf(m[1])]+" "+m[2];
  if((m=/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/.exec(s)))return DZ[DEN.indexOf(m[1])];
  if((m=/^(\d{1,2})月 (\d{4})$/.exec(s)))return m[2]+"年"+m[1]+"月";
  if((m=/^Q([1-4]) (\d{4})$/.exec(s)))return m[2]+"年第"+m[1]+"季度";
  if((m=/^W(?:k|eek)? ?(\d{1,2})$/.exec(s)))return "第"+m[1]+"周";
  return null}
I.dates=dates;
/* English dates inside a longer text (from code that writes the date itself) */
var MR="Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";
function inl(s){return s.replace(new RegExp("\\b(\\d{1,2}) ("+MR+")(?: (\\d{4}))?\\b","g"),function(_,d,m,y){return (y?y+"年":"")+(MEN.indexOf(m)+1)+"月"+(+d)+"日"}).replace(new RegExp("\\b("+MR+") (\\d{4})\\b","g"),function(_,m,y){return y+"年"+(MEN.indexOf(m)+1)+"月"})}
/* the app's own date formats, already in Chinese */
var num=function(v){return typeof v==="number"&&!isNaN(v)},dt=function(n){return new Date(n*864e5)};
if(PR.MON){for(var k=0;k<12;k++)PR.MON[k]=MZ[k];for(k=0;k<7;k++)PR.DOW[k]=DZ[k]}
PR.fmt=function(n){if(!num(n))return "";var x=dt(n);return (x.getUTCMonth()+1)+"月"+x.getUTCDate()+"日"};
PR.fmtY=function(n){if(!num(n))return "";var x=dt(n);return x.getUTCFullYear()+"年"+(x.getUTCMonth()+1)+"月"+x.getUTCDate()+"日"};
PR.fmtP=function(n){if(!num(n))return "";var x=dt(n);return DZ[x.getUTCDay()]+" "+("0"+x.getUTCDate()).slice(-2)+"/"+("0"+(x.getUTCMonth()+1)).slice(-2)+"/"+String(x.getUTCFullYear()).slice(2)};

/* ---------- the page ---------- */
var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,CODE:1,PRE:1,NOSCRIPT:1};
var ATTR=["title","placeholder","aria-label","data-tip","alt"];
var done=new WeakMap();
function skip(el){for(var e=el;e&&e.nodeType===1;e=e.parentNode){if(SKIP[e.tagName]||e.isContentEditable||(e.hasAttribute&&e.hasAttribute("data-noi18n")))return true}return false}
/* what people typed (project, machine, action names …) is shown as typed, even when it matches a word of the app */
var US=null,UST=0,UDB=null,EN={status:1,statusText:1,area:1,stage:1,kind:1,type:1,rag:1,size:1,rows:1,unit:1,impact:1,prob:1,sev:1,cat:1,phases:1,settings:1,id:1,item:1,phase:1,by:1,at:1,src:1,ext:1,mime:1,fmt:1,lang:1};
function userSet(){var now=Date.now();if(US&&UDB===PR.db&&now-UST<1500)return US;US=new Set();UST=now;UDB=PR.db;var db=PR.db;if(!db)return US;
  var go=function(o,d){if(d>6||o==null)return;if(typeof o==="string"){if(o.length>1&&o.length<160&&/[A-Za-z]/.test(o))US.add(normS(o));return}if(Array.isArray(o)){o.forEach(function(x){go(x,d+1)});return}if(typeof o==="object")Object.keys(o).forEach(function(k){if(!EN[k])go(o[k],d+1)})};
  try{go(db.projects,0);go(db.assets,0)}catch(e){}return US}
var CTX={"Open":"未关闭"};
I.keep=new Set();
var CHROME=".top,.mnu,.bnav,.tabs,.tile,.ribbon,thead,th,.mf,#stageCtl,#viewCtl,#regCtl,.help,summary,legend,.rvh";
function typed(el,v){if(el&&el.closest&&el.closest(CHROME))return false;var x=normS(v);return I.keep.has(x)||(!!PR.db&&userSet().has(x))}
/* the sample projects are made in Chinese, so they read and search like data a Chinese user typed */
function zhData(o,k){if(o==null)return o;if(typeof o==="string")return k&&!EN[k]&&/[A-Za-z]/.test(o)?tr(o):o;if(Array.isArray(o))return o.map(function(x){return zhData(x,k)});
  if(typeof o==="object"){Object.keys(o).forEach(function(kk){if(!EN[kk])o[kk]=zhData(o[kk],kk)});return o}return o}
I.zhData=zhData;
function doText(n){var v=n.nodeValue;if(!v||!/[A-Za-z]/.test(v))return;if(done.get(n)===v)return;var p=n.parentNode;if(p&&skip(p))return;
  if(p&&p.tagName==="OPTION"&&!p.hasAttribute("value"))p.setAttribute("value",p.value);
  if(p&&typed(p,v)){done.set(n,v);return}var o=(CTX[normS(v)]&&/^(OPTION|TD|SPAN|B|I)$/.test(p.tagName)&&!(p.closest&&p.closest("button,a,label,.tb,.lnk")))?keepWs(v,CTX[normS(v)]):tr(v);if(o!==v){n.nodeValue=o}done.set(n,n.nodeValue)}
function doAttrs(el){if(el.nodeType!==1)return;for(var i=0;i<ATTR.length;i++){var a=ATTR[i],v=el.getAttribute(a);if(v&&/[A-Za-z]/.test(v)&&!(a!=="placeholder"&&userSet().has(normS(v)))){var o=tr(v);if(o!==v)el.setAttribute(a,o)}}
  if(el.tagName==="INPUT"&&/^(button|submit|reset)$/i.test(el.type)&&el.value){var o2=tr(el.value);if(o2!==el.value)el.value=o2}
  if(el.tagName==="OPTION"&&el.firstChild==null&&el.label){/* nothing */}}
function walk(root){if(!root)return;if(root.nodeType===3){doText(root);return}if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  if(root.nodeType===1){if(root.tagName==="TEXTAREA"){doAttrs(root);return}if(SKIP[root.tagName]||root.isContentEditable||root.hasAttribute("data-noi18n"))return;doAttrs(root)}
  var w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:function(n){if(n.nodeType===1&&(SKIP[n.tagName]||n.isContentEditable||n.hasAttribute("data-noi18n"))){if(n.tagName==="TEXTAREA")doAttrs(n);return NodeFilter.FILTER_REJECT}return NodeFilter.FILTER_ACCEPT}}),n;
  while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doAttrs(n)}}
I.apply=walk;
var busy=false;
var mo=new MutationObserver(function(list){if(busy)return;busy=true;try{
  for(var i=0;i<list.length;i++){var r=list[i];
    if(r.type==="childList"){for(var j=0;j<r.addedNodes.length;j++)walk(r.addedNodes[j])}
    else if(r.type==="characterData")doText(r.target);
    else if(r.type==="attributes"&&ATTR.indexOf(r.attributeName)>=0){var el=r.target,v=el.getAttribute(r.attributeName);if(v&&/[A-Za-z]/.test(v)&&!(el.tagName!=="TEXTAREA"&&skip(el))&&!el.closest("[data-noi18n]")){var o=tr(v);if(o!==v)el.setAttribute(r.attributeName,o)}}}
  }finally{busy=false}});
if(window.PptxGenJS&&!window.PptxGenJS.__zh){var Orig=window.PptxGenJS,W=function(){return I.patchPptx(new Orig())};W.prototype=Orig.prototype;W.__zh=1;window.PptxGenJS=W}
function start(){if(lang==="zh"&&PR.sample&&!PR.sample.__zh){var sm=PR.sample;PR.sample=function(){return zhData(sm.apply(this,arguments),"")};PR.sample.__zh=1}if(PR.buildHtml&&!PR.buildHtml.__zh){var bh=PR.buildHtml;PR.buildHtml=function(){return I.html(bh.apply(this,arguments))};PR.buildHtml.__zh=1}walk(document.body);document.title=tr(document.title);mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});
  var tt=document.querySelector("title");if(tt)new MutationObserver(function(){var v=document.title,o=tr(v);if(o!==v)document.title=o}).observe(tt,{childList:true,characterData:true,subtree:true})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();

/* dialogs the browser draws itself */
var _alert=window.alert,_confirm=window.confirm,_prompt=window.prompt;
window.alert=function(m){return _alert.call(window,tr(m))};window.confirm=function(m){return _confirm.call(window,tr(m))};window.prompt=function(m,d){return _prompt.call(window,tr(m),d)};

/* exports built as strings or as PowerPoint objects */
I.html=function(h){try{var d=new DOMParser().parseFromString(h,"text/html");walk(d.documentElement);d.documentElement.lang="zh-CN";return "<!doctype html>\n"+d.documentElement.outerHTML}catch(e){return h}};
I.patchPptx=function(pres){if(!pres||pres.__zh)return pres;pres.__zh=1;var add=pres.addSlide.bind(pres);
  pres.addSlide=function(){var s=add.apply(null,arguments);var at=s.addText.bind(s),tb=s.addTable?s.addTable.bind(s):null,FN="Microsoft YaHei";
    var fix=function(t){if(typeof t==="string")return tr(t);if(Array.isArray(t))return t.map(function(x){if(x&&typeof x.text==="string"){var y=Object.assign({},x);y.text=tr(x.text);return y}return x});return t};
    var opt=function(o){o=o||{};if(!o.fontFace)o=Object.assign({},o,{fontFace:FN});return o};
    var cjk=function(t){return /[\u3000-\u9fff]/.test(typeof t==="string"?t:JSON.stringify(t||""))};
    s.addText=function(t,o){var x=fix(t);o=opt(o);if(cjk(x))o=Object.assign({},o,{fontFace:FN});return at(x,o)};
    if(tb)s.addTable=function(rows,o){rows=(rows||[]).map(function(r){return (r||[]).map(function(c){if(typeof c==="string")return tr(c);if(c&&typeof c.text==="string"){var y=Object.assign({},c);y.text=tr(c.text);return y}return c})});return tb(rows,opt(o))};
    return s};return pres};
})();
