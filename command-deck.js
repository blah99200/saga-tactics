/* Connect story preparation, account training and individual pilot development. */
window.SagaCommandDeck=(()=>{
  const clean=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  function open({app,profile,art,episode,act}){
    const stage=SAGA_STAGES[episode],wallet=SagaTraining.wallet(profile),party=DBEngine.roster(episode);
    const ids=profile.formations?.[episode]||stage.heroes||party.slice(0,2).map(p=>p.id);
    const pilots=ids.map(id=>party.find(p=>p.id===id)).filter(Boolean);
    app.innerHTML='<div class="crumb"><button data-deck="home">Campaign</button> / Command deck</div><div class="page-head"><div><div class="eyebrow">BETWEEN SORTIES</div><h1 class="page-title">Intermission</h1></div><div class="roundpill">'+wallet.available+' TP AVAILABLE</div></div><div class="deck-grid"><section class="deck-mission"><img src="'+art(stage.field||"arc"+stage.arcIndex+".webp")+'" alt=""><div><small>NEXT SORTIE · BATTLE '+String(episode+1).padStart(2,"0")+'</small><h2>'+clean(stage.title)+'</h2><p>'+clean(stage.arc)+' · '+clean(stage.location)+'</p><button data-deck="brief" class="btn primary">Mission briefing</button></div></section><section class="panel deck-party"><h2>Squad readiness</h2>'+pilots.map(f=>{
      const p=window.SagaGrowth?.progress?.(profile,f.id),l=SagaLore.build(f.id,{exhibition:false,chapter:episode,stage});
      return '<button class="deck-member" data-pilot-skill="'+clean(f.id)+'"><img src="'+art("faces/"+(l.sprite||f.sprite||f.id)+".webp")+'" alt=""><span><b>'+clean(f.name)+'</b><small>'+clean(l.era)+'</small></span><em>LV '+(p?.level||1)+'</em></button>';
    }).join("")+'</section></div><div class="deck-stations">'+[
      ["growth","Pilot skill trees","Spend individual skill points on techniques and specializations."],
      ["training","Training hall",wallet.available+" squad Training Points available for stat upgrades."],
      ["comparison","Fighter comparison","Inspect two incarnations and compare the resulting combat forecasts."],
      ["theater","Battle Theater","Review a previous engagement or jump to a recorded finisher."]
    ].map(([id,title,detail])=>'<button data-deck="'+id+'"><b>'+clean(title)+'</b><span>'+clean(detail)+'</span><i>›</i></button>').join("")+'</div>';
    app.querySelectorAll("[data-deck]").forEach(b=>b.onclick=()=>act(b.dataset.deck));
    app.querySelectorAll("[data-pilot-skill]").forEach(b=>b.onclick=()=>act("growth",b.dataset.pilotSkill));
  }
  return {open};
})();
