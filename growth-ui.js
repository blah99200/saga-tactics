/* Pilot development desk. All combat samples are isolated deployments. */
(() => {
  "use strict";
  const G=window.SagaGrowth;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const fmt=n=>new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(n);
  const gd={hp:"max HP",energy:"energy capacity",melee:"% close damage",ranged:"% ranged damage",guard:" pt guarded reduction",heal:" HP per heal",focus:" energy per Focus",supportRange:" hex utility range"};
  const loreRows=[["power","Power"],["durability","Durability"],["speed","Speed"],["skill","Technique"],["control","Control"],["support","Support"],["reserve","Reserve"]];
  const btn=(go,label,cls="",attrs="")=>'<button type="button" class="'+cls+'" data-growth="'+go+'" '+attrs+'>'+label+'</button>';
  const effects=b=>Object.entries(b).filter(([,v])=>v).map(([k,v])=>"+"+v+(k==="hp"||k==="energy"?" ":"")+(gd[k]||k)).join(" · ");
  const known=asset=>window.SAGA_ASSETS?.[asset]||window.SAGA_ASSET_INDEX?.has?.(asset);
  let closeActive=null;

  function visibleAppearances(p){
    // Keep each distinct in-game form in an arc, even when the pilot has more
    // than one playable body in that episode (for example Piccolo's feint).
    const keys=new Set();
    return p.appearances.filter(a=>{
      const group=[a.source,a.routeKey||"",a.arc,a.fighterId].join("/");
      if(keys.has(group))return false;keys.add(group);return true;
    });
  }
  function preview(profile,p,a){
    const E=window.DBEngine,f=G.fighter(a.fighterId)||G.fighter(p.id);
    let s;
    if(a.source==="campaign")s=E.create(a.chapter,null,[a.fighterId]);
    else{
      const squad=a.stage.heroes?.map(v=>typeof v==="string"?v:v.fighter)||[];
      const other=squad.find(id=>id!==a.fighterId)||"goku";
      const enemies=a.stage.enemyIds||a.stage.waves?.[0]?.enemies?.map(v=>v.fighter)||["roshi","yamcha"];
      s=E.createExhibition({heroes:[a.fighterId,other],enemies,arena:a.chapter});
      s.routeKey=a.routeKey;s.routeIndex=a.index;s.mission={...s.mission,...a.stage};
    }
    let u=s.units.find(u=>u.team==="hero"&&(u.fighterId||u.id)===a.fighterId);
    const raw=window.SagaLore?.build?.(a.fighterId,{chapter:a.chapter,stage:s.mission,exhibition:!!s.exhibition,versus:false,
      name:u?.name||f?.name,role:u?.role||f?.role,sprite:u?.sprite||a.sprite,form:""})||null;
    if(u){
      window.SagaTraining?.apply?.(s,profile);
      if(raw&&E.applyLore)E.applyLore(s,profile);
      G.apply(profile,s);
    }else u={name:f?.name||p.name,role:f?.role||p.role,sprite:a.sprite,kit:f?.kit||{},hp:null,maxHp:null,maxKi:null};
    let sprite=raw?.sprite||u.sprite||a.sprite;
    if(!raw&&a.fighterId==="goku"&&!s.exhibition&&s.base<4)sprite=s.base===0?"kidgoku":"kidturtle";
    return {unit:u,lore:raw,source:f,stage:s.mission,sprite,field:s.mission.field||"fields/arc"+(a.stage.arcIndex??[0,1,2,3,4,5,5,5][s.base]??0)+".webp"};
  }
  function open({app,profile,save=()=>{},art=k=>"art/"+k,home=()=>{},id=null}){
    closeActive?.();
    const pilots=G.pilots(),canonical=G.family(id);
    let chosen=pilots.find(p=>p.id===canonical)?.id||pilots[0]?.id;
    let tab="tree",query="",domain="All",appearanceIndex=0,compareId="",confirmReset=false,notice="",alive=true;
    const $=selector=>app.querySelector(selector);
    const group=p=>p.series||"Dragon Ball";
    const img=(asset,alt,cls="",fallback="")=>'<img class="'+cls+'" src="'+esc(art(known(asset)||!fallback?asset:fallback))+'" alt="'+esc(alt)+'">';
    function destroy(){
      if(!alive)return;alive=false;app.classList.remove("growth-host");
      app.removeEventListener("click",click);app.removeEventListener("change",change);app.removeEventListener("input",input);
      if(closeActive===destroy)closeActive=null;
    }
    const face=p=>{const a=p.appearances[0];return "faces/"+(known("faces/"+a.sprite+".webp")?a.sprite:p.sprite)+".webp";};
    const options=(items,selected,label)=>items.map((p,i)=>'<option value="'+esc(label?p.id:i)+'"'+((label?p.id:i)===selected?" selected":"")+'>'+esc(label?p.name:(p.source==="campaign"?"Episode "+String(p.chapter+1).padStart(2,"0"):"Mission "+(p.index+1))+" · "+p.title+(p.fighterId!==chosen&&p.source==="campaign"?" · "+(G.fighter(p.fighterId)?.name||""):""))+'</option>').join("");
    function roster(){
      const filtered=pilots.filter(p=>(domain==="All"||group(p)===domain)&&p.name.toLowerCase().includes(query.toLowerCase()));
      $("#gw-list").innerHTML=filtered.length?filtered.map(p=>{
        const v=G.sheet(profile,p.id),a=p.id===chosen;
        return btn("pilot",img(face(p),"")+'<span><strong>'+esc(p.name)+'</strong><small>LV '+v.level+' · '+v.available+' SP</small></span>',"gw-person"+(a?" current":""),'data-id="'+esc(p.id)+'"'+(a?' aria-current="true"':""));
      }).join(""):'<p class="gw-muted">No pilots match this search.</p>';
      $("#gw-domain").value=domain;
    }
    function setPilot(id){
      if(!pilots.some(p=>p.id===id))return;
      chosen=id;appearanceIndex=0;compareId="";confirmReset=false;notice="";roster();content();
    }
    function toolset(p){
      const nodes=p.branches.map(branch=>'<section class="gw-path"><header><span class="gw-path-icon" aria-hidden="true">'+({assault:"↗",volley:"✦",guard:"◇",reserve:"◎",support:"⌖",medicine:"✚",endurance:"⬡"}[branch.key]||"✦")+'</span><h3>'+esc(branch.label)+'</h3></header>'+
        branch.nodes.map(n=>{
          const check=G.inspectNode(p,n),ready=check.state==="ready",learned=check.state==="learned";
          return '<article class="gw-node '+(learned?"learned":ready?"available":"locked")+'"><div class="gw-node-tier">'+["FOUNDATION","REFINEMENT","CAPSTONE"][n.tier-1]+'</div><h4>'+esc(n.name)+'</h4><p>'+esc(effects(n.bonuses))+'</p>'+
            (ready?btn("learn","Learn · 1 SP","gw-learn",'data-id="'+n.id+'" aria-label="Learn '+esc(n.name)+' for 1 skill point"'):
              '<span class="gw-state">'+(learned?"✓ ":"")+esc(check.reason)+'</span>')+'</article>';
        }).join("")+'</section>').join("");
      return '<div class="gw-sectionrow"><div><h2>Skill tree</h2><p>Spend one SP per skill. Each refinement needs its foundation. Choose one capstone.</p></div><b class="gw-sp">'+p.available+' SP available</b></div>'+
        '<div class="gw-branches">'+nodes+'</div><div class="gw-respec">'+
        (confirmReset?'<p>Refund all '+p.spent+' spent SP for '+esc(p.name)+'? XP and episode wins stay on the sheet.</p>'+btn("reset","Refund "+p.spent+" SP","gw-learn")+btn("keep","Keep build","gw-quiet"):
        '<p>Learned skills and level bonuses apply when this pilot deploys.</p>'+btn("askreset","Respec pilot","gw-quiet",p.spent?"":"disabled"))+'</div>';
    }
    function lorePanel(p,a,sample){
      const others=pilots.filter(x=>x.id!==p.id),rival=others.find(x=>x.id===compareId)||others.find(x=>group(x)===group(p))||others[0];
      compareId=rival?.id||"";
      const choices=rival?visibleAppearances(rival):[],op=choices.find(x=>x.arc===a.arc&&x.source===a.source)||choices[0];
      const opposing=rival&&op?preview(profile,rival,op):null;
      const u=sample.unit,k=u.kit||{},resource=k.resource||"Ki",model=sample.lore,r=opposing?.lore;
      const techniques=[["Close attack",k.strike],["Ranged / approach",k.blast],["Finishing technique",k.beam],["Support",k.supportName]];
      if(k.transform)techniques.push(["Story kit transformation",k.transform]);
      const utilities={heal:"Restore a wounded ally’s HP.",ward:"Shield an ally through the enemy phase.",mark:"Expose a foe to an ally’s follow-up.",blind:"Interrupt a foe’s announced attack.",rally:"Transfer energy to a teammate."};
      const comparison=model&&r?'<div class="gw-stat-table" role="table" aria-label="Lore stat comparison"><div class="gw-stat-title" role="row"><span></span><b>'+esc(p.name)+'</b><b>'+esc(rival.name)+'</b></div>'+
        loreRows.map(([key,label])=>{
          const x=Number(model[key]),y=Number(r[key]),max=Math.max(x,y,1);
          if(!Number.isFinite(x)||!Number.isFinite(y))return "";
          return '<div class="gw-stat-row" role="row"><span>'+esc(label)+'</span><span>'+fmt(x)+'<i><em style="width:'+100*x/max+'%"></em></i></span><span>'+fmt(y)+'<i><em style="width:'+100*y/max+'%"></em></i></span></div>';
        }).join("")+'</div>':'<p class="gw-muted">No lore comparison is available for this appearance.</p>';
      return '<div class="gw-combat"><section class="gw-box"><p class="gw-kicker">DEPLOYMENT KIT</p><h2>'+esc(u.role||p.role)+'</h2><p>'+esc(sample.source?.description||"")+'</p>'+
        '<div class="gw-vitals"><span><b>'+fmt(u.maxHp??0)+'</b> max HP</span><span><b>'+fmt(u.maxKi??0)+'</b> max '+esc(resource)+'</span></div>'+
        '<dl>'+techniques.filter(([,v])=>v).map(([key,val])=>'<div><dt>'+key+'</dt><dd>'+esc(val)+'</dd></div>').join("")+'</dl><p class="gw-tip">'+esc(utilities[k.utility]||"Use the pilot’s support command in battle.")+'</p>'+
        '<h3>Growth bonuses</h3><p>'+esc(effects(p.bonuses)||"Learn a foundation to add a build bonus.")+'</p></section>'+
        '<section class="gw-box"><p class="gw-kicker">LORE COMPARISON</p><h2>Combat indices</h2><label>Compare with <select id="gw-compare">'+options(others,compareId,true)+'</select></label>'+
        '<p class="gw-eras">'+esc(model?.era||a.arc)+' / '+esc(r?.era||op?.arc||"")+'</p>'+comparison+'<p class="gw-tip">'+esc(model?.rationale||model?.reason||"")+'</p></section></div>';
    }
    function history(p){
      const earned=new Set(p.episodes),seen=new Set();
      const episodes=p.appearances.filter(a=>!seen.has(a.key)&&seen.add(a.key));
      return '<div class="gw-sectionrow"><div><h2>Deployment record</h2><p>'+p.episodes.length+' of '+p.eligibleEpisodes.length+' eligible episodes credited.</p></div></div>'+
        SagaSupportOrders.service(profile,p)+'<section class="gw-box gw-history"><p>Each pilot earns '+G.XP_PER_CLEAR+' XP the first time they deploy on the winning side of an eligible episode. Clearing it again with a different pilot can earn that pilot their own credit.</p>'+
        '<details><summary>XP curve and older saves</summary><p>Start at level 1 with one skill point. Each level adds one skill point and 2 maximum HP. Existing episode clears can earn pilot credit when that pilot next wins the episode.</p>'+
        '<div class="gw-curve">'+G.CURVE.map((xp,i)=>'<span><small>LV '+(i+1)+'</small>'+xp+' XP</span>').join("")+'</div></details>'+
        '<ol>'+episodes.map(a=>'<li><div><strong>'+esc(a.title)+'</strong><small>'+esc(a.arc||"Campaign")+' · '+(a.source==="campaign"?"Episode "+(a.chapter+1):"Mission "+(a.index+1))+'</small></div><b class="'+(earned.has(a.key)?"done":"")+'">'+(earned.has(a.key)?"✓ 100 XP":"Available")+'</b></li>').join("")+'</ol></section>';
    }
    function content(){
      const p=G.sheet(profile,chosen);if(!p)return;
      const list=visibleAppearances(p),a=list[appearanceIndex]||list[0],sample=preview(profile,p,a);
      const xp=p.nextXP==null?100:Math.max(0,Math.min(100,(p.xp-p.priorXP)/(p.nextXP-p.priorXP)*100));
      const f=G.fighter(a.fighterId);
      const nextTier=p.level<3?(p.level===1?"Refinements":"Capstones")+" open at level "+(p.level+1)+".":"";
      $("#gw-content").innerHTML='<div class="gw-sheetbanner" style="--gw-scene:url(&quot;'+esc(art(sample.field))+'&quot;)"><div class="gw-pilot-copy"><p class="gw-kicker">'+esc(group(p).toUpperCase())+' · '+esc(f?.role||p.role)+'</p>'+
        '<h2>'+esc(p.name)+'</h2><p class="gw-era">'+esc(sample.lore?.era||a.arc||a.title)+'</p><div class="gw-xpline"><span>LEVEL <b>'+p.level+'</b></span><strong>'+p.available+' SP</strong></div>'+
        '<div class="gw-xpbar" role="progressbar" aria-label="Progress toward next pilot level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(xp)+'"><i style="width:'+xp+'%"></i></div>'+
        '<p class="gw-xptext">'+p.xp+' XP · '+(p.nextXP==null?"Maximum level":(p.nextXP-p.xp)+' XP to level '+(p.level+1)+' and +1 SP')+'</p>'+
        (nextTier?'<p class="gw-nexttier">'+nextTier+'</p>':"")+'</div>'+
        img("sprites/"+sample.sprite+".webp",p.name,"gw-pilot-art","sprites/"+a.sprite+".webp")+'</div>'+
        '<div class="gw-tabs" role="group" aria-label="Pilot sheet sections">'+[["tree","Skill tree"],["combat","Combat profile"],["record","Service record"]].map(([key,label])=>btn("tab",label,key===tab?"selected":"",'data-id="'+key+'" aria-pressed="'+(key===tab)+'"')).join("")+'</div>'+
        (tab==="combat"?'<label class="gw-appearance">Inspect appearance <select id="gw-appearance">'+options(list,appearanceIndex,false)+'</select></label>':"")+
        (tab==="tree"?toolset(p):tab==="combat"?lorePanel(p,a,sample):history(p))+'<div class="gw-notice" role="status">'+esc(notice)+'</div>';
      $("#gw-mobile").value=p.id;
    }
    function click(e){
      const b=e.target.closest("[data-growth]");if(!b||!app.contains(b)||b.disabled)return;
      const go=b.dataset.growth,key=b.dataset.id;
      if(go==="home"){destroy();home();return;}
      if(go==="pilot"){setPilot(key);return;}
      if(go==="tab"){tab=key;notice="";confirmReset=false;content();return;}
      if(go==="learn"){
        const r=G.buy(profile,chosen,key);notice=r.ok?r.skill+" learned. "+r.available+" SP available.":r.reason;
        if(r.ok)save();confirmReset=false;roster();content();return;
      }
      if(go==="askreset"){confirmReset=true;content();$("#gw-content [data-growth=reset]")?.focus({preventScroll:true});return;}
      if(go==="keep"){confirmReset=false;content();return;}
      if(go==="reset"){const r=G.respec(profile,chosen);notice=r.ok?r.refunded+" SP refunded.":r.reason;confirmReset=false;if(r.ok)save();roster();content();}
    }
    function change(e){
      if(e.target.id==="gw-domain"){domain=e.target.value;roster();}
      if(e.target.id==="gw-mobile")setPilot(e.target.value);
      if(e.target.id==="gw-appearance"){appearanceIndex=Number(e.target.value);notice="";content();}
      if(e.target.id==="gw-compare"){compareId=e.target.value;content();}
    }
    function input(e){if(e.target.id==="gw-search"){query=e.target.value;roster();}}
    app.innerHTML='<section class="gw-shell"><div class="gw-top">'+btn("home","← Campaign","gw-back")+'<span>INTERMISSION</span></div>'+
      '<header class="gw-header"><div><p class="gw-kicker">PILOT DEVELOPMENT</p><h1>Character sheets</h1></div><span>'+pilots.length+' pilots</span></header>'+
      '<label class="gw-mobilepick">Pilot <select id="gw-mobile">'+options(pilots,chosen,true)+'</select></label>'+
      '<div class="gw-layout"><aside class="gw-roster"><h2>Roster</h2><input id="gw-search" type="search" placeholder="Find a pilot" aria-label="Find a pilot">'+
      '<select id="gw-domain" aria-label="Filter roster by series">'+["All","Dragon Ball","Naruto","One Piece"].map(x=>'<option>'+x+'</option>').join("")+'</select><div id="gw-list"></div></aside>'+
      '<div id="gw-content" class="gw-content"></div></div></section>';
    app.classList.add("growth-host");app.addEventListener("click",click);app.addEventListener("change",change);app.addEventListener("input",input);
    closeActive=destroy;roster();if(chosen)content();else $("#gw-content").textContent="No story pilots are registered.";
    window.scrollTo(0,0);return {destroy};
  }
  G.open=open;G.close=()=>closeActive?.();
})();
