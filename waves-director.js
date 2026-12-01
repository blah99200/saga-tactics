/* Two story encounters from Team 7's first mission. All mutable encounter
   data lives in the battle checkpoint. Exhibition fighters keep their kits. */
window.SagaWavesDirector=(()=>{
  const naruto="geninnaruto",sasuke="geninsasuke";
  const fighter=(s,id)=>s.units.find(u=>u.fighterId===id);
  const distance=(a,b)=>DBEngine.distance(a,b);
  function install(s,stage){
    if(s.routeKey!=="waves" || s.wavesDirector || !["the-water-prison","inside-the-mirrors"].includes(stage.id))return;
    const prison=stage.id==="the-water-prison",u=fighter(s,naruto),v=fighter(s,sasuke);
    s.wavesDirector={version:1,kind:prison?"prison":"mirrors",through:0,intercepted:false,flareThrough:0};
    s.rule=prison?"water-prison":"mirror-circle";
    s.mission.id=stage.id;
    const boss=s.units.find(f=>f.leader),wing=s.units.find(f=>f.team==="enemy"&&!f.leader);
    const positions=prison?["1,3","1,5","9,2","4,4"]:["3,4","2,3","6,3","5,3"];
    [u.cell,v.cell,boss.cell,wing.cell]=positions;
    s.maxRounds=prison?8:10;
    // Re-use existing portraits; the renderer gives these landmarks their own labels.
    if(prison){
      const c=s.cells.find(c=>c.id==="9,1");
      c.terrain="water";c.opTile={type:"prison",label:"Kakashi · Water Prison",sprite:"kakashi",active:true};
      s.cells.find(c=>c.id===boss.cell).terrain="water";
    }else for(const id of ["2,2","4,1","6,2","6,4","4,5","2,4"]){
      s.cells.find(c=>c.id===id).opTile={type:"ice",label:"Haku’s Ice Mirror",active:true};
    }
    s.log.push(objective(s));
    // Rebuild the initial tells after the route assigns its fixed deployment.
    DBEngine.deploy(s,s.units.map(f=>f.cell));
  }
  const concealActive=s=>s.wavesDirector.through>=s.round;
  const flareActive=(s,u)=>!!s.wavesDirector&&u.fighterId===naruto&&s.wavesDirector.flareThrough>=s.round;
  const hasReflection=s=>fighter(s,"iceimage")?.hp>0;
  const senbon=s=>!s.broken&&s.threats.find(t=>t.directorVolley&&t.targets.includes(fighter(s,naruto).cell)&&
    s.units.find(f=>f.id===t.actor)?.blindRound!==s.round);
  function objective(s){
    if(s.wavesDirector.kind==="prison"){
      return concealActive(s)?"Naruto is the hidden shuriken. Sasuke must aim Double Shuriken Throw at Zabuza within 4 hexes, through round "+s.wavesDirector.through+".":
        "Free Kakashi. Move Naruto next to Sasuke, then use Support · Become the Second Shuriken. Sasuke throws from within 4 hexes of Zabuza.";
    }
    if(!hasReflection(s))return "Haku’s reflection is broken. Bring Naruto within 2 hexes of Haku and use Support · Lower Your Kunai.";
    if(flareActive(s,fighter(s,naruto)))return "Red chakra through round "+s.wavesDirector.flareThrough+": Naruto gains 2 movement and double direct attack damage. Break the Mirror Image, then approach Haku.";
    return s.wavesDirector.intercepted?"Break the Mirror Image with ordinary attacks. Bring Naruto within 2 hexes of Haku and lower his kunai.":
      "Break the Mirror Image. While Haku aims at Naruto, Sasuke can stand beside him and use Support · Intercept the Senbon to awaken a brief red-chakra flare.";
  }
  function forecasts(s,threats){
    const boss=s.units.find(u=>u.leader),t=threats.find(t=>t.actor===boss.id);
    if(!t)return;
    if(s.wavesDirector.kind==="prison"){
      // Holding Kakashi requires continuous contact; only the clone can pursue.
      boss.pursuedRound=s.round;
      Object.assign(t,{name:"Water Prison Jutsu",center:boss.cell,pattern:"prison",targets:[],damage:0,heal:0,
        advance:false,energyGain:0,energyCost:0,description:"Zabuza must keep one hand in Kakashi’s prison. His water clone covers the shore."});
      return;
    }
    const n=fighter(s,naruto);
    if(!hasReflection(s)||!n?.hp||s.wavesDirector.intercepted||distance(boss.cell,n.cell)>6||boss.ki<1)return;
    Object.assign(t,{name:boss.kit.blast,pattern:"snipe",center:n.cell,targets:[n.cell],damage:20,heal:0,range:6,
      advance:false,energyGain:0,energyCost:1,directorVolley:true,
      description:"Haku aims senbon at Naruto’s marked hex. Move off the tile, or have adjacent Sasuke intercept the volley."});
  }
  function moves(s,u,add){
    const d=s.wavesDirector,n=fighter(s,naruto),v=fighter(s,sasuke),boss=s.units.find(b=>b.leader);
    function command(id,name,note,cost,range,target,reason){
      const reach=distance(u.cell,target.cell)<=range;
      const m=add(id,name,note,cost,range,0,reach&&target.hp?[target.cell]:[],reason);
      m.directorNote=note;m.orderGroup=id==="waves-throw"?"attack":"support";
      return m;
    }
    if(d.kind==="prison"){
      if(u===n)command("waves-hide","Become the Second Shuriken",
        "Naruto transforms into the hidden blade beside Sasuke. On this or the next round, Sasuke can free Kakashi with Double Shuriken Throw.",1,1,v,
        concealActive(s)?"Naruto is already concealed in Sasuke’s shuriken.":distance(n.cell,v.cell)>1?"Stand next to Sasuke.":"");
      if(u===v)command("waves-throw","Double Shuriken Throw",
        "Throw the visible windmill and Naruto’s hidden blade. Naruto transforms back and forces Zabuza’s hand out of the Water Prison. This frees Kakashi immediately.",1,4,boss,
        !concealActive(s)?"Naruto must first use Become the Second Shuriken.":distance(v.cell,boss.cell)>4?"Move within 4 hexes of Zabuza.":"");
      return;
    }
    if(u===v){
      const cost=Math.ceil(v.maxHp*.25);
      const reason=d.intercepted?"Sasuke has already intercepted the volley.":!senbon(s)?"Naruto must be on Haku’s marked senbon tile.":distance(v.cell,n.cell)>1?"Stand next to Naruto.":v.hp<=cost?"Sasuke needs more than "+cost+" HP to intercept.":"";
      const m=command("waves-cover","Intercept the Senbon","Sasuke takes the marked volley now ("+cost+" HP). Haku’s queued shot is spent. Naruto gains 2 movement and double direct attack damage through round "+(s.round+1)+". Once per battle.",0,1,n,reason);
      m.healthCost=cost;
    }
    if(u===n)command("waves-spare","Lower Your Kunai","Naruto recognizes the hunter behind the broken mask. Spare Haku and clear the bridge encounter.",0,2,boss,
      hasReflection(s)?"First shatter the Mirror Image.":distance(n.cell,boss.cell)>2?"Approach within 2 hexes of Haku.":"");
  }
  function act(s,u,m,target,events,finish){
    const d=s.wavesDirector,n=fighter(s,naruto),v=fighter(s,sasuke),boss=s.units.find(f=>f.leader);
    const cue=(type,actor,to,text,extras={})=>events.push({type,actor:actor.id,from:actor.cell,to:to.cell,text,amount:0,...extras});
    if(m.id==="waves-hide"){
      d.through=s.round+1;
      cue("transform",n,v,"Naruto transforms into the second windmill shuriken.",{technique:m.name,targetId:v.id,wavesEffect:"shuriken"});
    }else if(m.id==="waves-throw"){
      cue("team",v,boss,"Sasuke throws two shuriken. The second changes back into Naruto behind Zabuza.",{technique:m.name,
        targetId:boss.id,partner:n.id,partnerFrom:n.cell,formation:"pincer",effect:"break",wavesEffect:"shuriken"});
      const c=s.cells.find(c=>c.opTile?.type==="prison");c.opTile.active=false;
      cue("objective",n,boss,"Naruto’s kunai forces Zabuza to pull his hand free. The prison collapses.");
      finish(s,"won",events,"Kakashi is free of the Water Prison.");
    }else if(m.id==="waves-cover"){
      const t=senbon(s);d.intercepted=true;d.flareThrough=s.round+1;
      boss.ki=Math.max(0,boss.ki-t.energyCost);boss.blindRound=s.round;
      cue("blast",boss,v,"Sasuke steps between Haku’s senbon and Naruto.",{technique:t.name,targetId:v.id,wavesEffect:"needles"});
      v.hp-=m.healthCost;s.stats.taken+=m.healthCost;
      cue("hit",v,v,"Sasuke takes "+m.healthCost+" HP of senbon damage protecting Naruto.",{from:boss.cell,targetId:v.id,amount:m.healthCost});
      cue("transform",n,n,"Red chakra flares around Naruto through round "+d.flareThrough+".",{technique:"Red Chakra Flare",wavesEffect:"red-chakra"});
    }else if(m.id==="waves-spare"){
      cue("guard",n,boss,"Naruto lowers his kunai. He will not finish Haku.",{technique:m.name,targetId:boss.id});
      finish(s,"won",events,"Naruto breaks the mirror circle and spares Haku.");
    }
  }
  function loss(s){
    if(!fighter(s,naruto).hp)return s.wavesDirector.kind==="prison"?"Naruto fell before he could free Kakashi.":"Naruto fell inside the mirror circle.";
    if(s.wavesDirector.kind==="prison"&&!fighter(s,sasuke).hp)return "Sasuke fell before the two-shuriken deception.";
    return "";
  }
  function concealed(s,u){
    return s.wavesDirector.kind==="prison"&&u.fighterId===naruto&&concealActive(s);
  }
  return {install,objective,forecasts,moves,act,flareActive,concealed,loss};
})();
