/* Pilot growth is personal. A receipt is one distinct story victory for an
   actual participant. XP and skill points are derived from those receipts. */
(() => {
  "use strict";
  const root=window;
  const XP_PER_CLEAR=100;
  const CURVE=Object.freeze([0,100,200,350,550,800,1100]);
  const formFamilies={
    ssjgoku:"goku",kaioken:"goku",kidturtle:"goku",kidgoku:"goku",gokuecho:"goku",
    tournamentgoku:"goku",namekgoku:"goku",namekgohan:"gohan",namekkrillin:"krillin",bandityamcha:"yamcha",namekvegeta:"vegeta",
    adultgoku:"goku",buubasegoku:"goku",buufinalgoku:"goku",ssj3goku:"goku",ssj2vegeta:"vegeta",majinvegeta:"vegeta",
    adultgohan:"gohan",ultimategohan:"gohan",buupiccolo:"piccolo",
    ssjvegeta:"vegeta",ssjtrunks:"futuretrunks",armoredtrunks:"futuretrunks",grade3trunks:"futuretrunks",
    kamiccolo:"piccolo",piccoloecho:"piccolo",teengohan:"gohan",ssj2gohan:"gohan",ssj2awakened:"gohan",
    geninnaruto:"naruto",geninsasuke:"sasuke"
  };
  const family=id=>formFamilies[id]||id;
  const modifierKeys=["hp","energy","melee","ranged","guard","heal","focus","supportRange"];
  const values={
    assault:[{melee:3},{melee:4},{melee:5,hp:3}],
    volley:[{ranged:3},{ranged:4},{ranged:5,energy:1}],
    guard:[{guard:2},{hp:5,guard:1},{guard:4,hp:4}],
    reserve:[{energy:1},{focus:1},{energy:1,guard:2}],
    medicine:[{heal:3},{heal:4},{heal:6,energy:1}],
    support:[{guard:2},{supportRange:1},{focus:1,hp:6}],
    endurance:[{hp:4},{guard:2,hp:3},{hp:8,melee:2}]
  };
  // Each path has a foundation, a refinement and a mutually exclusive
  // capstone. Technique names describe practice within the existing kit.
  const lane=(label,key,a,b,c)=>({label,key,names:[a,b,c]});
  const trees={
    acrobat:[
      lane("Pole control","assault","Balanced grip","Hook and sweep","Meridian master"),
      lane("Vault footwork","endurance","Soft landing","Airborne recovery","Red Comet follow-through"),
      lane("Blue Trace","support","Signal the opening","Read a second line","Relay captain")],
    turtle:[
      lane("Martial form","assault","Balanced stance","Combination timing","Unbroken combination"),
      lane("Ki projection","volley","Breath control","Measured release","Focused wave"),
      lane("Defensive form","guard","Ready guard","Rooted stance","Unshaken defense")],
    saiyan:[
      lane("Assault rhythm","assault","Forward pressure","Follow-through","Relentless offense"),
      lane("Ki bombardment","volley","Aim correction","Controlled volley","Concentrated barrage"),
      lane("Battle reserve","reserve","Held reserve","Measured breathing","Second wind")],
    namek:[
      lane("Namekian combat","assault","Grounded stance","Counter sequence","Decisive palm"),
      lane("Ki shaping","volley","Steady channel","Narrow the beam","Piercing focus"),
      lane("Guardian duty","support","Protective stance","Expanded cover","Guardian’s reserve")],
    healer:[
      lane("Healing control","medicine","Steady hands","Sustained restoration","Precise restoration"),
      lane("Survival","guard","Take cover","Absorb the shock","Safe retreat"),
      lane("Energy reserve","reserve","Conserve energy","Focused recovery","Emergency reserve")],
    engineer:[
      lane("Capsule launcher","volley","Calibrate sights","Rocket alignment","Precision payload"),
      lane("Field medicine","medicine","Capsule triage","Medical calibration","Emergency treatment"),
      lane("Field kit","reserve","Spare cartridge","Rapid resupply","Prepared for anything")],
    android:[
      lane("Servo control","assault","Force calibration","Impact alignment","Maximum leverage"),
      lane("Energy systems","volley","Output control","Beam alignment","Concentrated output"),
      lane("Defensive systems","guard","Stabilizers","Impact damping","Reinforced frame")],
    champion:[
      lane("Tournament boxing","assault","Ready stance","Counterpunch timing","Champion’s combination"),
      lane("Ring conditioning","endurance","Roll with the fall","Recover footing","Stay in the ring"),
      lane("Crowd protection","support","Stand between","Cover the crowd","People’s champion")],
    naruto:[
      lane("Clone feints","assault","Watch the opening","Staggered approach","Perfect follow-up"),
      lane("Chakra control","reserve","Chakra reserve","Measured flow","Efficient molding"),
      lane("Squad support","support","Cover a teammate","Wider diversion","Protected approach")],
    sasuke:[
      lane("Taijutsu","assault","Balanced footing","Intercepting step","Clean counter"),
      lane("Fire Style","volley","Breath timing","Directed release","Focused fire"),
      lane("Observation","support","Read the stance","Wider opening","Controlled response")],
    sakura:[
      lane("Kunai form","assault","Firm grip","Close intercept","Precise interception"),
      lane("Chakra control","reserve","Measured flow","Focused recovery","Efficient reserve"),
      lane("Escort defense","support","Stay between","Cover the route","Unbroken escort")],
    kakashi:[
      lane("Silent approach","assault","Balanced landing","Hidden approach","Precise takedown"),
      lane("Ninjutsu control","volley","Chakra shaping","Measured release","Exact delivery"),
      lane("Tracking discipline","support","Read the ground","Wider search","Protect the team")],
    haku:[
      lane("Senbon accuracy","volley","Needle alignment","Pressure-point aim","Precision volley"),
      lane("Silent movement","guard","Quiet footing","Break line of sight","Guarded withdrawal"),
      lane("Ice Release control","reserve","Steady molding","Measured flow","Mirror reserve")],
    rubber:[
      lane("Rubber striking","assault","Set the feet","Snapback timing","Full follow-through"),
      lane("Elastic endurance","endurance","Roll with impact","Recover the stance","Stay on your feet"),
      lane("Captain’s call","support","Watch the crew","Carry the call","Rally the deck")],
    sword:[
      lane("Three-Sword Style","assault","Blade alignment","Cutting rhythm","Decisive crosscut"),
      lane("Blade defense","guard","Guard line","Turn the blade","Unbroken guard"),
      lane("Concentration","reserve","Steady breathing","Recover focus","Sustained form")],
    navigator:[
      lane("Quarterstaff","assault","Staff balance","Measured sweep","Precise counter"),
      lane("Navigation","support","Read the field","Wider lookout","Chart the opening"),
      lane("Evasive footing","guard","Plan an exit","Break contact","Safe passage")],
    cook:[
      lane("Kicking form","assault","Stable pivot","Heel placement","Finishing kick"),
      lane("Galley support","medicine","Prep the ration","Portion control","Restorative meal"),
      lane("Kitchen stamina","reserve","Paced effort","Recover breath","Service reserve")]
  };
  const discipline=id=>({
    ali:"acrobat",
    bulma:"engineer",dende:"healer",piccolo:"namek",nail:"namek",vegeta:"saiyan",futuretrunks:"saiyan",
    android16:"android",android17:"android",android18:"android",naruto:"naruto",sasuke:"sasuke",sakura:"sakura",kakashi:"kakashi",haku:"haku",
    luffy:"rubber",zoro:"sword",nami:"navigator",sanji:"cook",mrsatan:"champion"
  })[id]||"turtle";
  const blank=()=>Object.fromEntries(modifierKeys.map(k=>[k,0]));
  const level=xp=>CURVE.reduce((n,threshold)=>n+Number(xp>=threshold),0);
  const object=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
  const heroId=u=>family(u.fighterId||u.id);
  let cached=null;
  function catalog(){
    const stages=root.SAGA_STAGES||[],routes=root.SagaRoutes?.all?.()||[],fighters=root.DBEngine?.fighters?.()||[];
    const signature=stages.length+"|"+fighters.length+"|"+routes.map(r=>r.key+":"+r.stages.length).join(",");
    if(cached?.signature===signature)return cached;
    const pilots=new Map(),episodes=new Map(),registry=new Map(fighters.map(f=>[f.id,f]));
    function add(key,appearance,members){
      const episode={...appearance,key,allowed:new Set()};episodes.set(key,episode);
      for(const member of members){
        const ref=typeof member==="string"?member:(member?.fighter||member?.id);
        const f=registry.get(ref);if(!f)continue;
        const id=family(f.id),base=registry.get(id)||f;episode.allowed.add(id);
        if(!pilots.has(id))pilots.set(id,{id,name:base.name,sprite:base.sprite||id,role:base.role,
          series:root.SagaLore?.build?.(id,{exhibition:true})?.series,appearances:[],episodes:[]});
        const pilot=pilots.get(id);
        if(!pilot.episodes.includes(key))pilot.episodes.push(key);
        if(!pilot.appearances.some(a=>a.key===key&&a.fighterId===f.id))pilot.appearances.push({...appearance,key,fighterId:f.id,sprite:f.sprite||f.id});
      }
    }
    if(root.DBEngine)for(const s of stages){
      let roster;
      try{roster=root.DBEngine.roster(s.index);}catch{continue;} // Content packs may still be registering at boot.
      add("campaign/"+s.id,{source:"campaign",chapter:s.index,title:s.title,arc:s.arc,stage:s,routeKey:null},roster);
    }
    for(const r of routes)r.stages.forEach((s,i)=>{
      add("route/"+r.id+"/"+s.id,{source:"route",chapter:s.arena||0,index:i,title:s.title,arc:r.title,stage:s,routeKey:r.key},s.heroes||[]);
    });
    cached={signature,pilots,episodes,registry};return cached;
  }
  function tree(id){
    id=family(id);
    return trees[discipline(id)].map((branch,i)=>{
      const prefix=["a","b","c"][i];
      return {...branch,id:prefix,nodes:branch.names.map((name,j)=>({
        id:prefix+(j+1),name,path:branch.label,tier:j+1,minLevel:j+1,cost:1,
        requires:j?prefix+j:null,capstone:j===2,bonuses:{...values[branch.key][j]}
      }))};
    });
  }
  function cleanPilot(raw,p){
    const earned=Array.isArray(raw?.episodes)?raw.episodes:[];
    const episodes=[...new Set(earned.filter(key=>p.episodes.includes(key)))];
    const lv=level(episodes.length*XP_PER_CLEAR),nodes=tree(p.id).flatMap(b=>b.nodes);
    const proposed=Array.isArray(raw?.skills)?[...new Set(raw.skills)]:[],skills=[];
    let chosenCap=false;
    for(let tier=1;tier<=3;tier++)for(const id of proposed){
      const n=nodes.find(n=>n.id===id&&n.tier===tier);
      if(!n||n.minLevel>lv||skills.length>=lv||(n.requires&&!skills.includes(n.requires))||(n.capstone&&chosenCap))continue;
      skills.push(n.id);if(n.capstone)chosenCap=true;
    }
    return raw?.reset===true&&!skills.length?{episodes,skills,reset:true}:{episodes,skills};
  }
  function sanitize(input){
    const raw=input?.growth??input,all={version:1,pilots:{}};
    if(raw?.version!==1||!object(raw.pilots))return all;
    for(const p of catalog().pilots.values()){
      const clean=cleanPilot(raw.pilots[p.id],p);
      if(clean.episodes.length||clean.skills.length||clean.reset)all.pilots[p.id]=clean;
    }
    return all;
  }
  function sheet(profile,id){
    id=family(id);const p=catalog().pilots.get(id);if(!p)return null;
    const item=cleanPilot(profile?.growth?.version===1?profile.growth.pilots?.[id]:null,p);
    const xp=item.episodes.length*XP_PER_CLEAR,lv=level(xp),branches=tree(id),mod=blank();
    mod.hp=(lv-1)*2;
    for(const n of branches.flatMap(b=>b.nodes).filter(n=>item.skills.includes(n.id)))
      for(const [key,amount] of Object.entries(n.bonuses))mod[key]+=amount;
    mod.supportRange=Math.min(1,mod.supportRange);
    return {...p,...item,eligibleEpisodes:[...p.episodes],xp,level:lv,available:lv-item.skills.length,spent:item.skills.length,
      priorXP:CURVE[lv-1],nextXP:CURVE[lv]??null,branches,bonuses:mod};
  }
  function progress(profile,id){
    const s=sheet(profile,id);if(!s)return null;
    return {id:s.id,level:s.level,xp:s.xp,intoLevel:s.nextXP==null?0:s.xp-s.priorXP,
      needed:s.nextXP==null?0:s.nextXP-s.priorXP,remaining:s.nextXP==null?0:s.nextXP-s.xp,
      nextXP:s.nextXP,availableSP:s.available,spentSP:s.spent,earnedEpisodes:s.episodes.length};
  }
  function merge(localProfile,incoming){
    const local=sanitize(localProfile),remote=sanitize(incoming),merged={version:1,pilots:{}};
    const raw=localProfile?.growth??localProfile;
    for(const p of catalog().pilots.values()){
      const a=local.pilots[p.id],b=remote.pilots[p.id];if(!a&&!b)continue;
      const localBuild=raw?.version===1&&Object.hasOwn(raw.pilots||{},p.id);
      const build=localBuild?a:b;
      const clean=cleanPilot({episodes:[...(a?.episodes||[]),...(b?.episodes||[])],skills:build?.skills||[],reset:build?.reset===true},p);
      if(clean.skills.length||clean.episodes.length||clean.reset)merged.pilots[p.id]=clean;
    }
    return merged;
  }
  function inspectNode(p,n){
    if(p.skills.includes(n.id))return {state:"learned",reason:"Learned"};
    const cap=p.branches.flatMap(b=>b.nodes).find(x=>x.capstone&&p.skills.includes(x.id));
    if(n.capstone&&cap)return {state:"exclusive",reason:"Incompatible with "+cap.name};
    if(p.level<n.minLevel)return {state:"locked",reason:"Requires level "+n.minLevel};
    if(n.requires&&!p.skills.includes(n.requires)){
      const req=p.branches.flatMap(b=>b.nodes).find(x=>x.id===n.requires);
      return {state:"locked",reason:"Requires "+req.name};
    }
    if(p.available<n.cost)return {state:"points",reason:"Needs 1 skill point"};
    return {state:"ready",reason:"Learn for 1 SP"};
  }
  function buy(profile,id,nodeId){
    const p=sheet(profile,id),n=p?.branches.flatMap(b=>b.nodes).find(n=>n.id===nodeId);
    if(!n)return {ok:false,reason:"Unknown pilot or skill."};
    const check=inspectNode(p,n);if(check.state!=="ready")return {ok:false,reason:check.reason};
    const clean=sanitize(profile);clean.pilots[p.id]={episodes:p.episodes,skills:[...p.skills,n.id]};profile.growth=clean;
    return {ok:true,skill:n.name,available:p.available-1};
  }
  function respec(profile,id){
    const p=sheet(profile,id);if(!p)return {ok:false,reason:"Unknown pilot."};
    const clean=sanitize(profile);
    clean.pilots[p.id]={episodes:p.episodes,skills:[],reset:true};
    profile.growth=clean;return {ok:true,refunded:p.skills.length};
  }
  function episodeFor(s){
    if(!s||s.versus||s.cup||s.showcase||s.dojo)return null;
    const r=root.SagaRoutes?.of?.(s),db=catalog();
    if(r){
      const index=root.SagaRoutes.index(s),stage=r.stages[index];
      return stage?db.episodes.get("route/"+r.id+"/"+stage.id)||null:null;
    }
    if(s.exhibition!==false||s.routeKey||s.voyageIndex!=null)return null;
    const stage=root.SAGA_STAGES?.[s.chapter];return stage?db.episodes.get("campaign/"+stage.id)||null:null;
  }
  function apply(profile,s){
    if(!s||s.growthSnapshot||s.phase!=="player"||s.round!==1||s.stats?.actions!==0)return s;
    const episode=episodeFor(s);if(!episode)return s;
    const participants=[];
    for(const u of s.units.filter(u=>u.team==="hero")){
      const id=heroId(u);if(!episode.allowed.has(id))continue;
      const p=sheet(profile,id);if(!p)continue;
      if(!participants.includes(id))participants.push(id);
      u.growth={pilot:id,level:p.level,skills:[...p.skills],...p.bonuses};
      u.hp+=p.bonuses.hp;u.maxHp+=p.bonuses.hp;u.ki+=p.bonuses.energy;u.maxKi+=p.bonuses.energy;
    }
    s.growthSnapshot={version:1,episode:episode.key,participants};
    return s;
  }
  function award(profile,s){
    const receipt={pilots:[],totalXP:0};
    if(s?.phase!=="won")return receipt;
    const episode=episodeFor(s);if(!episode)return receipt;
    const participants=s.growthSnapshot?.episode===episode.key?s.growthSnapshot.participants:s.units.filter(u=>u.team==="hero").map(heroId);
    if(!Array.isArray(participants))return receipt;
    const data=sanitize(profile);
    for(const id of new Set(participants.map(family))){
      const pilot=catalog().pilots.get(id);
      if(!pilot||!episode.allowed.has(id))continue;
      const item=data.pilots[id]||{episodes:[],skills:[]};if(item.episodes.includes(episode.key))continue;
      const oldLevel=level(item.episodes.length*XP_PER_CLEAR);item.episodes.push(episode.key);data.pilots[id]=item;
      const lv=level(item.episodes.length*XP_PER_CLEAR);
      receipt.pilots.push({id,name:pilot.name,xp:XP_PER_CLEAR,oldLevel,level:lv,points:lv-oldLevel});
      receipt.totalXP+=XP_PER_CLEAR;
    }
    if(receipt.totalXP){profile.growth=data;s.growthAward={...receipt,episode:episode.key};}
    return receipt;
  }
  const bonus=(u,key)=>modifierKeys.includes(key)?Number(u?.growth?.[key])||0:0;
  root.SagaGrowth={XP_PER_CLEAR,CURVE,family,tree,sheet,progress,buy,respec,sanitize,export:sanitize,merge,apply,award,bonus,inspectNode,
    pilots:()=>[...catalog().pilots.values()],fighter:id=>catalog().registry.get(id)||null};
})();
