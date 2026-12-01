/* Compare the selected incarnations through the same damage pipeline as a real match. */
window.SagaLoreDesk=(()=>{
  const escape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const stats=[
    ["power","Power","Force behind a strike or energy attack"],
    ["durability","Durability","Ability to withstand a damaging hit"],
    ["speed","Combat speed","Movement and responses in combat"],
    ["skill","Skill","Execution, precision and martial experience"],
    ["control","Control","Efficient control of a technique or energy"],
    ["support","Support","Ability to aid allies or disrupt a rival"],
    ["reserve","Reserves","Energy available to sustain techniques"]
  ];
  const fmt=n=>Number.isFinite(n)?n.toLocaleString("en",{maximumFractionDigits:1}):"—";
  function baseline(lhs,rhs){
    const roster=DBEngine.fighters(),partner=id=>roster.find(f=>f.id!==id).id;
    const state=DBEngine.createExhibition({heroes:[lhs,partner(lhs)],enemies:[rhs,partner(rhs)],arena:22});
    DBEngine.applyLore(state);DBEngine.sortie(state,{seed:30});
    for(const tile of state.cells){tile.terrain="plain";tile.special="";}
    DBEngine.deploy(state,["3,3","1,6","4,3","8,0"]);const actor=state.units[0],target=state.units.find(u=>u.leader);
    actor.ki=actor.maxKi;
    function technique(id){const m=DBEngine.moves(state).find(v=>v.id===id);if(!m)return null;
      if(!m.enabled||!m.targets.includes(target.cell))return {name:m.name,reason:m.reason||"Unavailable here."};
      const normal=DBEngine.preview(state,id,target.cell),odds=DBEngine.combatOdds(state,id,target.cell);
      const notes=DBEngine.loreComparison(state,actor.id,target.id,id)?.contributions?.map(c=>c.typeNote).filter(Boolean)||[];
      return {name:m.name,normal,percent:100*normal/target.maxHp,hit:odds?.accuracy??100,crit:odds?.critical??0,notes};
    }
    return {actor,target,strike:technique("strike"),signature:technique("beam")};
  }
  function open({app,art,home,back,left="ssjgoku",right="luffy"}){
    const fighters=DBEngine.fighters(),lib=new Map(fighters.map(f=>[f.id,f]));
    if(!lib.has(left))left=fighters[0].id;if(!lib.has(right))right=fighters.at(-1).id;
    const model=id=>SagaLore.build(id,{exhibition:true,form:null});
    const grouped=new Map();for(const f of fighters){const key=model(f.id).series||f.packName;const a=grouped.get(key)||[];a.push(f);grouped.set(key,a);}
    const options=id=>[...grouped].map(([domain,list])=>'<optgroup label="'+escape(domain)+'">'+list.map(f=>'<option value="'+escape(f.id)+'" '+(f.id===id?'selected':'')+'>'+escape(f.name)+'</option>').join("")+'</optgroup>').join("");
    function fighter(id,side){
      const info=model(id),f=lib.get(id),pic=info.sprite||f.sprite||f.id;
      return '<section class="comparison-pilot '+side+'"><label><small>'+escape(info.series)+'</small><select aria-label="'+side+' fighter" data-lore-side="'+side+'">'+options(id)+'</select></label><div class="comparison-body"><img src="'+art("sprites/"+pic+".webp")+'" alt=""><div><b>'+escape(info.era)+'</b><span>'+escape(f.role)+'</span><p>'+escape(info.rationale||info.reason)+'</p></div></div></section>';
    }
    function exchange(sample,id){
      const attack=sample[id];if(!attack)return "";
      return '<div class="exchange-tech"><b>'+escape(attack.name)+'</b><small>'+(attack.reason?escape(attack.reason):fmt(attack.normal)+' normal damage · '+fmt(attack.percent)+'% of target HP<br>'+attack.hit+'% hit · '+attack.crit+'% crit on contact'+(attack.notes?.length?'<br>'+escape(attack.notes.join(" ")):""))+'</small></div>';
    }
    function render(){
      const a=model(left),b=model(right),ab=baseline(left,right),ba=baseline(right,left);
      app.innerHTML='<div class="crumb"><button data-lore-back>Field guide</button> / Fighter comparison</div><div class="page-head"><div><div class="eyebrow">Combat intelligence</div><h1 class="page-title">Fighter comparison</h1></div><button class="mutebtn" data-lore-swap>Swap sides</button></div><div class="comparison-pair">'+fighter(left,"left")+fighter(right,"right")+'</div><div class="comparison-grid"><section class="panel comparison-stats"><h2>Base ratings</h2>'+
        stats.map(([key,name,help])=>{const av=Number(a[key])||0,bv=Number(b[key])||0,total=av+bv;
          return '<div class="stat-difference" title="'+escape(help)+'"><b>'+fmt(av)+'</b><span>'+name+'</span><b>'+fmt(bv)+'</b><div><i style="width:'+(total?100*av/total:50)+'%"></i></div></div>';}).join("")+'</section><section class="panel comparison-exchange"><h2>Neutral-ground forecast</h2><p>One hex apart, full energy, ordinary roll odds and the selected incarnations.</p><h3>'+escape(lib.get(left).name)+' attacking</h3>'+exchange(ab,"strike")+exchange(ab,"signature")+'<h3>'+escape(lib.get(right).name)+' attacking</h3>'+exchange(ba,"strike")+exchange(ba,"signature")+'</section></div><details class="model-notes"><summary>How to read the ratings</summary><p>The ratings model feats and limitations from the named story era. Power, durability and speed measure different aspects of combat. Skill, control and support use a separate scale. Cross-series comparisons reflect this game’s interpretation; the forecast shows what its combat rules will actually do.</p></details>';
      app.querySelector("[data-lore-back]").onclick=back||home;app.querySelector("[data-lore-swap]").onclick=()=>{[left,right]=[right,left];render();};
      for(const select of app.querySelectorAll("[data-lore-side]"))select.onchange=()=>{const side=select.dataset.loreSide;if(side==="left")left=select.value;else right=select.value;render();app.querySelector('[data-lore-side="'+side+'"]').focus({preventScroll:true});};
    }
    render();
  }
  return {open,baseline};
})();
