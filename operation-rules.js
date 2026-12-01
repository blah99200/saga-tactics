/* Crossover missions describe fields, enemy deployments and objectives.
   Movement, attacks, damage, reactions and RNG remain owned by DBEngine. */
(() => {
  "use strict";
  const terrain={".":"plain","^":"ridge","~":"water"};
  const living=(s,team)=>s.units.filter(u=>u.team===team&&u.hp>0);
  const cell=(s,id)=>s.cells.find(c=>c.id===id);
  const location=(q,r)=>q+","+r;
  const text=value=>typeof value==="string"&&value.trim().length>0;
  const note=(events,type,u,from,to,message)=>events.push({type,actor:u.id,from,to,text:message,amount:0});
  const reject=message=>{throw new Error("Invalid operation: "+message);};
  function prepare(spec,library,stages) {
    if(!spec||!text(spec.id)||!text(spec.title)||!text(spec.location))reject("id, title and location are required");
    if(spec.arena!=null&&(!Number.isInteger(spec.arena)||!stages[spec.arena]))reject("unknown arena");
    const width=spec.width??12,height=spec.height??8;
    if(!Number.isInteger(width)||width<12||width>20||!Number.isInteger(height)||height<8||height>14)reject("map dimensions must be within 12×8 and 20×14");
    const coord=id=>{
      if(typeof id!=="string"||!/^\d{1,2},\d{1,2}$/.test(id))return false;
      const [q,r]=id.split(",").map(Number);
      return id===location(q,r)&&q<width&&r<height;
    };
    if(!Array.isArray(spec.map)||spec.map.length!==height||spec.map.some(row=>typeof row!=="string"||row.length!==width||!/^[.\^~]+$/.test(row)))reject("map must be "+height+" rows of "+width+" terrain cells");
    if(!Array.isArray(spec.heroes)||spec.heroes.length<2||spec.heroes.length>3)reject("deploy two or three pilots");
    const roster=new Map(library.map(f=>[f.id,f])),ids=new Set(),starts=new Set();
    const heroes=spec.heroes.map(h=>{
      if(!h||!roster.has(h.fighter)||!coord(h.cell)||ids.has(h.fighter)||starts.has(h.cell))reject("invalid or duplicate pilot/start cell");
      ids.add(h.fighter);starts.add(h.cell);return {fighter:h.fighter,cell:h.cell};
    });
    const limit=spec.limit??12;
    if(!Number.isInteger(limit)||limit<2||limit>50)reject("limit must be 2–50 rounds");
    if(!Array.isArray(spec.waves)||spec.waves.length<1||spec.waves.length>2)reject("one or two waves are required");
    const waves=spec.waves.map((wave,i)=>{
      if(!wave||!Array.isArray(wave.enemies)||wave.enemies.length<1||wave.enemies.length>5)reject("a wave needs 1–5 enemies");
      if(wave.arrivalRound!=null&&(!i||!Number.isInteger(wave.arrivalRound)||wave.arrivalRound<2||wave.arrivalRound>limit))reject("invalid reinforcement round");
      const requested=new Set();
      const enemies=wave.enemies.map((e,j)=>{
        if(!e||!roster.has(e.fighter)||!coord(e.cell)||requested.has(e.cell)||(!i&&starts.has(e.cell)))reject("invalid enemy or occupied start cell");
        if(e.role!=null&&!["striker","gunner","medic"].includes(e.role))reject("unknown enemy role");
        for(const key of ["hp","damage"])if(e[key]!=null&&(!Number.isInteger(e[key])||e[key]<1))reject(key+" must be positive");
        requested.add(e.cell);const f=roster.get(e.fighter);
        let id="op-"+(i+1)+"-"+(j+1);while(ids.has(id))id="_"+id;ids.add(id);
        return {id,fighterId:f.id,sprite:f.sprite,name:e.name||f.name,cell:e.cell,role:e.role||"gunner",kit:{...f.kit},
          hp:e.hp??(j===0?76:38),damage:e.damage??(j===0?24:13),technique:e.technique||f.kit.beam};
      });
      return {name:wave.name||"Wave "+(i+1),arrivalRound:wave.arrivalRound??null,enemies};
    });
    const tiles=new Set(),point=(v,label)=>{
      if(!v||!coord(v.cell)||tiles.has(v.cell))reject("invalid or overlapping "+label+" cell");
      tiles.add(v.cell);return {cell:v.cell,label:v.label||label,...(v.sprite?{sprite:v.sprite}:{})};
    };
    const goal={type:spec.goal?.type};
    if(goal.type==="relays"){
      if(spec.goal.relays?.length!==2)reject("two distinct relay cells are required");
      goal.relays=spec.goal.relays.map((v,i)=>point(v,"Relay "+(i+1)));
      if(spec.goal.opensRound!=null){
        if(!Number.isInteger(spec.goal.opensRound)||spec.goal.opensRound<1||spec.goal.opensRound>limit)reject("invalid relay activation round");
        goal.opensRound=spec.goal.opensRound;
      }
    }else if(goal.type==="rescue"){
      goal.passenger=point(spec.goal.passenger,"Passenger");goal.extraction=point(spec.goal.extraction,"Extraction");
    }else if(goal.type==="breakwater"){
      if(!window.SagaBranch?.stages.some(s=>s.id===spec.id))reject("unknown Breakwater mission");
    }else if(goal.type!=="clear")reject("unknown mission goal");
    return {id:spec.id,title:spec.title,location:spec.location,field:spec.field||null,arena:spec.arena??0,
      width,height,map:spec.map.slice(),limit,heroes,waves,goal};
  }
  function syncTiles(s) {
    const op=s.operation,goal=op.goal;
    if(goal.type==="relays"){
      for(const relay of goal.relays)cell(s,relay.cell).opTile.active=living(s,"hero").some(u=>u.cell===relay.cell);
    }else if(goal.type==="rescue"){
      const evac=cell(s,goal.extraction.cell);
      evac.opTile.active=!!op.carrier;
    }
  }
  function leadership(s){
    const alive=living(s,"enemy");
    if(!alive.length)return;
    for(const u of s.units.filter(u=>u.team==="enemy"))u.leader=false;
    const captain=alive[0];captain.leader=true;
    s.mission.foe=captain.name;s.mission.enemy=captain.id;
    s.mission.techniques=[captain.technique,captain.kit.blast,captain.kit.strike];
  }
  function spawn(s,w,events,makeUnit,distance){
    const op=s.operation,wave=op.waves[w];
    for(const c of s.cells)delete c.opSpawn;
    // Reserve open authored spawns before finding a fallback for a blocked
    // square. One occupied marker must not displace its unobstructed neighbor.
    const occupied=new Set(s.units.filter(u=>u.hp>0).map(u=>u.cell));
    const reserved=new Set(wave.enemies.filter(e=>!occupied.has(e.cell)).map(e=>e.cell));
    for(const spec of wave.enemies){
      let to=spec.cell;
      if(occupied.has(to)){
        const spare=s.cells.filter(c=>!occupied.has(c.id)&&!reserved.has(c.id));
        spare.sort((a,b)=>distance(a.id,spec.cell)-distance(b.id,spec.cell));
        to=spare[0].id;
      }
      occupied.add(to);
      const u=makeUnit({...spec,team:"enemy",kit:{...spec.kit},cell:to});
      if(spec.lore){
        u.lore={...spec.lore,traits:[...spec.lore.traits],techniqueTypes:{...spec.lore.techniqueTypes}};
        if(spec.loreForm)u.loreForm={...spec.loreForm};
        u.maxHp=u.hp=u.lore.vitalityHP;
        u.maxKi=u.lore.energyMax;
        u.ki=Math.ceil(u.maxKi/2);
      }
      u.opDamage=spec.damage;u.technique=spec.technique;u.wave=w+1;s.units.push(u);
      if(w)note(events,"reinforcement",u,spec.cell,to,u.name+" arrives with "+wave.name+".");
    }
    op.deployed=w+1;
    op.incoming=null;
    leadership(s);
  }
  function announce(s,due,events){
    const op=s.operation,next=op.waves[op.deployed];
    if(!next||op.incoming)return;
    op.incoming={wave:op.deployed+1,name:next.name,round:due};
    for(const e of next.enemies)cell(s,e.cell).opSpawn={label:e.name,round:due};
    const actor=s.units.find(u=>u.team==="hero"&&u.hp>0);
    if(actor)note(events,"objective",actor,actor.cell,next.enemies[0].cell,next.name+" approaching · round "+due+".");
  }
  function newRound(s,events,makeUnit,distance){
    if(s.branch)window.SagaBranch.newRound(s,events);
    const op=s.operation,next=op.waves[op.deployed];
    if(!next)return;
    const due=op.incoming?.round??next.arrivalRound;
    if(due===s.round)spawn(s,op.deployed,events,makeUnit,distance);
    else if(due===s.round+1)announce(s,due,events);
  }
  function deploy(s,spec,makeUnit,distance){
    const width=spec.width??12,height=spec.height??8;
    s.width=width;s.height=height;s.maxRounds=spec.limit;s.rule="operation";s.cells=[];
    for(let r=0;r<height;r++)for(let q=0;q<width;q++)s.cells.push({id:location(q,r),q,r,terrain:terrain[spec.map[r][q]],special:"",spent:false});
    s.units=s.units.filter(u=>u.team==="hero");
    s.units.forEach((u,i)=>{u.cell=spec.heroes[i].cell;});
    s.operation={id:spec.id,goal:spec.goal,waves:spec.waves,deployed:0,incoming:null,carrier:null,passengerCell:null,holders:null};
    s.mission={...s.mission,id:spec.id,title:spec.title,location:spec.location,field:spec.field,ruleType:"operation"};
    s.log=[spec.title+" · "+spec.waves[0].name+" deployed."];
    const goal=spec.goal;
    if(goal.type==="relays"){
      for(const p of goal.relays)cell(s,p.cell).opTile={type:"relay",label:p.label,active:false};
    }else if(goal.type==="rescue"){
      s.operation.passengerCell=goal.passenger.cell;
      cell(s,goal.passenger.cell).opTile={type:"passenger",label:goal.passenger.label,active:true,...(goal.passenger.sprite?{sprite:goal.passenger.sprite}:{})};
      cell(s,goal.extraction.cell).opTile={type:"extraction",label:goal.extraction.label,active:false};
    }
    const events=[];spawn(s,0,events,makeUnit,distance);
    for(const u of s.units.filter(v=>v.team==="hero"))land(s,u,events,null);
    newRound(s,events,makeUnit,distance);
    s.log.push(...events.map(e=>e.text));syncTiles(s);
  }
  function land(s,u,events,finish){
    const op=s.operation,g=op.goal;
    if(g.type==="breakwater"&&s.branch)window.SagaBranch.sync(s);
    if(g.type==="rescue"){
      if(!op.carrier && u.cell===op.passengerCell){
        delete cell(s,u.cell).opTile;
        op.carrier=u.id;op.passengerCell=null;u.carrying=g.passenger.label;
        note(events,"objective",u,u.cell,u.cell,u.name+" takes "+u.carrying+" to safety.");
      }
      if(op.carrier===u.id&&u.cell===g.extraction.cell&&finish){
        syncTiles(s);finish(s,"won",events,u.name+" extracts "+g.passenger.label+".");return;
      }
    }
    syncTiles(s);
  }
  function afterKnockout(s,events,finish){
    const op=s.operation;
    leadership(s);
    if(s.branch && window.SagaBranch.afterKnockout(s,events,finish))return;
    if(living(s,"enemy").length)return;
    if(op.deployed===op.waves.length){
      if(op.goal.type==="clear")finish(s,"won",events,"All enemy waves defeated.");
    }else{
      const next=op.waves[op.deployed],due=next.arrivalRound??s.round+1;
      if(due===s.round+1)announce(s,due,events);
    }
  }
  function startEnemy(s){
    if(s.branch)window.SagaBranch.startEnemy(s);
    const op=s.operation;
    if(op.goal.type==="relays"){
      const allies=living(s,"hero");
      const holders=op.goal.relays.map(p=>allies.find(u=>u.cell===p.cell)?.id);
      op.holders=holders.every(Boolean)&&s.round>=(op.goal.opensRound||1)?holders:null;
    }
  }
  function endEnemy(s,events,finish){
    if(s.branch && window.SagaBranch.endEnemy(s,events,finish))return true;
    const op=s.operation,g=op.goal;
    if(op.carrier){
      const u=s.units.find(v=>v.id===op.carrier);
      if(!u.hp){
        op.carrier=null;op.passengerCell=u.cell;delete u.carrying;
        cell(s,u.cell).opTile={type:"passenger",active:true,label:g.passenger.label,...(g.passenger.sprite?{sprite:g.passenger.sprite}:{})};
        note(events,"objective",u,u.cell,u.cell,g.passenger.label+" needs another escort.");
      }
    }
    syncTiles(s);
    if(g.type==="relays"&&op.holders){
      const allies=living(s,"hero");
      const held=g.relays.every((relay,i)=>allies.some(u=>u.id===op.holders[i]&&u.cell===relay.cell));
      op.holders=null;
      if(held){finish(s,"won",events,"Both relays synchronized.");return true;}
    }
    return false;
  }
  const tileLabel=id=>{const [q,r]=id.split(",").map(Number);return String.fromCharCode(65+q)+(r+1);};
  function objective(s){
    const op=s.operation,g=op.goal;
    if(g.type==="breakwater")return s.branch?window.SagaBranch.objective(s):"Take your positions.";
    if(g.type==="clear"){
      if(op.incoming)return "Reinforcements arrive in round "+op.incoming.round+". Position your squad before they deploy.";
      return "Defeat all enemy waves. Wave "+op.deployed+"/"+op.waves.length+" · "+living(s,"enemy").length+" foes remain.";
    }
    if(g.type==="relays"){
      const labels=g.relays.map(p=>p.label+" ("+tileLabel(p.cell)+")");
      const held=g.relays.filter(p=>cell(s,p.cell).opTile.active).length;
      const time=g.opensRound&&s.round<g.opensRound?"The clamps go live in round "+g.opensRound+". ":"";
      return time+"Hold "+labels.join(" and ")+" with two different allies through the enemy phase. "+held+"/2 occupied.";
    }
    if(op.carrier)return "Escort "+g.passenger.label+" with "+s.units.find(u=>u.id===op.carrier).name+" to "+g.extraction.label+" ("+tileLabel(g.extraction.cell)+").";
    return "Pick up "+g.passenger.label+" at "+tileLabel(op.passengerCell)+" and reach "+g.extraction.label+" ("+tileLabel(g.extraction.cell)+").";
  }
  window.SagaOperations={prepare,deploy,land,afterKnockout,startEnemy,endEnemy,newRound,objective};
})();
