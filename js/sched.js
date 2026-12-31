/* Project Roadmap: working-day calendar and phase links (finish-to-start). Links only push later work; they never pull it earlier. */
(function(){
"use strict";
var PR=window.PR,num=PR.num;
var C=PR.cal={};
function S(){return PR.db.settings}
var hcache=null,hkey="";
function hol(){var s=S(),k=JSON.stringify(s.holidays||[]);if(k!==hkey){hkey=k;hcache={};(s.holidays||[]).forEach(function(h){hcache[h.d]=h.name||"Holiday"})}return hcache}
C.holiday=function(d){return hol()[d]||""};
C.weekend=function(d){return (S().weekend||[]).indexOf(PR.dt(d).getUTCDay())>=0};
C.isWork=function(d){return !C.weekend(d)&&!C.holiday(d)};
C.next=function(d){for(var g=0;g<400&&!C.isWork(d);g++)d++;return d};
/* the date reached after counting n working days from d (d itself counts as day 1 when it is a working day) */
C.add=function(d,n){d=C.next(d);for(var g=0;n>1&&g<5000;g++){d++;if(C.isWork(d))n--}return d};
C.count=function(a,b){if(!num(a)||!num(b))return 0;var n=0;for(var d=a;d<=b&&d-a<5000;d++)if(C.isWork(d))n++;return n};
C.work=function(){return S().durUnit!=="cal"};
C.durN=function(a,b){return C.work()?C.count(a,b):b-a+1};
C.durText=function(a,b){var n=C.durN(a,b);return n+(C.work()?(n===1?" work day":" work days"):(n===1?" day":" days"))};
C.durShort=function(a,b){var n=C.durN(a,b);return n+(C.work()?" wd":" d")};

/* ---------- links ---------- */
var L=PR.links={};
/* every predecessor of task (item m, phase index k): the phase it follows in the project list, plus its own extra link to another item */
L.preds=function(P,m,k){var out=[],ph=P.phases[k];if(!ph)return out;
  if(ph.after){var j=PR.findPhase(P,ph.after);if(j>=0&&j!==k)out.push({m:m,k:j,lag:ph.lag||0,kind:"phase"})}
  var q=m.ph[k];if(q&&q.link){var m2=PR.findItem(P,q.link.m),j2=m2?PR.findPhase(P,q.link.p):-1;if(m2&&j2>=0&&!(m2===m&&j2===k))out.push({m:m2,k:j2,lag:q.link.lag||0,kind:"task"})}
  return out};
L.succs=function(P,m,k){var out=[];P.items.forEach(function(m2){m2.ph.forEach(function(q,k2){L.preds(P,m2,k2).forEach(function(r){if(r.m===m&&r.k===k)out.push({m:m2,k:k2,lag:r.lag})})})});return out};
/* earliest allowed start: the first working day after the predecessor ends, plus lag working days */
L.earliest=function(pred,lag){var p=pred.m.ph[pred.k];if(!p||!num(p.e))return null;var d=C.next(p.e+1);if(lag>0)d=C.add(d,lag+1);else if(lag<0)d=p.e+1+lag;return d};
/* a link is kept when the task starts on or after the earliest allowed day. With no lag, any day after the predecessor ends is fine (a weekend gap is not a break) */
function okFor(q,r){var p=r.m.ph[r.k];if(!p||!num(p.e)||/^n\/a$/i.test(p.status||""))return true;var e=L.earliest(r,r.lag);return e==null||q.s>=e||(r.lag<=0&&q.s>p.e+Math.min(0,r.lag))}
L.broken=function(P,m,k){var q=m.ph[k];if(!q||!num(q.s))return [];return L.preds(P,m,k).filter(function(r){return !okFor(q,r)})};
function frozen(q){var s=(q.status||"").toLowerCase();return s==="done"||s==="n/a"||s==="in progress"||(num(q.pct)&&q.pct>0)}
/* push the tasks that wait for the changed ones. returns {moved:[], stuck:[]} */
L.push=function(P,starts){var moved=[],stuck=[],q=starts.slice(),seen=0;
  while(q.length&&seen<4000){seen++;var t=q.shift();
    L.succs(P,t.m,t.k).forEach(function(s){var p=s.m.ph[s.k];if(!p||!num(p.s))return;
      var bad=L.preds(P,s.m,s.k).filter(function(r){return !okFor(p,r)});if(!bad.length)return;
      var need=null;bad.forEach(function(r){var e=L.earliest(r,r.lag);if(e!=null&&(need==null||e>need))need=e});if(need==null)return;
      if(frozen(p)){stuck.push(s);return}
      var n=C.durN(p.s,p.e);p.s=need;p.e=C.work()?C.add(need,n):need+n-1;moved.push(s);q.push(s)})}
  return {moved:moved,stuck:stuck}};
/* signature of every task's dates, used to find what an edit changed. Keyed by the phase id: adding, removing or reordering phases is not a date edit */
function phk(P,m,k){return m.id+"|"+(P.phases[k]?P.phases[k].id:k)}
L.sig=function(db){var o={};db.projects.forEach(function(P){P.items.forEach(function(m){m.ph.forEach(function(p,k){o[phk(P,m,k)]=p.s+","+p.e})})});return o};
L.afterEdit=function(prev){var db=PR.db,res={moved:0,stuck:0};if(!prev||!db.settings.autoLink)return res;
  db.projects.forEach(function(P){var st=[];P.items.forEach(function(m){m.ph.forEach(function(p,k){var key=phk(P,m,k);if(key in prev&&prev[key]!==p.s+","+p.e&&num(p.e))st.push({m:m,k:k})})});
    if(!st.length)return;var r=L.push(P,st);res.moved+=r.moved.length;res.stuck+=r.stuck.length});
  return res};
L.count=function(P){var n=0;P.phases.forEach(function(p){if(p.after)n++});P.items.forEach(function(m){m.ph.forEach(function(q){if(q.link)n++})});return n};
L.label=function(P,m,k){var ph=P.phases[k];return (m?m.name+" · ":"")+(ph?ph.name:"?")};
})();
