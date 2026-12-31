/* Project Roadmap: is it a large or a small project? The choice, the questions that make it for you, and changing it later. */
(function(){
"use strict";
var PR=window.PR,$=PR.$,$$=PR.$$,esc=PR.esc,num=PR.num,K=PR.kind={};
K.name=function(P){return P&&P.kind==="small"?"Small project":"Large project"};
/* one yes in the first three is enough for a large project; the last two count only together */
K.Q=[{k:"iq",one:true,q:"Does it need qualification or validation (IQ, OQ, PQ)?",why:"it needs qualification or validation"},
 {k:"cc",one:true,q:"Does it need a change control or QA approval?",why:"it needs a change control or QA approval"},
 {k:"buy",one:true,q:"Will you buy equipment from a vendor, with a URS or a FAT?",why:"equipment is bought with a URS or a FAT"},
 {k:"stop",q:"Will a production line stop for more than one day?",why:"a line stops for more than one day"},
 {k:"long",q:"Will it take more than 4 months, or need more than 3 departments?",why:"it is long or needs many departments"}];
/* answers: {iq:"y"|"n",...}. Returns null while the answers do not settle it yet */
K.suggest=function(a){var one=K.Q.filter(function(q){return q.one&&a[q.k]==="y"}),two=K.Q.filter(function(q){return !q.one&&a[q.k]==="y"}),left=K.Q.filter(function(q){return !a[q.k]});
  if(one.length)return {kind:"",why:one.map(function(q){return q.why})};
  if(two.length===2)return {kind:"",why:two.map(function(q){return q.why})};
  if(left.some(function(q){return q.one}))return null;
  if(left.length&&two.length+left.length>=2)return null;
  return {kind:"small",why:[two.length?"only one of the last two is yes, and nothing needs qualification, change control or a URS":"nothing needs qualification, change control or a URS"]}};
function card(v,t,sub,when,ex,get){return '<label class="kc"><input type="radio" name="ptype" value="'+v+'"><b>'+t+'</b><em>'+sub+'</em><dl><dt>Choose it when</dt><dd>'+when+'</dd><dt>Examples</dt><dd>'+ex+'</dd><dt>You get</dt><dd>'+get+'</dd></dl></label>'}
K.picker=function(){return '<h3 class="kh">Is it a large or a small project?</h3><div class="ptype kind" role="radiogroup" aria-label="Project type">'+
  card("","Large project","Equipment, utility or facility","It touches a GMP area or product, needs qualification or change control, or you buy new equipment.","New blister machine, purified-water station, room or HVAC change, moving a line.","All phases from URS to QA release, documents, change control, line stops.")+
  card("small","Small project","Internal work by your own team","Your team can finish it in a few steps, with no qualification and no change control.","A spare part made locally, a repair, a safety or 5S fix, a system to follow up.","Five plain steps, topics instead of machines, and a follow-up log.")+'</div>'+
  '<section class="kq"><h4>Not sure? Answer these and the app chooses for you</h4>'+K.Q.map(function(q,i){return (i===3?'<p class="kr">These two count only together:</p>':i===0?'<p class="kr">One yes here is enough for a large project:</p>':"")+'<div class="kqr" role="group" aria-label="'+q.q+'"><span>'+q.q+'</span><span class="segm"><button type="button" data-kq="'+q.k+'" data-a="y" aria-pressed="false">Yes</button><button type="button" data-kq="'+q.k+'" data-a="n" aria-pressed="false">No</button></span></div>'}).join("")+
  '<div class="kres" id="kRes" role="status" aria-live="polite" hidden></div></section><p class="sub">Wrong choice? You can change it later in Project info, and nothing you typed is lost.</p>'};
K.current=function(P){var sm=P.kind==="small";return '<section class="kq know"><h4>Project type</h4><p><b>'+K.name(P)+'</b> <span>'+(sm?"Plain steps, topics and a follow-up log.":"Phases from URS to QA release, with documents and change control.")+'</span></p><button type="button" class="tb" id="kSwap">'+(sm?"Change to a large project":"Change to a small project")+'</button></section>'};
K.wire=function(md,P){var a={},b=md.body,auto=false;
  var n0=$('[data-k="name"]',b);if(!P&&n0)n0.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.isComposing){e.preventDefault();$(".mf .pri",md.el).click()}});
  b.addEventListener("change",function(e){if(e.target.name==="ptype"){auto=false;settled(b);paint(b,a)}});
  b.addEventListener("click",function(e){var t=e.target.closest("[data-kq]");
    if(t){var k=t.dataset.kq;a[k]=a[k]===t.dataset.a?"":t.dataset.a;$$('[data-kq="'+k+'"]',b).forEach(function(x){x.setAttribute("aria-pressed",String(x.dataset.a===a[k]))});
      var s=K.suggest(a);if(s){$('input[name="ptype"][value="'+s.kind+'"]',b).checked=true;auto=true;settled(b)}else if(auto){auto=false;$$('input[name="ptype"]',b).forEach(function(x){x.checked=false})}paint(b,a);return}
    if(e.target.closest("#kSwap")){var to=P.kind==="small"?"":"small";
      PR.confirm(to===""?"The standard phases from URS to QA release are added. Steps you already used, dates, notes and records stay.":"The screens become simpler: a follow-up log and plain steps. Phases with dates or records stay, empty ones are removed.",to===""?"Change to a large project":"Change to a small project").then(function(y){if(!y)return;var g=function(k){var e=$('[data-k="'+k+'"]',b);return e?e.value.trim():""};/* what was typed in this window counts */
        if(g("name"))P.name=PR.uniqueName(PR.db.projects,g("name"),P);["company","site","owner","notes","highlights"].forEach(function(k){P[k]=g(k)});md.close();K.set(P,to);PR.toast(to===""?"This is a large project now. Undo reverts it.":"This is a small project now. Undo reverts it.")})}})};
function settled(b){var p=$(".ptype",b),t=$("#toast");if(p.classList.contains("need")){p.classList.remove("need");if(t)t.className="toast"}}
function paint(b,a){var r=$("#kRes",b);if(!r)return;var s=K.suggest(a),any=Object.keys(a).some(function(k){return a[k]}),pick=$('input[name="ptype"]:checked',b);r.hidden=!any;if(!any)return;
  if(!s){r.className="kres";r.innerHTML='<span>Answer the other questions to get a suggestion.</span>';return}
  var off=pick&&pick.value!==s.kind;r.className="kres on"+(off?" off":"");
  r.innerHTML='<span>Suggested:</span> <b>'+(s.kind==="small"?"Small project":"Large project")+'</b> <span>because</span> '+s.why.map(function(w){return '<span>'+w+'</span>'}).join('<span>, </span>')+(off?'<br><span>You chose the other one. That is fine if you know the case better.</span>':"")}
/* change the type of a project that already has content. Nothing typed is dropped: only phases that no machine or record uses are removed */
K.set=function(P,kind){if((P.kind||"")===kind)return;var used=P.phases.map(function(f,i){
    if(P.items.some(function(m){var p=m.ph[i];return p&&(num(p.s)||num(p.e)||p.status||p.exec||p.co||p.ref||p.notes||p.pct!=null&&p.pct!==""||p.teams&&p.teams.length||p.link)}))return true;
    return PR.REGS.some(function(g){return (P[g]||[]).some(function(r){return r.phase===f.id})})||P.items.some(function(m){return m.ph.some(function(p){return p.link&&p.link.p===f.id})})});
  var ids={};P.phases.forEach(function(f,i){if(used[i])ids[f.id]=1});
  P.items.forEach(function(m){m.ph=m.ph.filter(function(_,i){return used[i]})});P.phases=P.phases.filter(function(f){return ids[f.id]});P.phases.forEach(function(f){if(f.after&&!ids[f.after])f.after=""});
  P.kind=kind;P.size=kind==="small"?"small":"";var add=kind===""?(P.rows==="task"&&P.phases.length?[]:PR.LIB.filter(function(l){return l.def})):P.phases.length?[]:PR.SMALL,have={};P.phases.forEach(function(f){have[f.name.toLowerCase()]=1});
  add.forEach(function(l){if(have[l.name.toLowerCase()])return;P.phases.push({id:PR.uid(),name:l.name,short:l.short,stage:l.stage,crit:false,after:"",lag:0});P.items.forEach(function(m){m.ph.push(PR.blankPh())})});
  if(kind===""&&add.length){/* put the standard phases in their usual order; own steps stay in front */
    var ix=function(f){for(var i=0;i<PR.LIB.length;i++)if(PR.LIB[i].name.toLowerCase()===f.name.toLowerCase())return i;return -1},ord=P.phases.map(function(f,i){return {i:i,k:ix(f)}}).sort(function(a,b){return a.k-b.k||a.i-b.i}).map(function(x){return x.i});
    P.phases=ord.map(function(i){return P.phases[i]});P.items.forEach(function(m){m.ph=ord.map(function(i){return m.ph[i]})});PR.stdLinks(P.phases)}P.updated=TODAY;PR.fixShape(PR.db);PR.st.view=PR.next.homeView(P);PR.st.open=null;PR.changed("Change project type",{now:true})};
})();
