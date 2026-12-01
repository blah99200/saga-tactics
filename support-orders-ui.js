(() => {
  "use strict";
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const risk=r=>r.accuracy+"% hit · "+r.damage+" damage"+(r.critical?" · "+r.critical+"% crit ("+r.criticalDamage+" damage)":"");
  function followup(state,move,cell){
    if(!state.sortie||state.showcase||state.dojo||!["strike","blast","beam","ultimate"].includes(move.id))return "";
    const choices=DBEngine.supportAttackOptions(state,move.id,cell);
    const attacker=state.units.find(u=>u.id===state.active),party=state.units.filter(u=>u.team===attacker.team&&u.hp>0&&u!==attacker);
    if(!party.length)return "";
    if(!choices.length)return '<details class="so-empty"><summary>Support Attack unavailable</summary><p>A living partner must stand adjacent to the attacker, have a reserve left this round, and be within range with an affordable strike or blast.</p></details>';
    return '<section class="so-choice"><h3>Support Attack</h3><label>Follow-up order <select id="support-follow"><option value="">Hold all reserves</option>'+
      choices.map(c=>'<option value="'+esc(c.key)+'">'+esc(c.name+' · '+c.technique)+'</option>').join("")+'</select></label>'+
      '<p data-so-id="">Each partner has one reserve per round for a follow-up or an interception.</p>'+
      choices.map(c=>{
        const cost=c.cost+' '+c.resource+(c.hpCost?' + '+c.hpCost+' HP':'');
        const detail=c.onHit?'After a normal lead hit: '+risk(c.onHit):(c.holdReason||'The opening hit defeats the target.')+' The partner holds their reserve.';
        const changed=!c.onHit||c.onHit.damage!==c.onMiss.damage||c.onHit.accuracy!==c.onMiss.accuracy;
        return '<div class="so-report" hidden data-so-id="'+esc(c.key)+'"><b>'+esc(c.name+" · "+c.technique)+'</b>'+
          '<dl><div><dt>Support cost</dt><dd>1 reserve + '+esc(cost)+'</dd></div><div><dt>Weapon range</dt><dd>'+esc(c.range)+' hex</dd></div><div><dt>Pair bond</dt><dd>'+esc(c.bond)+'</dd></div></dl>'+
          '<p>'+esc(detail)+'</p>'+(changed?'<p>'+esc('If the lead misses: '+risk(c.onMiss))+'</p>':'')+
          (c.onHit?.absorbed?'<p class="so-warning">'+esc("The target absorbs the technique and restores "+c.onHit.absorbed+" HP.")+'</p>':'')+
          (c.onHit?.note?'<p class="so-warning">'+esc(c.onHit.note)+'</p>':'')+
          '<small>Paid only if the follow-up fires. Your partner keeps their normal activation.</small></div>';
      }).join("")+'</section>';
  }
  function selectFollow(target){
    const box=target.closest(".so-choice");
    for(const panel of box.querySelectorAll("[data-so-id]"))panel.hidden=panel.dataset.soId!==target.value;
  }
  function defense(row,choice,covers){
    if(choice.type!=="intercept")return "";
    const selected=covers.find(c=>c.actor===choice.against&&c.attack===choice.technique&&c.ally.id===choice.ally);
    if(!selected)return "";
    const p=selected.ally, fatal=p.normal>=p.hp||p.critical>0&&p.criticalDamage>=p.hp;
    return '<div class="so-cover"><label>Intercept one attack<select data-cover="'+esc(row.id)+'">'+
      covers.map(c=>'<option data-foe="'+esc(c.actor)+'" data-ally="'+esc(c.ally.id)+'" data-technique="'+esc(c.attack)+'"'+(c===selected?' selected':'')+'>'+esc(c.ally.name+" vs "+c.attack)+'</option>').join("")+
      '</select></label><p><b>'+esc(p.name)+'</b> steps onto '+esc(row.name)+'’s terrain for this hit. '+esc(row.name)+' takes 0 from it.</p>'+
      '<dl><div><dt>Cost on attempt</dt><dd>1 reserve + '+esc(p.cost+" "+p.resource)+'</dd></div><div><dt>Hit chance</dt><dd>'+esc(p.accuracy)+'%</dd></div><div><dt>Critical chance</dt><dd>'+esc(p.critical)+'%</dd></div></dl>'+
      '<p class="'+(fatal?'so-warning':'')+'">'+esc('Interceptor HP '+p.hp+' → '+(p.hp-p.normal+p.absorption)+' on hit'+(p.critical?' · '+(p.hp-p.criticalDamage+p.absorption)+' on crit':'')+(fatal?' · KO possible':''))+'</p>'+
      (p.absorption?'<p>'+esc("The interceptor absorbs the technique and restores "+p.absorption+" HP.")+'</p>':'')+'<small>Other attacks use Brace. If the interceptor falls or cannot pay before this strike, the protected fighter braces.</small></div>';
  }
  function dossier(state,u){
    if(!state.sortie||state.showcase||state.dojo||(u.team!=="hero"&&!state.versus))return "";
    const allies=state.units.filter(v=>v.team===u.team&&v.id!==u.id);
    if(!allies.length)return "";
    const availability=v=>v.hp<=0?"Down":
      state.wavesDirector && window.SagaWavesDirector?.concealed?.(state,v)?"Concealed":
      v.supportRound===state.round?"Reserve spent":"Reserve ready";
    return '<section class="pi-growth so-bonds"><h3>Squad bonds <small>'+esc(availability(u))+'</small></h3>'+
      allies.map(v=>{
        const bond=SagaBonds.relationship(state,u,v),inStory=!!state.squadBonds;
        return '<div><strong>'+esc(v.name)+'</strong><span>'+esc(inStory?bond.rank+" · "+bond.wins+" joint "+(bond.wins===1?"clear":"clears"):"Standard coordination")+'</span><small>'+esc(availability(v))+'</small></div>';
      }).join("")+(state.squadBonds?'<p>Two distinct victories together waive the pair’s coordination energy cost on their next deployment.</p>':'')+'</section>';
  }
  function milestones(state){
    const milestones=(state.bondAward||[]).filter(b=>b.clears<=2);
    if(!milestones.length)return "";
    return '<section class="xp-awards so-result"><b>SQUAD BONDS</b>'+milestones.map(b=>{
      const names=b.pair.split("~").map(id=>window.SagaGrowth?.fighter(id)?.name||id);
      const detail=b.clears===2?"Coordination energy waived from the next deployment.":"One more distinct joint victory earns Trusted.";
      return '<p>'+esc(names.join(" + ")+" · "+b.rank)+'</p><small>'+esc(detail)+'</small>';
    }).join("")+'</section>';
  }
  function service(profile,pilot){
    const partners=SagaBonds.partners(profile,pilot.id),appearances=new Map(pilot.appearances.map(a=>[a.key,a.title]));
    return '<section class="gw-box so-service"><p class="gw-kicker">FORMATION TRAINING</p><h2>Squad bonds</h2><p>Win two different episodes with the same partner to waive coordination energy on future story deployments.</p>'+
      (partners.length?partners.map(p=>'<details><summary><strong>'+esc(p.name)+'</strong> · '+esc(p.rank)+' · '+p.wins+' joint '+(p.wins===1?'clear':'clears')+'</summary><p>'+
        esc(p.episodes.map(k=>appearances.get(k)||k).join(" · "))+'</p></details>').join(""):'<p>No shared victories recorded for this pilot yet.</p>')+'</section>';
  }
  window.SagaSupportOrders={followup,selectFollow,defense,dossier,milestones,service};
})();
