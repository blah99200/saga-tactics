/* Read-only field dossier. Every combat value comes from the current deployment. */
(() => {
  "use strict";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const fmt = n => Number.isFinite(n) ? n.toLocaleString(undefined,{maximumFractionDigits:2}) : "—";
  const slots = [["strike","Close attack"],["blast","Technique"],["beam","Signature"],["ultimate","Ultimate"]];
  const scaled = [["power","Power"],["durability","Durability"],["speed","Speed"],["skill","Technique"],["control","Control"],["support","Support"]];
  const growthValues = [["hp","max HP"],["energy","energy capacity"],["guard","pts guarded reduction"],["heal","HP per heal"],["focus","energy per Focus"],["supportRange","hex utility range"],["melee","% close damage"],["ranged","% ranged damage"]];
  const utility = {heal:"Restore an ally’s HP.",ward:"Guard an ally through the enemy phase.",blind:"Interrupt an enemy.",mark:"Mark an enemy for an ally’s follow-up.",rally:"Restore energy to a teammate."};
  const pos = id => {const [q,r]=String(id||"").split(",").map(Number);return Number.isFinite(r)?String.fromCharCode(65+q)+(r+1):"—";};
  const stat = (label,value) => '<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
  const option = (id,label,pick) => '<option value="'+esc(id)+'"'+(id===pick?' selected':'')+'>'+esc(label)+'</option>';
  const portrait = (u,face) => {const src=face?.(u);return src?'<img alt="" src="'+esc(src)+'">':"";};
  let activeDialog=null;
  function close(){
    const d=activeDialog;
    if(!d)return;
    activeDialog=null;
    d.dialog.close();d.dialog.remove();
    if(d.returnFocus?.isConnected)d.returnFocus.focus({preventScroll:true});
  }
  function open({state,id,face}){
    const unit = key => state?.units?.find(u=>u.id===key);
    if(!unit(id))return false;
    close();
    const dialog=document.createElement("dialog"),returnFocus=document.activeElement;
    dialog.className="pilot-inspect";dialog.setAttribute("aria-labelledby","pi-title");
    document.body.append(dialog);activeDialog={dialog,returnFocus};
    let opponentId=null,attack="strike";
    function display(){
      const u=unit(id),kit=u.kit||{},lore=u.lore||{},opponents=state.units.filter(v=>v.team!==u.team);
      const supportOnly=lore.traits?.includes("support-only");
      const usableSlots=slots.filter(([key])=>kit[key]&&(!supportOnly||key==="strike"));
      if(!opponents.some(v=>v.id===opponentId))opponentId=(opponents.find(v=>v.hp>0)||opponents[0])?.id;
      const foe=unit(opponentId),current=state.units.find(v=>v.id===state.active);
      const match=foe&&DBEngine.loreComparison?.(state,u.id,foe.id,attack),isAlly=u.team==="hero";
      const deployment=state.versus?(isAlly?"Active side":"Opposing side"):(isAlly?"Ally":"Enemy");
      const announced = !isAlly && !state.versus && DBEngine.intent(state).threats.find(t => t.actor === u.id);
      const forecast = announced ? '<div class="pi-note"><b>Announced order · '+esc(announced.name)+'</b><p>'+esc(announced.description)+'</p></div>' : "";
      const statuses=[u.hp<=0&&"Knocked out",u.guard&&"Guarding",u.markedBy&&"Marked",u.blindRound===state.round&&"Interrupted",u.pinnedThrough>=state.round&&"Movement pinned",u.carrying&&("Carrying "+u.carrying),current===u&&"Active fighter"].filter(Boolean);
      const rows=usableSlots.map(([key,label])=>stat(label,kit[key])).join("");
      const g=u.growth;
      const learned=g&&window.SagaGrowth?.tree(g.pilot).flatMap(b=>b.nodes).filter(n=>g.skills?.includes(n.id)).map(n=>n.name);
      const bonuses=g?growthValues.filter(([k])=>g[k]).map(([k,label])=>"+"+g[k]+" "+label):[];
      const allOptions=state.units.map(v=>option(v.id,(v.team==="hero"?"● ":"◆ ")+v.name+" · "+pos(v.cell),id)).join("");
      const hp=Math.max(0,Math.min(100,100*u.hp/Math.max(1,u.maxHp)));
      const speed=match?.attackerSpeed??lore.speed;
      const statList=scaled.map(([k,l])=>stat(l,fmt(k==="speed"?speed:lore[k]))).join("");
      const tags=(lore.traits||[]).filter(t=>!["projection"].includes(t)).slice(0,8).map(t=>'<span>'+esc(t.replaceAll("-"," "))+'</span>').join("");
      const inspectMove=usableSlots.map(([k])=>option(k,kit[k],attack)).join("");
      const notes=match?.typeNotes||[];
      dialog.innerHTML='<div class="pi-shell"><header class="pi-top"><span>FIELD DOSSIER</span><button type="button" data-pi-close aria-label="Close fighter inspection">×</button></header>'+
        '<div class="pi-content"><section class="pi-summary '+(isAlly?"ally":"foe")+'"><div class="pi-face">'+portrait(u,face)+'</div><div><small>'+esc(deployment)+' · '+esc(pos(u.cell))+' · ROUND '+esc(state.round)+'</small><h2 id="pi-title">'+esc(u.name)+'</h2><p>'+esc([lore.era,u.form||u.role].filter(Boolean).join(" · "))+'</p></div></section>'+
        '<label class="pi-field">Inspect fighter<select id="pi-fighter">'+allOptions+'</select></label>'+
        '<dl class="pi-vitals">'+stat("HP",fmt(u.hp)+" / "+fmt(u.maxHp))+stat(kit.resource||"Ki",fmt(u.ki)+" / "+fmt(u.maxKi))+(u.maxAp?stat("Action points",fmt(u.ap)+" / "+fmt(u.maxAp)):"")+'</dl><div class="pi-hp" aria-hidden="true"><i style="width:'+hp+'%"></i></div>'+
        (statuses.length?'<div class="pi-status">'+statuses.map(t=>'<span>'+esc(t)+'</span>').join("")+'</div>':"")+
        '<div class="pi-grid"><section><h3>Combat profile</h3>'+(lore.power!=null?'<dl class="pi-stats">'+statList+'</dl><p>'+esc(lore.rationale)+'</p><div class="pi-tags">'+tags+'</div>':'<p>This deployment uses the original battle rules.</p>')+'</section>'+
        '<section><h3>Technique loadout</h3><dl class="pi-loadout">'+rows+(kit.supportName?stat("Support",kit.supportName):"")+(kit.transform?stat("Transformation",kit.transform):"")+'</dl>'+(utility[kit.utility]?'<p>'+esc(utility[kit.utility])+'</p>':"")+forecast+'</section></div>'+
        (foe&&match?'<section class="pi-match"><h3>Attack matchup</h3><div class="pi-picks"><label class="pi-field">Technique<select id="pi-move">'+inspectMove+'</select></label><label class="pi-field">Opponent<select id="pi-opponent">'+opponents.map(v=>option(v.id,v.name+" · "+pos(v.cell),opponentId)).join("")+'</select></label></div><dl class="pi-ratios">'+stat("Power / durability",fmt(match.powerRatio)+"×")+stat("Relative speed",fmt(match.speedRatio)+"×")+stat("Damage type",match.contributions?.[0]?.type?.replaceAll("-"," ")||"Mixed")+'</dl>'+(notes.length?'<p class="pi-note">'+esc(notes.join(" "))+'</p>':"")+(match.attackerMirror?'<p class="pi-note">The active ice mirror field increases this fighter’s speed.</p>':"")+'</section>':"")+
        (g?'<section class="pi-growth"><h3>Pilot training <small>Level '+esc(g.level)+'</small></h3><p>'+esc(learned?.join(" · ")||"No skills equipped for this deployment.")+'</p>'+(bonuses.length?'<p class="pi-bonuses">'+esc(bonuses.join(" · "))+'</p>':"")+'</section>':"")+
        window.SagaSupportOrders.dossier(state,u)+'</div></div>';
    }
    dialog.addEventListener("change",e=>{
      const field=e.target.id;
      if(field==="pi-fighter"){id=e.target.value;opponentId=null;attack="strike";}
      else if(field==="pi-opponent")opponentId=e.target.value;
      else if(field==="pi-move")attack=e.target.value;
      else return;
      display();dialog.querySelector("#"+field)?.focus({preventScroll:true});
    });
    dialog.addEventListener("click",e=>{if(e.target.closest("[data-pi-close]")||e.target===dialog)close();});
    dialog.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();close();}});
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    display();dialog.showModal();dialog.querySelector("[data-pi-close]").focus({preventScroll:true});
    return true;
  }
  window.SagaPilotInspect={open,close};
})();
