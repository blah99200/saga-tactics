/* Deterministic hex tactics. Fighter names, kits, opponents and party restrictions are content. */
(() => {
  "use strict";
  const root = typeof window === "undefined" ? globalThis : window;
  const campaign = root.SAGA_ACTIVE_CAMPAIGN || root.SAGA_DRAGONBALL;
  const library = new Map(),
    packs = new Set(),
    pairMoves = new Map();
  const pairKey = (a, b) => JSON.stringify([a, b].sort());
  const formations = {
    tandem: {
      range: 4,
      text: "Stay within 2 hexes of each other and 4 of the target.",
    },
    pincer: {
      range: 2,
      text: "Flank the target within 2 hexes each, with the target on a shortest path between you.",
    },
    crossfire: {
      range: 5,
      text: "Stand at least 3 hexes apart, both within 5 of the target.",
    },
  };
  const linkEffects = {
    splash: "Deals 16 base damage to adjacent enemies.",
    break: "Interrupts the target’s next action this round.",
    mark: "Opens the target for 16 extra damage from your next fighter.",
    ward: "Protects both partners through the enemy phase.",
  };
  const basicLink = {
    name: "Tag-Team Rush",
    formation: "tandem",
    effect: "mark",
    strength: 46,
  };
  const LINK_SPIRIT = 70;
  const defaultKit = {
    strike: "Quick Strike",
    blast: "Energy Shot",
    beam: "Power Burst",
    ultimate: "Finishing Rush",
    utility: "rally",
    supportName: "Rally",
  };
  function registerPack(pack) {
    if (
      !pack ||
      typeof pack.id !== "string" ||
      !pack.id ||
      !Array.isArray(pack.fighters) ||
      packs.has(pack.id)
    )
      return false;
    const ids = new Set();
    const declaredLinks = pack.links || [];
    if (!Array.isArray(declaredLinks)) return false;
    const seenLinks = new Set();
    for (const link of declaredLinks) {
      if (
        !Array.isArray(link.fighters) ||
        link.fighters.length !== 2 ||
        !link.fighters.every((id) => typeof id === "string" && id.length) ||
        link.fighters[0] === link.fighters[1] ||
        !link.name ||
        !Object.hasOwn(formations, link.formation) ||
        !Object.hasOwn(linkEffects, link.effect) ||
        !Number.isFinite(link.strength) ||
        link.strength <= 0
      )
        return false;
      const key = pairKey(...link.fighters);
      if (seenLinks.has(key) || pairMoves.has(key)) return false;
      seenLinks.add(key);
    }
    for (const f of pack.fighters) {
      if (
        typeof f?.id !== "string" ||
        !f.id ||
        !f.name ||
        ids.has(f.id) ||
        library.has(f.id)
      )
        return false;
      ids.add(f.id);
    }
    for (const f of pack.fighters) {
      library.set(f.id, {
        ...f,
        packId: pack.id,
        packName: pack.name || pack.id,
        role: f.role || "Fighter",
        description: f.description || "",
        sprite: f.sprite || f.id,
        kit: { ...defaultKit, ...f.kit },
      });
    }
    for (const link of declaredLinks)
      pairMoves.set(pairKey(...link.fighters), { ...link });
    packs.add(pack.id);
    return true;
  }
  registerPack(campaign);
  const chapters = () => campaign.stages || root.SAGA_STAGES;
  const lessons = campaign.lessons;
  const unit = (s, id) => s.units.find((u) => u.id === id);
  const at = (s, id) => s.units.find((u) => u.cell === id && u.hp > 0);
  const living = (s, team) =>
    s.units.filter((u) => u.hp > 0 && u.team === team);
  const leader = (s) =>
    (s.versus && s.units.find((u) => u.team === "enemy" && u.hp > 0)) ||
    s.units.find((u) => u.leader);
  const cell = (s, id) => s.cells.find((c) => c.id === id);
  const numberIndex = (i) => (Number.isInteger(i) && chapters()[i] ? i : 0);
  const coord = (id) => {
    const [q, r] = id.split(",").map(Number);
    return [q - (r - (r & 1)) / 2, r];
  };
  function distance(a, b) {
    const [x, y] = coord(a),
      [u, v] = coord(b);
    return Math.max(Math.abs(x - u), Math.abs(y - v), Math.abs(x + y - u - v));
  }
  const publicFighter = (f) => ({
    id: f.id,
    name: f.name,
    sprite: f.sprite,
    packId: f.packId,
    packName: f.packName,
    role: f.role,
    description: f.description,
    kit: Object.freeze({ ...f.kit }),
  });
  const fighters = () => [...library.values()].map(publicFighter);
  function roster(i = 0) {
    const setup = campaign.scenario(numberIndex(i));
    return setup.party.map((id) => ({
      ...publicFighter(library.get(id)),
      required: setup.required.includes(id),
    }));
  }
  function choose(ids, allowed, required, min = 2) {
    const selection = [...required];
    for (const id of Array.isArray(ids) ? ids : []) {
      if (
        allowed.includes(id) &&
        !selection.includes(id) &&
        selection.length < 3
      )
        selection.push(id);
    }
    for (const id of allowed) {
      if (selection.length >= min) break;
      if (!selection.includes(id)) selection.push(id);
    }
    return selection;
  }
  function makeCells(i) {
    const cells = [];
    // Staggered ridges provide cover on the center approaches. Ponds power Ki focus.
    for (let r = 0; r < 7; r++)
      for (let q = 0; q < 10; q++) {
        const ridge =
          (q * 3 + r * 7 + i) % 17 === 0 || (q * 7 + r * 3 + 2 * i) % 23 === 0;
        const wet = (q + r + i) % 8 < 2 && (2 * q + r + i) % 5 < 3;
        cells.push({
          id: q + "," + r,
          q,
          r,
          terrain: ridge ? "ridge" : wet ? "water" : "plain",
          special: "",
          spent: false,
        });
      }
    return cells;
  }
  const startCells = [
    ["2,3", "1,5", "1,1", "6,3", "5,5", "8,1"],
    ["2,4", "1,2", "3,6", "7,2", "5,4", "8,5"],
    ["1,3", "2,5", "2,1", "7,3", "6,1", "8,5"],
    ["2,2", "1,4", "0,1", "6,4", "5,2", "8,3"],
    ["1,4", "3,5", "1,1", "7,1", "5,4", "8,5"],
    ["2,3", "1,1", "2,5", "6,2", "6,5", "8,4"],
  ];
  function makeUnit({
    id,
    fighterId,
    name,
    team,
    sprite,
    role,
    kit,
    cell,
    hp,
    lessonId,
    leader = false,
  }) {
    return {
      id,
      fighterId,
      name,
      team,
      sprite,
      role,
      kit,
      cell,
      hp,
      maxHp: hp,
      ki: team === "enemy" ? 6 : lessonId === "turtle-breath" ? 5 : 3,
      maxKi: 6,
      ap: team === "hero" ? 2 : 0,
      maxAp: team === "hero" ? 2 : 0,
      guard: false,
      leader,
    };
  }
  function build(i, lessonId, heroIds, enemyIds, exhibition) {
    const stage = chapters()[i],
      setup = campaign.scenario(i),
      base = stage.base || 0;
    const places = startCells[i % startCells.length],
      units = [],
      cells = makeCells(i),
      rule = exhibition ? "skirmish" : stage.ruleType;
    const kitFor = (f) => {
      const kit=f.packId===campaign.id?campaign.kit(f,stage,exhibition):{...f.kit};
      if(!exhibition && f.id==="krillin" && stage.index<13)kit.ultimate="Turtle School Combination";
      if(!exhibition && f.id==="gohan" && stage.ruleType==="grapple")
        Object.assign(kit,{strike:"Desperate Headbutt",blast:"Rushing Tackle",beam:"Rage Headbutt",ultimate:"Uncontrolled Rage",
          utility:"ward",supportName:"Take Cover",range:2,lunge:true});
      return kit;
    };
    heroIds.forEach((id, n) => {
      const f = library.get(id),
        kit = kitFor(f);
      units.push(
        makeUnit({
          id,
          fighterId: id,
          name: f.name,
          team: "hero",
          sprite: f.sprite,
          role: f.role,
          kit,
          cell: places[n],
          hp: (kit.medic ? 80 : 92) + base * 4,
          lessonId,
        }),
      );
    });
    const b = library.get(exhibition ? enemyIds[0] : stage.enemy);
    const hp = exhibition
      ? 95 + base * 4
      : 137 + base * 15 + (i % 4) * 4 + (heroIds.length - 2) * 24;
    const boss = makeUnit({
      id: exhibition ? "rival-1" : b.id,
      fighterId: b.id,
      name: exhibition ? b.name : stage.foe,
      team: "enemy",
      sprite: b.sprite,
      role: "Leader",
      kit: kitFor(b),
      cell: places[3],
      hp,
      leader: true,
    });
    units.push(boss);
    if (exhibition) {
      enemyIds.slice(1).forEach((id, n) => {
        const f = library.get(id),
          kit = kitFor(f),
          role =
            kit.utility === "heal"
              ? "medic"
              : kit.utility === "mark"
                ? "gunner"
                : "striker";
        const wing = makeUnit({
          id: "rival-" + (n + 2),
          fighterId: id,
          name: f.name,
          team: "enemy",
          sprite: f.sprite,
          role,
          kit,
          cell: places[4 + n],
          hp: 85 + base * 3,
        });
        wing.technique = kit.beam;
        units.push(wing);
      });
    } else {
      setup.wings.forEach((w, n) => {
        const wing = makeUnit({
          id: "wing-" + (n + 1),
          fighterId: w.sprite,
          name: w.name,
          team: "enemy",
          sprite: root.SagaLore?.wingSprite(w) || w.sprite,
          role: w.role,
          kit: {},
          cell: places[4 + n],
          hp: 29 + base * 3 + (w.role === "striker" ? 5 : 0),
        });
        wing.technique = w.technique;
        units.push(wing);
      });
    }
    const transform = units.find((u) => u.team === "hero" && u.kit.transform);
    const mission = exhibition
      ? {
          ...stage,
          title: "Exhibition match",
          foe: boss.name,
          enemy: boss.id,
          ruleType: rule,
          techniques: [boss.kit.beam, boss.kit.blast, boss.kit.strike],
          objective: "Defeat the entire opposing team.",
        }
      : stage;
    const s = {
      version: 2,
      chapter: i,
      base,
      mission,
      cells,
      width: 10,
      height: 7,
      units,
      lessonId,
      exhibition,
      round: 1,
      maxRounds: exhibition ? 14 : rule === "tournament" ? 7 : 12,
      phase: "player",
      active: heroIds[0],
      form: "Base",
      rage: transform ? 45 : 0,
      maxRage: 100,
      rule,
      log: [exhibition ? "Exhibition match begins." : stage.intro],
      pins: 0,
      held: false,
      broken: false,
      exposed: false,
      tailCut: false,
      giant: false,
      enemyDamage: 15 + base * 2 + (i % 3),
      roles: {
        restrainer: setup.restrainer,
        finisher: setup.finisher,
        ...(setup.disruptor ? { disruptor: setup.disruptor } : {}),
        tailAssist: setup.tailAssist,
        orbName: setup.orbName,
      },
      stats: { damage: 0, taken: 0, actions: 0 },
    };
    if (rule === "switches") {
      cell(s, "3,1").special = "switch";
      cell(s, "4,5").special = "switch";
    }
    if (rule === "cover") cell(s, "4,3").special = "orb";
    if (rule === "evacuate") cell(s, "9,3").special = "exit";
    if (rule === "hold") s.maxRounds = 3;
    if (rule === "spiritbomb") s.bombCharges = 0;
    refreshForecast(s);
    return s;
  }
  function create(i = 0, lessonId = null, teamIds = null) {
    i = numberIndex(i);
    const setup = campaign.scenario(i),
      ids = choose(teamIds, setup.party, setup.required);
    const lesson = lessons.find((l) => l.id === lessonId && i > l.unlockAfter);
    return build(i, lesson?.id || null, ids, null, false);
  }
  function createExhibition({ heroes = [], enemies = [], arena = 0 } = {}) {
    const all = [...library.keys()];
    return build(
      numberIndex(arena),
      null,
      choose(heroes, all, []),
      choose(enemies, [...all].reverse(), []),
      true,
    );
  }
  function createOperation(spec,options={}){
    const ops=root.SagaOperations;
    if(!ops)throw new Error("Operation rules must load before deployment.");
    const mission=ops.prepare(spec,fighters(),chapters());
    const s=build(mission.arena,null,mission.heroes.map(h=>h.fighter),[mission.waves[0].enemies[0].fighterId],true);
    const isBranch=options.routeKey==="breakwater";
    const isBuu=options.routeKey==="buu";
    const isTrial=options.routeKey==="trials";
    const catalog=isTrial?root.SagaRoutes?.get("trials")?.stages:isBuu?root.SAGA_BUU:isBranch?root.SagaBranch?.stages:root.SAGA_CHRONICLE;
    const found=catalog?.findIndex(op=>op.id===mission.id)??-1;
    if(isBranch && found<0)throw new Error("Unknown Breakwater mission.");
    if(isBuu && found<0)throw new Error("Unknown Majin Buu mission.");
    if(isTrial && !catalog?.[found]?.layout)throw new Error("Unknown field exercise.");
    if(options.routeIndex!=null && options.routeIndex!==found)
      throw new Error("The operation does not match that journal entry.");
    if(options.simulation)s.simulation=true;
    else if(found>=0){
      s.routeKey=isTrial?"trials":isBuu?"buu":isBranch?"breakwater":"chronicle";
      s.routeIndex=found;
    }
    ops.deploy(s,mission,makeUnit,distance);
    sortie(s,{seed:options.seed});
    applyLore(s,s.simulation ? undefined : options.profile);
    if(isBuu)root.SagaBuuDirector.install(s,catalog[found],loreSnapshot);
    // Capture the identity for each future arrival at deployment. A reload
    // cannot silently swap a later wave to another era or a new catalog entry.
    for(const wave of s.operation.waves){
      for(const foe of wave.enemies){
        foe.lore=loreSnapshot(s,foe,null);
        if(foe.kit.transform)foe.loreForm=loreSnapshot(s,foe,foe.kit.transform);
      }
    }
    if(!configureReactions(s,{mode:options.reactions??"ask",defaults:options.defaults??{}}))
      throw new Error("Invalid operation reaction configuration.");
    return s;
  }
  function sortie(s, options = {}) {
    // Opt-in at deployment only. Resuming a saved two-action battle cannot
    // convert a partially spent turn or give anyone another activation.
    if (
      s.sortie ||
      s.round !== 1 ||
      s.stats.actions !== 0 ||
      !["player", "handoff"].includes(s.phase)
    )
      return s;
    s.sortie = true;
    if (root.SagaRolls && options.random !== false)
      root.SagaRolls.start(s, options.seed);
    for (const u of s.units) {
      if (u.team === "hero" || s.versus) {
        u.maxAp = 1;
        u.ap = Math.min(u.ap, 1);
        u.moved = false;
        u.moveLocked = false;
      }
    }
    return s;
  }
  const bound=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const stature=raw=>Math.round(48+13*Math.log2(1+Math.max(1,raw.durability)));
  const reservoir=raw=>2+bound(Math.round(raw.reserve),1,10);
  const trained=(u,key)=>Number.isFinite(u.growth?.[key])?u.growth[key]:0;
  const supportOnly=u=>!!u.lore&&(u.fighterId==="dende"||u.lore.traits.includes("support-only"));
  const perpetual=u=>u.lore?.traits.includes("perpetual-energy")===true;
  function loreContext(s,u,form) {
    const free=!!s.exhibition;
    return {chapter:s.chapter,stage:s.mission,exhibition:free,versus:!!s.versus,form:form||"",sprite:u.sprite,name:u.name,role:u.role};
  }
  function loreSnapshot(s,u,form){
    const raw=root.SagaLore.build(u.fighterId||u.id,loreContext(s,u,form));
    for(const key of ["power","durability","speed","skill","control","support","reserve"]){
      if(!Number.isFinite(raw?.[key]) || (["power","durability","speed","reserve"].includes(key)&&raw[key]<=0))
        throw new Error("Invalid lore "+key+" for "+u.name);
    }
    return {...raw,traits:[...(raw.traits||[])],techniqueTypes:{...raw.techniqueTypes},vitalityHP:stature(raw),energyMax:reservoir(raw)};
  }
  function applyLore(s,profile){
    if(!s || s.lore || s.round!==1 || s.stats?.actions!==0 || !["player","handoff"].includes(s.phase))return s;
    if(!root.SagaLore?.build)throw new Error("The lore catalog must be loaded before deployment.");
    const builds=s.units.map(u=>{
      const canonical=s.exhibition?library.get(u.fighterId||u.id):null;
      const kit=canonical?{...canonical.kit}:{...u.kit};
      if (u.fighterId === "zarbon") Object.assign(kit,{transform:"Monster Form",transformSprite:"monsterzarbon",strain:0});
      const intrinsic=loreSnapshot(s,u,u.form);
      const ascended=kit.transform?loreSnapshot(s,u,kit.transform):null;
      return {kit,intrinsic,ascended};
    });
    s.lore={version:1,mode:s.exhibition?"canonical":"story",scale:"relative force and durability",
      exceptions:[
        "Healing, guarding, energy transfer and tactical setups use their own ranges, resources and effects.",
        "An interruption delays the target’s action or movement under the encounter’s control rules.",
        "Scripted finishers, shields and protected objectives retain their explicit battle conditions."
      ]};
    if(s.exhibition)s.base=7;
    s.enemyDamage=22;
    for(const [i,u] of s.units.entries()){
      const {kit,intrinsic,ascended}=builds[i],training=s.training?.units?.[u.id];
      const oldHp=u.maxHp,oldEnergy=u.maxKi,healthFraction=u.hp/oldHp;
      const energyOffset=u.ki-(u.team==="enemy"&&!s.versus?oldEnergy:3);
      u.kit=kit;u.lore=intrinsic;
      if(ascended)u.loreForm=ascended;
      u.maxHp=intrinsic.vitalityHP+(training?.hp||0);
      u.hp=healthFraction===0?0:Math.max(1,Math.min(u.maxHp,Math.round(u.maxHp*healthFraction)));
      u.maxKi=intrinsic.energyMax+(training?.ki||0);
      u.ki=bound(Math.ceil(intrinsic.energyMax/2)+energyOffset,0,u.maxKi);
    }
    if(s.exhibition && !s.operation){
      const b=leader(s);
      s.mission.techniques=[b.kit.beam,b.kit.blast,b.kit.strike];
      for(const u of s.units.filter(v=>v.team==="enemy"&&!v.leader))u.technique=u.kit.beam;
      if(!s.cup&&!s.versus)s.rage=living(s,"hero").some(u=>u.kit.transform)?45:0;
    }
    const story=!s.exhibition || !!(s.routeKey||s.voyageIndex!=null);
    if(profile&&story&&!s.versus&&!s.cup&&root.SagaGrowth?.apply)root.SagaGrowth.apply(profile,s);
    if(profile && s.growthSnapshot)root.SagaBonds?.apply(profile,s);
    if(!s.exhibition&&s.rule==="tail"){
      const foe=leader(s);
      s.lore.tailReversion=loreSnapshot(s,{...foe,fighterId:"vegeta",name:"Vegeta",sprite:"vegeta"},null);
    }
    if(!s.exhibition && s.mission.id==="episode-37" && unit(s,"futuretrunks")?.kit.transform){
      s.rage=100;
      s.log.push("Trunks arrives with Super Saiyan ready to reveal.");
    }
    if(!s.exhibition && s.mission.id==="episode-34" && unit(s,"dende")){
      s.lore.fieldCare={healed:0,required:60,through:3};
      for(const ally of living(s,"hero"))if(ally.id!=="dende")ally.hp=Math.max(1,Math.min(ally.hp,ally.maxHp-70));
      s.log.push("The defenders arrive wounded. Dende must restore 60 HP to allies and stay on the field through round 3.");
    }
    if (!s.exhibition && s.mission.id === "episode-27") {
      const zarbon = leader(s);
      changeBody(zarbon, loreSnapshot(s,zarbon,"Monster Form"), "Zarbon · Monster Form");
      zarbon.form = "Monster Form";
      s.log.push("Zarbon takes his monster form for the rematch.");
    }
    if (!s.exhibition && s.mission.id === "episode-31" && unit(s,"goku")) s.lore.bodyExchange = {used:false};
    if(!s.versus)refreshForecast(s);
    return s;
  }
  function changeBody(u, next, name) {
    const ratio = u.hp / u.maxHp;
    u.maxHp += next.vitalityHP - u.lore.vitalityHP;
    u.maxKi += next.energyMax - u.lore.energyMax;
    u.hp = ratio ? Math.max(1, Math.round(ratio * u.maxHp)) : 0;
    u.ki = Math.min(u.ki, u.maxKi);
    Object.assign(u,{lore:next, sprite:next.sprite, name});
  }
  function exchangeBodies(s, events) {
    const goku = unit(s,"goku"), captain = leader(s), exchange = s.lore.bodyExchange;
    exchange.used = true;
    exchange.original = {lore:goku.lore,name:goku.name,kit:goku.kit,sprite:goku.sprite};
    changeBody(goku,loreSnapshot(s,goku,"Ginyu's body"),"Goku in Ginyu’s body");
    changeBody(captain,loreSnapshot(s,captain,"Goku's body"),"Ginyu in Goku’s body");
    goku.form = null;
    s.form = "Base";
    goku.kit = {...goku.kit, transform:null, transformSprite:null, beam:"Borrowed-body Rush", blast:"Strained Ki Blast", ultimate:"Desperate Combination"};
    captain.kit = {...captain.kit, beam:"Unsteady Kamehameha", blast:"Unsteady Ki Blast", strike:"Borrowed-body Punch"};
    goku.hp = Math.min(goku.hp,Math.ceil(goku.maxHp*.55));
    event(events,"transform",captain.id,captain.cell,goku.cell,"Body Change! Ginyu takes Goku’s body but cannot control its ki. Goku is wounded.");
  }
  function mirrorField(s,u){
    if(!s.lore || !u.lore.traits.includes("ice-mirrors") || u.lore.traits.includes("projection"))return false;
    return (u.mirrorField?.until>=s.round && distance(u.cell,u.mirrorField.cell)<=3) ||
      s.units.some(a=>a.hp>0 && a.id!==u.id && a.team===u.team && a.lore?.traits.includes("projection") &&
        a.lore.traits.includes("ice-mirrors") && distance(a.cell,u.cell)<=3);
  }
  const battleSpeed=(s,u)=>u.lore.speed*(mirrorField(s,u)?1.75:1);
  function triBeamCost(u, technique) {
    const usesTriBeam = technique.name === "Tri-Beam" || technique.name === "Neo Tri-Beam" ||
      technique.steps?.some(step => step.name === "Tri-Beam" || step.name === "Neo Tri-Beam");
    return u.lore?.traits.includes("tri-beam") && usesTriBeam ? Math.ceil(u.maxHp * .16) : 0;
  }
  function pinWithTriBeam(s, u, v, technique, events) {
    if (!v.hp || !triBeamCost(u, technique) || !u.lore.traits.includes("suppression")) return;
    v.blindRound = s.round;
    if (v.team === "hero" && !s.versus) v.pinnedThrough = s.round + 1;
    const effect = s.versus || v.team === "hero" ? "loses its next move" : "loses its queued attack";
    event(events, "objective", u.id, u.cell, v.cell, v.name + " is pinned in the crater and " + effect + ".");
  }
  function payTriBeamCost(s, u, technique, events) {
    const cost = triBeamCost(u, technique);
    if (!cost) return;
    u.hp -= cost;
    event(events, "strain", u.id, u.cell, u.cell, technique.name + " costs " + u.name + " " + cost + " HP.", cost);
  }
  function tailOpening(s, u, v, technique, events) {
    if (!s.lore || v.fighterId !== "frieza2" || v.tailSevered || technique.name !== "Destructo Disc" || !v.hp) return;
    v.tailSevered = true;
    v.blindRound = s.round;
    if (v.team === "hero" && !s.versus) v.pinnedThrough = s.round + 1;
    event(events,"objective",u.id,u.cell,v.cell,"Destructo Disc severs the tip of Frieza’s tail. The opening interrupts his next response.");
  }
  function loreMatch(s,u,v,m={}){
    const a=u.lore,b=v.lore;
    const partner=m.partner&&unit(s,m.partner);
    const actors=partner?[u,partner]:[u],share=1/actors.length;
    const contributions=actors.map(actor=>{
      const source=actor.lore;
      const style=partner ? (m.formation==="pincer"?"strike":m.formation==="crossfire"?"beam":(actor.kit.ranged||actor.kit.medic)?"blast":"strike") : m.style||m.id;
      const name=partner?actor.kit[style]:m.name||actor.kit[style];
      const namedSlot=techniqueSlot(actor,name);
      const type=source.techniqueTypes?.[name]||source.techniqueTypes?.[namedSlot]||source.techniqueTypes?.[style]||"mixed";
      const physical=style==="strike" || (actor.kit.lunge&&style==="blast");
      const proficiency=source[physical?"skill":"control"];
      const ratio=source.power/b.durability;
      const bonus=bound(trained(actor,physical?"melee":"ranged"),0,35);
      let typeFactor=1,typeNote="";
      if(b.traits.includes("split-body")&&type==="slash"){typeFactor=0;typeNote="Split body avoids pure slashing damage.";}
      if(b.traits.includes("rubber")){
        if(type==="blunt"){typeFactor=.2;typeNote="Rubber body resists blunt impact.";}
        if(type==="lightning"){typeFactor=0;typeNote="Rubber body disperses pure electrical damage.";}
        if(type==="lightning-pierce"){typeFactor=.65;typeNote="The piercing thrust remains effective against rubber.";}
      }
      if(partner&&supportOnly(actor)){typeFactor=0;typeNote=actor.name+" provides positioning support.";}
      if(name==="Destructo Disc" && v.fighterId==="frieza2" && !v.tailSevered)typeNote="A clean disc can cut Frieza’s tail and interrupt him once.";
      const raw=Math.pow(ratio,.78)*(.8+.004*proficiency)*(1+bonus/100);
      return {id:actor.id,name:actor.name,share,style,type,typeFactor,typeNote,physical,proficiency,powerRatio:ratio,damageFactor:share*raw*typeFactor};
    });
    const avg=key=>contributions.reduce((sum,c)=>sum+c.share*c[key],0);
    const attackerSpeed=actors.reduce((sum,actor)=>sum+share*battleSpeed(s,actor),0),defenderSpeed=battleSpeed(s,v);
    const speedRatio=attackerSpeed/defenderSpeed,proficiency=avg("proficiency");
    // Grade Three telegraphs its swings. A faster, mobile opponent can step out before impact.
    const heavyWindup = !partner && a.traits.includes("grade-three") && !v.guard && v.blindRound !== s.round
      ? bound(Math.round(44 * Math.log2(defenderSpeed / attackerSpeed)), 0, 62) : 0;
    return {powerRatio:avg("powerRatio"),speedRatio,attackerSpeed,defenderSpeed,attackerMirror:mirrorField(s,u),defenderMirror:mirrorField(s,v),
      physical:contributions.every(c=>c.physical),proficiency,contributions,
      typeNotes:[...new Set(contributions.map(c=>c.typeNote).filter(Boolean))],
      damageFactor:contributions.reduce((sum,c)=>sum+c.damageFactor,0),
      heavyWindup,accuracyAdjustment:bound(Math.round(14*Math.log2(speedRatio)+.12*(a.skill-b.skill))-heavyWindup,-85,25),
      criticalAdjustment:bound(Math.round(.12*(proficiency-b.skill)+2*Math.log2(speedRatio)),-20,18)};
  }
  function techniqueSlot(actor,name){
    return name&&["strike","blast","beam","ultimate"].find(key=>actor.kit[key]===name);
  }
  function threatMove(s,u,t){
    const fallback=t.pattern==="line"?"beam":t.pattern==="melee"?"strike":"blast";
    return {id:(s.lore&&techniqueSlot(u,t.name))||fallback,name:t.name,strength:t.damage};
  }
  function threatReach(u,m){
    if(m.id==="strike")return u.kit.reach||1;
    if(m.id==="beam")return u.kit.range||(u.kit.lunge?3:6);
    if(m.id==="ultimate")return 4;
    return u.kit.lunge?3:u.kit.ranged?6:5;
  }
  function loreStride(s,u){
    return 2+Number(u.lore.speed>=25)+Number(u.lore.speed>=300)+Number(u.lore.speed>=2500)+Number(mirrorField(s,u));
  }
  function loreComparison(s,attackerId,targetId,moveId="strike"){
    const u=unit(s,attackerId),v=unit(s,targetId);
    if(!s.lore||!u?.lore||!v?.lore)return null;
    if(typeof moveId==="object")return {attacker:u.lore,defender:v.lore,...loreMatch(s,u,v,moveId)};
    const slot=techniqueSlot(u,moveId);
    const m=slot?{id:slot,name:moveId}:{id:moveId,name:u.kit[moveId]};
    if(moveId.startsWith("link/")){m.partner=moveId.slice(5);m.formation=pairTechnique(u.fighterId,unit(s,m.partner)?.fighterId,s.exhibition?null:s.chapter).formation;}
    if(moveId.startsWith("solo/") && s.active===u.id){
      const chain=moves(s).find(c=>c.id===moveId);
      if(chain?.steps){
        const parts=chain.steps.map(step=>loreMatch(s,u,v,{...step,id:"chainHit",kind:"soloHit"}));
        const factor=parts.reduce((sum,p,i)=>sum+p.damageFactor*chain.steps[i].strength/chain.strength,0);
        return {attacker:u.lore,defender:v.lore,...parts[0],damageFactor:factor,steps:parts,
          typeNotes:[...new Set(parts.flatMap(p=>p.typeNotes))]};
      }
    }
    return {attacker:u.lore,defender:v.lore,...loreMatch(s,u,v,m)};
  }
  function noDamage(s,u,v,m,fallback){
    if(s.buu&&s.buu.kind!=="escort"&&v.leader&&v.hp===1)return root.SagaBuuDirector.objective(s);
    if(s.wavesDirector && v.leader && v.hp===1)return root.SagaWavesDirector.objective(s);
    if(!s.lore)return fallback;
    const match=loreMatch(s,u,v,m);
    if(!match.damageFactor&&match.typeNotes.length)return v.name+" takes no damage. "+match.typeNotes.join(" ");
    if(armed(s,v)&&!isContact(u,m))return v.name+" absorbs the energy in his palms.";
    if(v.leader&&(s.rule==="grapple"||s.rule==="laststand"||s.rule==="awakening"||s.rule==="spiritbomb"||s.lore.fieldCare))
      return "The encounter objective protects "+v.name+".";
    if(match.damageFactor*(m.strength||0)<.5)return u.name+" lacks the force to damage "+v.name+" with "+(m.name||"this attack")+".";
    return fallback;
  }
  function loreHealing(s,u){
    return s.lore?Math.round(10+.32*u.lore.support+trained(u,"heal")):26;
  }
  function focusGain(s,u){
    return (cell(s,u.cell).terrain==="water"?4:3)+bound(trained(u,"focus"),0,3);
  }
  function incomingBase(s,v,t){
    const foe=unit(s,t.actor);
    const technique=threatMove(s,foe,t);
    if(armed(s,v)&&!isContact(foe,technique))return 0;
    const factor=s.lore?loreMatch(s,foe,v,technique).damageFactor:1;
    return factor*t.damage>=.5?defendedDamage(s,v,t.damage*factor):0;
  }
  function deploy(s, positions) {
    if (
      s.stats.actions ||
      s.round !== 1 ||
      positions?.length !== s.units.length ||
      new Set(positions).size !== positions.length ||
      positions.some((id) => !cell(s, id))
    )
      return false;
    s.units.forEach((u, i) => {
      u.cell = positions[i];
    });
    if (!s.versus) refreshForecast(s);
    return true;
  }
  function refreshForecast(s) {
    const boss = leader(s),
      alive = living(s, "hero").filter(u=>!hiddenShuriken(s,u)),
      opponents = living(s, "enemy"),
      cycle = (s.round - 1) % 3;
    // Keep authored boss windows intact. In open fights, choose among new tells once per round.
    const variable =
      s.rolls &&
      s.round > 1 &&
      [
        "skirmish",
        "duel",
        "rush",
        "ambush",
        "armor",
        "siphon",
        "counter",
      ].includes(s.rule);
    let order = cycle;
    if (variable) {
      if (s.intentRollRound !== s.round) {
        const previous = s.enemyPatternIndex ?? 0;
        const alternatives = [0, 1, 2].filter((n) => n !== previous);
        s.enemyPatternIndex =
          alternatives[root.SagaRolls.next(s) < 0.5 ? 0 : 1];
        s.intentRollRound = s.round;
      }
      order = s.enemyPatternIndex;
    }
    const threats = opponents.map((foe, i) => {
      const closest = [...alive].sort(
        (a, b) =>
          distance(foe.cell, a.cell) - distance(foe.cell, b.cell) ||
          a.hp - b.hp,
      );
      let target = foe.leader
        ? closest[0]
        : closest[Math.min(i, closest.length - 1)];
      if (s.rolls && s.round > 1 && closest.length > 1) {
        const others = closest.filter(
          (v) =>
            v !== target &&
            distance(v.cell, foe.cell) <= distance(foe.cell, target.cell) + 1,
        );
        if (others.length && root.SagaRolls.next(s) < 0.3)
          target = others[Math.floor(root.SagaRolls.next(s) * others.length)];
      }
      const wounded = [...opponents].sort(
        (a, b) => a.hp / a.maxHp - b.hp / b.maxHp,
      )[0];
      const repair =
        foe.role === "medic" &&
        (s.round % 2 === 0 || wounded.hp < wounded.maxHp * 0.65);
      let pattern = foe.leader
        ? ["line", "blast", "sweep"][order]
        : foe.role === "gunner"
          ? "snipe"
          : "blast";
      if (foe.leader && s.rule === "ambush") pattern = "ambush";
      if (foe.leader && s.rule === "rush") pattern = "blast";
      if (foe.leader && s.giant) pattern = "blast";
      const center = repair ? wounded.cell : target.cell,
        extent = foe.leader && s.giant ? 2 : 1;
      const [x, y] = coord(center),
        [bx, by] = coord(foe.cell);
      const diffs = [
          Math.abs(x - bx),
          Math.abs(y - by),
          Math.abs(x + y - bx - by),
        ],
        axis = diffs.indexOf(Math.min(...diffs));
      const targets = repair
        ? []
        : s.cells
            .filter((c) => {
              const [q, r] = coord(c.id);
              if (pattern === "line")
                return [q === x, r === y, q + r === x + y][axis];
              if (pattern === "sweep")
                return (
                  c.r === cell(s, center).r || distance(c.id, foe.cell) <= 2
                );
              if (pattern === "snipe")
                return (
                  distance(c.id, center) === 0 ||
                  (r === y && Math.abs(q - x) === 1)
                );
              if (pattern === "ambush")
                return (
                  distance(c.id, center) <= 1 || distance(c.id, foe.cell) === 1
                );
              return distance(c.id, center) <= extent;
            })
            .map((c) => c.id);
      const name = foe.leader
        ? (s.tailCut ? campaign.tailTechniques : s.mission.techniques)[order]
        : repair
          ? "Field Recovery"
          : foe.technique;
      const damage = repair
        ? 0
        : foe.opDamage ?? (foe.leader
          ? s.enemyDamage + (order === 1 ? 3 : 0)
          : 9 + s.base);
      const heal = repair ? (s.lore?loreHealing(s,foe):16 + 2 * s.base) : 0;
      const description = repair
        ? "Restores " + heal + " HP to " + wounded.name + "."
        : {
            line: "Beam along the marked line.",
            blast: "Blast on the marked cluster.",
            sweep: "Sweep across the marked tiles.",
            snipe: "Focused shot across three tiles.",
            ambush: "Attack on two flanks.",
          }[pattern];
      return {
        actor: foe.id,
        name,
        targets,
        center,
        damage,
        heal,
        recipient: repair ? wounded.id : null,
        description,
        pattern,
        interruptible: foe.leader && s.rule === "clash" && order === 0,
      };
    });
    if(s.lore){
      for(const t of threats){
        const u=unit(s,t.actor);
        if(supportOnly(u)){
          const patient=opponents.filter(v=>v.hp<v.maxHp && distance(u.cell,v.cell)<=5).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
          const close=alive.find(v=>distance(u.cell,v.cell)<=1);
          if(patient && u.ki>=2){
            Object.assign(t,{name:u.kit.supportName,description:"Restores a wounded ally.",pattern:"heal",targets:[],center:patient.cell,
              damage:0,heal:loreHealing(s,u),recipient:patient.id,energyCost:2});
          }else if(close){
            Object.assign(t,{name:u.kit.strike,description:"A close defensive strike.",pattern:"melee",targets:[close.cell],center:close.cell,
              damage:12,heal:0,recipient:null,energyCost:0});
          }else{
            Object.assign(t,{name:u.ki<u.maxKi?"Gather energy":"Stand ready",description:"The healer prepares to support the squad.",pattern:"charge",
              targets:[],damage:0,heal:0,recipient:null,center:u.cell,energyCost:0,energyGain:focusGain(s,u)});
          }
          continue;
        }
        const slot=threatMove(s,u,t).id;
        const cost=t.heal?2:perpetual(u)?0:slot==="beam"?3:slot==="strike"?0:1;
        if(u.ki>=cost)t.energyCost=cost;
        else Object.assign(t,{name:"Focus "+(u.kit.resource||"Ki"),description:u.name+" is gathering energy for the next attack.",
          pattern:"charge",targets:[],damage:0,heal:0,recipient:null,center:u.cell,energyCost:0,energyGain:focusGain(s,u)});
        if(t.damage){
          const reach=threatReach(u,threatMove(s,u,t));
          t.range=reach;
          t.targets=t.targets.filter(id=>distance(u.cell,id)<=reach);
          const possible=alive.filter(a=>t.targets.includes(a.cell));
          if(possible.length){
            if(!t.targets.includes(t.center))t.center=possible[0].cell;
          }else{
            const closest=[...alive].sort((a,b)=>distance(a.cell,u.cell)-distance(b.cell,u.cell))[0];
            const label=t.name;
            Object.assign(t,{name:"Close distance",description:u.name+" moves into range for "+label+" ("+reach+" hexes).",
              pattern:"advance",targets:[],center:closest.cell,damage:0,heal:0,energyCost:0,advance:true});
          }
        }
      }
    }
    s.threats = threats;
    if(s.wavesDirector)root.SagaWavesDirector.forecasts(s,threats);
    if (s.lore?.bodyExchange && !s.lore.bodyExchange.used && unit(s,"goku")?.hp && (s.round === 1 || s.round % 3 === 0)) {
      const goku = unit(s,"goku"), t = threats.find(threat => threat.actor === boss.id);
      if (t) Object.assign(t,{name:"Body Change",pattern:"body-exchange",center:goku.cell,targets:[goku.cell],damage:0,heal:0,energyCost:0,energyGain:0,
        description:"Ginyu aims his exchange beam at Goku. Leave the marked hex to avoid switching bodies."});
    } else if (s.lore?.bodyExchange?.used) {
      const t = threats.find(threat => threat.actor === boss.id);
      if (t && t.damage) t.name = t.pattern === "line" ? boss.kit.beam : t.pattern === "sweep" ? boss.kit.strike : boss.kit.blast;
    }
    s.forecast = threats.find((t) => t.actor === boss.id) || threats[0];
  }
  function intent(s) {
    if (s.versus)
      return {
        name: "Human opponent",
        description: "The other player chooses their moves on their turn.",
        targets: [],
        threats: [],
        damage: 0,
      };
    const threats = (s.threats || []).filter((t) => {
      const u = unit(s, t.actor);
      return (
        u?.hp > 0 &&
        u.blindRound !== s.round &&
        !(u.leader && (s.broken || s.held))
      );
    });
    if(s.wavesDirector?.kind==="prison"){
      const hidden=living(s,"hero").find(u=>hiddenShuriken(s,u));
      if(hidden)for(let i=0;i<threats.length;i++)threats[i]={...threats[i],targets:threats[i].targets.filter(t=>t!==hidden.cell)};
    }
    const first = threats[0];
    return {
      ...(first || {
        name: "Interrupted",
        description: "The opposing team cannot attack this round.",
        damage: 0,
      }),
      targets: [...new Set(threats.flatMap((t) => t.targets))],
      threats,
    };
  }
  function objective(s) {
    if(s.buu&&s.buu.kind!=="escort")return root.SagaBuuDirector.objective(s);
    if(s.wavesDirector)return root.SagaWavesDirector.objective(s);
    if(s.operation)return root.SagaOperations.objective(s);
    const boss = leader(s),
      foe = boss.name;
    if(s.lore?.fieldCare){
      const care=s.lore.fieldCare;
      return "Use Dende’s Healing Hands on allies ("+care.healed+"/"+care.required+" HP). Keep Dende standing through round "+care.through+".";
    }
    if (s.rule === "skirmish")
      return (
        "Defeat the opposing squad. " +
        living(s, "enemy").length +
        " fighters remain."
      );
    if (s.rule === "switches")
      return s.pins < 2
        ? "Land on both switches to disable the leader’s shield (" +
            s.pins +
            "/2)."
        : "Shield disabled. Defeat " + foe + ".";
    if (s.rule === "grapple")
      return s.held
        ? "Fire the restrained-target Special Beam Cannon."
        : boss.hp <= boss.maxHp * 0.45
          ? "Use Grapple beside " + foe + ", then fire your partner’s beam."
          : "Weaken " + foe + " to 45% HP, then restrain him for the finisher.";
    if (s.rule === "tail" && s.lore && !s.tailCut)
      return "Distract the ape with two allies within 2 hexes after it loses 10% HP, then land a close strike or Krillin’s disc. Below half HP, one ally can create the opening.";
    if (s.rule === "tail")
      return s.tailCut
        ? "The tail is severed. Defeat " + foe + "."
        : "Bring the leader below half HP. Cut the tail with a close strike or disc.";
    if (s.rule === "awakening") {
      const form = awakeningForm(s),
        fighter = s.units.find(
          (u) => u.team === "hero" && u.kit.transform === form,
        );
      const name = fighter?.name || "Your fighter";
      return s.form === form
        ? name + " has awakened. Defeat " + foe + "."
        : "Build 100 Spirit and awaken " +
            name +
            "’s " +
            form +
            " form before landing the final blow.";
    }
    if (s.rule === "absorption")
      return s.disarmedRound === s.round
        ? "The palms are disarmed. Energy attacks damage " +
            foe +
            " through the end of this round."
        : "Energy attacks restore " +
            foe +
            "’s HP. Land a close strike, lunging rush, or pincer finisher to disarm his palms.";
    if (s.rule === "laststand") {
      if (finalWindow(s))
        return (
          "The firing window lasts through round " +
          s.openThrough +
          ". Use Gohan’s Father–Son Kamehameha within 6 hexes (3 Ki)."
        );
      return boss.hp > boss.maxHp * 0.4
        ? "Weaken " + foe + " to 40% HP. Keep Gohan and Vegeta standing."
        : "Spread Vegeta at least 2 hexes from Gohan, then use Opening Shot within 5 hexes of " +
            foe +
            ".";
    }
    if (s.rule === "evacuate")
      return "Reach the exit at J4 with any ally to evacuate.";
    if (s.rule === "hold")
      return (
        "Keep at least one fighter standing through the third enemy phase. Enemy phases survived: " +
        (s.round - 1) +
        "/3."
      );
    if (s.rule === "spiritbomb")
      return s.bombCharges >= 3
        ? "The Spirit Bomb is ready. Select Goku and launch it at " + foe + "."
        : "Protect Goku and use his Focus command three times to charge the Spirit Bomb (" +
            s.bombCharges +
            "/3).";
    const rule = {
      tournament:
        "Win by leader knockout, or lead in team health percentage at time.",
      armor: "Finishing techniques open the leader’s armor.",
      counter: "A finishing technique interrupts the leader every other round.",
      rush: "The leader advances each round.",
      ambush: "The leader changes position after attacking.",
      cover: "Take ridge cover. A healing item waits on the marked hex.",
      regenerate: "A close strike prevents the leader from regenerating.",
      giant: "Below 65% HP the leader’s blasts grow wider.",
      clash:
        "Counter the leader’s beam with a transformed finishing technique.",
    }[s.rule];
    return (
      "Defeat " +
      foe +
      ". " +
      (rule || "Eliminate support fighters to clear their attack zones.")
    );
  }
  const trail = (s) => s.lessonId === "trailblazer";
  const timing = (s) =>
    s.lessonId === "karin-timing" && s.timingRound !== s.round;
  function defendedDamage(s, target, damage) {
    const cover =
      cell(s, target.cell).terrain === "ridge"
        ? s.rule === "cover"
          ? 0.35
          : 0.6
        : 1;
    const guardFactor=target.guard ? .35-bound(trained(target,"guard"),0,20)/100 : 1;
    return Math.max(1, Math.round(damage * cover * guardFactor));
  }
  const awakeningForm = (s) => s.mission.awakeningForm || "Super Saiyan";
  const finalWindow = (s) => s.openThrough != null && s.round <= s.openThrough;
  const armed = (s, v) =>
    !!v && (v.lore?.traits.includes("absorption") ? v.palmsDisarmedRound!==s.round :
      s.rule==="absorption" && v.leader && s.disarmedRound!==s.round);
  function isContact(u, m) {
    if(u.lore && m.kind!=="team" && m.id!=="splash"){
      const slot=techniqueSlot(u,m.name)||m.style||m.id;
      const material=u.lore.techniqueTypes?.[m.name]||u.lore.techniqueTypes?.[slot];
      if(["blunt","slash","pierce","lightning-pierce"].includes(material))return true;
      if(["energy","lightning"].includes(material))return false;
    }
    return (
      m.id === "strike" ||
      ((m.kind === "soloHit" || m.kind === "reaction") &&
        m.style === "strike") ||
      (m.id === "blast" && u.kit.lunge) ||
      (m.kind === "team" && m.formation === "pincer")
    );
  }
  function restoredEnergy(s, u, m, v) {
    if (!armed(s, v) || !m.strength || isContact(u, m)) return 0;
    return Math.min(v.maxHp - v.hp, Math.ceil(m.strength / 2), 18);
  }
  function applyPalms(s, u, v, disarm, healing, events) {
    if (!armed(s, v) || !v.hp) return;
    if (disarm) {
      if(v.lore)v.palmsDisarmedRound=s.round;
      if(s.rule==="absorption"&&v.leader)s.disarmedRound=s.round;
      event(
        events,
        "objective",
        u.id,
        u.cell,
        v.cell,
        "Absorption palms disarmed until the end of this round.",
      );
    } else if (healing) {
      v.hp += healing;
      event(
        events,
        "heal",
        v.id,
        v.cell,
        v.cell,
        v.name + " absorbs the energy and heals " + healing + " HP.",
        healing,
      );
    }
  }
  function projected(s, u, m, v, multiplier = 1) {
    if (!v || v.team !== "enemy" || !v.hp || !m.strength) return 0;
    if(s.buu&&v.leader&&m.id==="buu-spiritbomb")return v.hp;
    if (v.leader && s.rule === "switches" && s.pins < 2) return 0;
    if (armed(s, v) && !isContact(u, m)) return 0;
    if (
      v.leader &&
      s.rule === "laststand" &&
      m.id === "legacybeam" &&
      finalWindow(s)
    )
      return v.hp;
    if (v.leader && s.rule === "spiritbomb")
      return m.id === "spiritbomb" ? v.hp : 0;
    if (
      v.leader &&
      s.rule === "grapple" &&
      s.held &&
      m.id === "beam" &&
      u.id === s.roles.finisher
    )
      return v.hp;
    let damage = m.strength;
    const weapon =
      m.kind === "soloHit" || m.kind === "reaction" ? m.style : m.id;
    if (!s.lore && u.form && (m.kind !== "soloHit" || m.index === 0))
      damage += weapon === "beam" ? 16 : 9;
    if (v.markedBy && v.markedBy !== u.id) damage += v.markBonus || 8;
    if (v.leader && s.rule === "armor" && !s.exposed)
      damage = Math.ceil(
        damage * (weapon === "strike" ? 0.45 : weapon === "blast" ? 0.7 : 0.9),
      );
    if (v.leader && s.rule === "armor" && s.exposed && weapon === "strike")
      damage += 12;
    if (v.leader && s.rule === "counter" && !s.broken && weapon === "strike")
      damage = Math.ceil(damage * 0.6);
    const cut = m.id === "strike" || (m.id === "beam" && u.kit.tailCutter);
    if (
      v.leader &&
      s.rule === "tail" &&
      !s.tailCut &&
      v.hp <= v.maxHp * 0.5 &&
      !cut
    )
      damage = Math.ceil(damage * 0.35);
    if (m.id === "strike" && timing(s)) damage += 5;
    if (s.lore){
      damage*=loreMatch(s,u,v,m).damageFactor;
      if(damage<.5)return 0;
    }
    if(s.wavesDirector && !m.partner && root.SagaWavesDirector.flareActive(s,u))damage*=2;
    if (s.versus || s.lore) damage = defendedDamage(s, v, damage);
    const protect =
      v.leader &&
      (s.wavesDirector || (s.buu&&s.buu.kind!=="escort") || s.rule === "grapple" ||
        (s.rule === "tail" && !s.tailCut && !cut) ||
        s.rule === "hold" ||
        s.rule === "laststand" ||
        !!s.lore?.fieldCare ||
        s.rule === "evacuate" ||
        (s.rule === "awakening" && s.form !== awakeningForm(s)));
    return Math.max(
      0,
      Math.min(Math.round(damage * multiplier), v.hp - (protect ? 1 : 0)),
    );
  }
  function inFormation(type, a, b, target) {
    const gap = distance(a.cell, b.cell),
      left = distance(a.cell, target.cell),
      right = distance(b.cell, target.cell);
    if (Math.max(left, right) > formations[type].range) return false;
    if (type === "tandem") return gap <= 2;
    if (type === "pincer") return left + right === gap;
    return gap >= 3;
  }
  function pairTechnique(left, right, chapter = null) {
    const declared = pairMoves.get(pairKey(left, right));
    const link =
      declared && (chapter === null || chapter >= (declared.minStage || 0))
        ? declared
        : basicLink;
    return {
      ...link,
      hint: formations[link.formation].text,
      benefit: linkEffects[link.effect],
    };
  }
  function linkMoves(s, u, foes) {
    return living(s, "hero")
      .filter((v) => v.id !== u.id)
      .map((partner) => {
        const link = pairTechnique(
          u.fighterId,
          partner.fighterId,
          s.exhibition ? null : s.chapter,
        );
        const formation = formations[link.formation],
          targets = foes
            .filter((v) => inFormation(link.formation, u, partner, v))
            .map((v) => v.cell);
        const reason = hiddenShuriken(s,partner) ? "Naruto is concealed in Sasuke’s shuriken."
          : !partner.ap
          ? partner.name + " needs 1 AP."
          : s.rage < LINK_SPIRIT
            ? "Build " + LINK_SPIRIT + " Spirit."
            : !targets.length
              ? formation.text
              : "";
        const m = {
          id: "link/" + partner.id,
          kind: "team",
          icon: "team",
          name: link.name,
          formation: link.formation,
          effect: link.effect,
          description:
            formation.text +
            " " +
            (s.versus && link.effect === "break"
              ? s.sortie
                ? "The target cannot move on its next turn."
                : "The target starts its next turn with 1 fewer AP."
              : linkEffects[link.effect]),
          cost: 0,
          apCost: 1,
          partnerApCost: 1,
          spiritCost: LINK_SPIRIT,
          partner: partner.id,
          partnerName: partner.name,
          range: formation.range,
          strength: link.strength,
          targets,
          requiresTarget: true,
          reason,
          enabled: !reason,
        };
        m.damage = projected(s, u, m, leader(s));
        return m;
      });
  }
  function odds(s, u, m, v) {
    if(s.buu&&v.leader&&m.id==="buu-spiritbomb")return {accuracy:100,critical:0,factor:1,factors:["Earth’s Spirit Bomb"]};
    if(v.leader && (m.id==="spiritbomb" || (s.rule==="grapple"&&s.held&&u.id===s.roles.finisher&&m.id==="beam")))
      return {accuracy:100,critical:0,factor:1,factors:["Story finisher"]};
    if (s.rule === "laststand" && m.id === "legacybeam" && finalWindow(s))
      return {
        accuracy: 100,
        critical: 0,
        factor: 1,
        factors: ["Story finisher"],
      };
    const onlyEnergy =
      m.kind === "solo"
        ? m.steps.every(step=>!isContact(u,{...step,id:"chainHit",kind:"soloHit"}))
        : !isContact(u, m);
    if (armed(s, v) && onlyEnergy)
      return {
        accuracy: 100,
        critical: 0,
        factor: 1,
        factors: ["Absorption palms"],
      };
    if(!s.rolls)return {accuracy:100,critical:0,factor:1,factors:[]};
    const result=root.SagaRolls.odds(
          s,
          u,
          m.kind === "reaction" ? { ...m, id: m.style } : m,
          v,
          distance,
        );
    if(s.lore){
      const match=loreMatch(s,u,v,m);
      if(!match.damageFactor)return {accuracy:100,critical:0,factor:1,factors:match.contributions.map(c=>c.typeNote).filter(Boolean)};
      if(m.kind!=="team")result.accuracy=bound(result.accuracy+match.accuracyAdjustment,4,99);
      if(!v.guard)result.critical=bound(result.critical+match.criticalAdjustment,0,48);
      if(match.accuracyAdjustment && m.kind!=="team")result.factors.push("Speed and technique "+(match.accuracyAdjustment>0?"+":"")+match.accuracyAdjustment);
      if(match.heavyWindup)result.factors.push("Grade Three telegraphs its attack against this faster opponent.");
      if(triBeamCost(u,m) && u.lore.traits.includes("suppression") && m.kind!=="solo") {
        result.accuracy = Math.max(82, result.accuracy);
        result.factors.push("The crater blast covers the target’s position.");
      }
    }
    return result;
  }
  function rolled(s, u, m, v, canDamage = true) {
    return s.rolls && canDamage
      ? root.SagaRolls.resolve(s, odds(s, u, m, v))
      : { landed: true, critical: false, multiplier: 1 };
  }
  function combatOdds(s, id, cellId) {
    const m = moves(s).find((a) => a.id === id),
      v = at(s, cellId);
    if (!m?.strength || !m.enabled || !m.targets.includes(cellId) || !v)
      return null;
    return odds(s, unit(s, s.active), m, v);
  }
  function threatOdds(s, threat, defenderId) {
    if (!s.rolls || !threat?.damage) return null;
    const foe = unit(s, threat.actor),
      target = unit(s, defenderId);
    if (!foe || !target?.hp || !threat.targets.includes(target.cell))
      return null;
    const result = odds(
      s,
      foe,
      threatMove(s,foe,threat),
      target,
    );
    const base = incomingBase(s,target,threat);
    return {
      ...result,
      normal: Math.min(target.hp, base),
      absorption:restoredEnergy(s,foe,threatMove(s,foe,threat),target),
      criticalDamage: Math.min(target.hp, Math.round(base * result.factor)),
    };
  }
  function chainForecast(s, u, m, enemy, execute = false) {
    if (!enemy || enemy.team !== "enemy" || enemy.hp <= 0) return [];
    const forecastState = armed(s, enemy) ? { ...s } : s;
    const target = { ...enemy },
      hits = [];
    for (const [index, step] of m.steps.entries()) {
      const hitMove = { ...step, id: "chainHit", kind: "soloHit", index };
      const roll = execute
        ? rolled(
            forecastState,
            u,
            m,
            target,
            projected(forecastState, u, hitMove, target) > 0,
          )
        : null;
      const damage = projected(
        forecastState,
        u,
        hitMove,
        target,
        roll?.multiplier ?? 1,
      );
      const captured = armed(forecastState, target) && !isContact(u, hitMove);
      const recovered = restoredEnergy(forecastState, u, hitMove, target);
      const disarmed =
        armed(forecastState, target) && isContact(u, hitMove) && damage > 0;
      hits.push({
        name: step.name,
        style: step.style,
        damage,
        ...(!execute && s.rolls
          ? { odds: odds(forecastState, u, captured ? hitMove : m, target) }
          : {}),
        ...(captured ? { absorbed: recovered } : {}),
        ...(disarmed ? { disarmed: true } : {}),
        ...(roll && s.rolls
          ? { landed: roll.landed, critical: roll.critical }
          : {}),
      });
      target.hp += recovered - damage;
      if (disarmed) {
        if(target.lore)target.palmsDisarmedRound=s.round;
        if(forecastState.rule==="absorption"&&target.leader)forecastState.disarmedRound=s.round;
      }
      if (damage && target.markedBy !== u.id) {
        target.markedBy = null;
        target.markBonus = 0;
      }
      if (!target.hp) break;
    }
    return hits;
  }
  function soloMoves(s, u, foes) {
    const k = u.kit,
      ranged = k.ranged || k.medic || (k.range || 0) >= 6;
    const close = k.lunge || k.reach === 2;
    const step = (name, style, strength) => ({ name, style, strength });
    const base = Math.min(5, Math.floor(s.base / 2));
    const quick = ranged
      ? [step(k.blast, "blast", 11), step(k.beam, "beam", 13 + base)]
      : [
          step(k.strike, "strike", 10),
          step(k.blast, k.lunge ? "strike" : "blast", 13 + base),
        ];
    const heavy = close
      ? [
          step(k.strike, "strike", 10),
          step(k.blast, "strike", 11),
          step(k.beam, "strike", 17 + base),
        ]
      : ranged
        ? [
            step(k.beam, "beam", 18 + base),
            step(k.blast, "blast", 10),
            step(k.blast, "blast", 12),
          ]
        : [
            step(k.blast, "blast", 8),
            step(k.blast, "blast", 10),
            step(k.beam, "beam", 22 + base),
          ];
    function chain(id, steps, cost, range, stationary, effect, description) {
      if(perpetual(u))cost=0;
      const targets = foes
        .filter((v) => distance(u.cell, v.cell) <= range)
        .map((v) => v.cell);
      const opener = steps[0].name,
        finisher = steps.at(-1).name;
      const m = {
        id: "solo/" + id,
        kind: "solo",
        icon: "strike",
        name: opener + " → " + finisher,
        opener,
        finisher,
        steps,
        effect,
        cost,
        range,
        stationary,
        postMove: !stationary,
        apCost: 1,
        strength: steps.reduce((sum, h) => sum + h.strength, 0),
        description,
        requiresTarget: true,
        targets,
        reason: "",
        enabled: true,
      };
      m.reason =
        stationary && u.moved
          ? "Must fire before moving."
          : u.ki < cost
            ? "Need " + cost + " " + (k.resource || "Ki") + "."
            : !targets.length
              ? "No target in range."
              : "";
      m.enabled = !m.reason;
      m.damage = chainForecast(s, u, m, leader(s)).reduce(
        (sum, h) => sum + h.damage,
        0,
      );
      return m;
    }
    return [
      chain(
        ranged ? "burst" : "flurry",
        quick,
        ranged ? 2 : 1,
        ranged ? 5 : 3,
        false,
        "mark",
        "Two-hit chain. Its finisher exposes a surviving target for the next ally.",
      ),
      chain(
        "breaker",
        heavy,
        close ? 3 : 4,
        close ? 2 : 5,
        !close,
        close ? "stagger" : "pierce",
        close
          ? "Three close hits. The finisher staggers a target that has recovered from its last interruption."
          : "Three ranged hits. The finisher opens armor and leaves the target exposed.",
      ),
    ];
  }
  function tacticalMoves(s, u, foes, options) {
    for (const m of options) {
      m.stationary =
        (m.id === "beam" &&
          !u.kit.lunge &&
          m.range >= 5 &&
          !(s.held && u.id === s.roles.finisher)) ||
        m.id === "spiritbomb";
      m.postMove = m.id !== "move" && !m.stationary;
      if (m.id === "move") {
        m.apCost = 0;
        if (u.moveLocked || u.pinnedThrough >= s.round || u.moved)
          m.reason = u.moveLocked || u.pinnedThrough >= s.round
            ? "Movement interrupted this turn."
            : "Movement already used.";
      } else if (m.stationary && u.moved) {
        m.reason = "Must fire before moving.";
      } else if (m.id === "grapple" && !unit(s, s.roles.finisher)?.ap) {
        m.reason = "Your partner needs an unused activation.";
      }
      if (m.id === "blast" && u.kit.lunge && !u.kit.poleFootwork)
        m.description =
          "Rush in and return to your hex. Mark the target for an ally.";
      m.enabled = !m.reason;
    }
    return options.concat(soloMoves(s, u, foes));
  }
  function moves(s) {
    if (s.phase !== "player" || s.reactionPending) return [];
    const u = unit(s, s.active),
      k = u.kit,
      boss = leader(s),
      options = [];
    const foes = living(s, "enemy"),
      friends = living(s, "hero").filter(v=>!hiddenShuriken(s,v));
    const reach = (group, n) =>
      group.filter((v) => distance(u.cell, v.cell) <= n).map((v) => v.cell);
    function add(
      id,
      name,
      description,
      cost,
      range,
      strength,
      targets,
      reason = "",
      apCost = 1,
    ) {
      if(perpetual(u) && strength)cost=0;
      const why =
        reason ||
        (u.ki < cost ? "Need " + cost + " Ki." : "") ||
        (targets && !targets.length ? "No target in range." : "");
      const resource = k.resource || "Ki";
      const m = {
        id,
        name: id === "charge" ? "Focus " + resource : name,
        description: description.replace(/\bKi\b/g, resource),
        cost,
        range,
        strength,
        requiresTarget: targets !== null,
        targets: targets || [],
        reason: why.replace(/\bKi\b/g, resource),
        enabled: !why,
        apCost,
        icon: id,
      };
      m.damage = projected(s, u, m, boss);
      options.push(m);
      return m;
    }
    const baseStride=s.lore ? loreStride(s,u) : 3;
    const stride=baseStride+(trail(s)&&!u.trailUsed?1:0)+(s.wavesDirector && root.SagaWavesDirector.flareActive(s,u)?2:0);
    const tiles = s.cells
      .filter((c) => distance(u.cell, c.id) <= stride && !at(s, c.id) && !(c.opTile?.type==="prison"&&c.opTile.active))
      .map((c) => c.id);
    add(
      "move",
      "Move",
      "Travel up to " + stride + " hexes. Ridge cover reduces incoming damage.",
      0,
      stride,
      0,
      tiles,
    );
    const melee = k.reach || 1;
    add(
      "strike",
      k.strike,
      (k.poleFootwork ? "Sweep the target one open hex toward your nearest teammate on a damaging hit. Recover 1 Stamina on contact." : "Close attack. Recover 1 Ki on contact.") +
        (timing(s) ? " First strike deals +5 damage." : ""),
      0,
      melee,
      16 + Math.floor(s.base / 2),
      reach(foes, melee),
    );
    const burst = k.lunge ? 3 : k.ranged ? 6 : 5;
    add(
      "blast",
      k.blast,
      (k.poleFootwork ? "Vault to the far side if a landing is open, even on a miss. " : k.lunge ? "Leap beside the target. " : "") +
        "Set up an ally’s next hit on this foe (+8 damage).",
      1,
      burst,
      15 + Math.floor(s.base / 2),
      reach(foes, burst),
    );
    const range = k.range || (k.lunge ? 3 : 6);
    add(
      "beam",
      k.beam,
      "A finishing technique that opens armor. Choose an enemy within " +
        range +
        " hexes.",
      3,
      range,
      k.medic ? 24 : 29 + Math.floor(s.base / 2),
      reach(foes, range),
    );
    const reachBonus=bound(Math.floor(trained(u,"supportRange")),0,1);
    const support = {
      heal: [
        "Restore "+loreHealing(s,u)+" HP to a wounded ally.",
        2,
        5,
        reach(
          friends.filter((v) => v.hp < v.maxHp),
          5,
        ),
      ],
      ward: [
        "Give an ally 65% damage reduction through the enemy phase.",
        1,
        4+reachBonus,
        reach(
          friends.filter((v) => !v.guard),
          4+reachBonus,
        ),
      ],
      mark: [
        "Expose an enemy. The next hit from an ally gains 16 damage.",
        1,
        6+reachBonus,
        reach(foes, 6+reachBonus),
      ],
      blind: [
        (s.lore && u.lore.traits.includes("ice-mirrors") && !u.lore.traits.includes("projection") ?
          "Create ice mirrors within 3 hexes of this tile through the following round. " : "")+(s.versus
          ? s.sortie
            ? "Prevent one enemy moving on its next turn. It resists another blind next round."
            : "One enemy starts its next turn with 1 fewer AP. It resists another blind next round."
          : "Cancel one enemy’s forecast. It resists another blind next round."),
        2,
        4+reachBonus,
        reach(
          foes.filter(
            (v) => v.blindRound == null || s.round > v.blindRound + 1,
          ),
          4+reachBonus,
        ),
      ],
      rally: [
        "Transfer 2 Ki to another fighter and build 12 Spirit.",
        1,
        5+reachBonus,
        reach(
          friends.filter((v) => v.id !== u.id && v.ki < v.maxKi),
          5+reachBonus,
        ),
      ],
    }[k.utility] || [
      "Expose an enemy for +16 ally damage.",
      1,
      6,
      reach(foes, 6),
    ];
    add(
      "support",
      k.supportName,
      support[0],
      support[1],
      support[2],
      0,
      support[3],
    );
    add(
      "charge",
      "Focus Ki",
      "Gain "+(3+bound(trained(u,"focus"),0,3))+" Ki and build 14 Spirit. Water grants 1 extra Ki." +
        (s.rule === "spiritbomb" && u.id === "goku"
          ? " Adds one Spirit Bomb charge."
          : ""),
      0,
      0,
      0,
      null,
    );
    add(
      "guard",
      "Guard",
      "Reduce incoming damage by 65% until next round. Gain 1 Ki and 16 Spirit.",
      0,
      0,
      0,
      null,
      u.guard ? "Already guarding." : "",
    );
    if (s.rule === "grapple" && u.id === s.roles.restrainer) {
      add(
        "grapple",
        "Grapple",
        "Restrain the leader and ready your partner’s finishing beam.",
        0,
        1,
        0,
        reach([boss], 1),
        s.held
          ? "Already restrained."
          : boss.hp > boss.maxHp * 0.45
            ? "Weaken the leader to 45% HP."
            : "",
      );
    }
    if (s.rule === "laststand" && u.id === s.roles.disruptor) {
      const ally = unit(s, s.roles.finisher);
      add(
        "openingshot",
        "Opening Shot",
        "Interrupt the leader. Your partner can finish the fight through the following round.",
        1,
        5,
        0,
        reach([boss], 5),
        finalWindow(s)
          ? "The firing window is already open."
          : boss.hp > boss.maxHp * 0.4
            ? "Weaken the leader to 40% HP."
            : distance(u.cell, ally.cell) < 2
              ? "Stand at least 2 hexes from Gohan."
              : "",
      );
    }
    if (s.rule === "laststand" && u.id === s.roles.finisher)
      add(
        "legacybeam",
        "Father–Son Kamehameha",
        "Release the final beam through Vegeta’s opening.",
        3,
        6,
        140,
        reach([boss], 6),
        finalWindow(s) ? "" : "Vegeta must create an opening.",
      );
    if (s.rule === "spiritbomb" && u.id === "goku") {
      add(
        "spiritbomb",
        "Spirit Bomb",
        "Release the gathered energy to break the leader’s shield.",
        0,
        16,
        120,
        [boss.cell],
        s.bombCharges >= 3
          ? ""
          : "Use Focus with Goku (" + s.bombCharges + "/3).",
      );
    }
    if (k.transform && !u.form) {
      add(
        "transform",
        k.transform,
        "Transform without spending an action. Gain 3 Ki and stronger attacks." +
          (k.strain === 0
            ? ""
            : " Costs " + (k.strain ?? 5) + " HP each round."),
        0,
        0,
        0,
        null,
        s.rage < 100 ? "Build 100 Spirit." : "",
        0,
      );
    } else if (!k.transform) {
      add(
        "ultimate",
        k.ultimate,
        "Spend full Spirit on a powerful finishing attack.",
        0,
        4,
        42 + s.base,
        reach(foes, 4),
        s.rage < 100 ? "Build 100 Spirit." : "",
      );
    }
    add(
      "end",
      "End turn",
      "Pass this fighter’s remaining actions.",
      0,
      0,
      0,
      null,
    );
    if(s.wavesDirector)root.SagaWavesDirector.moves(s,u,add);
    if(s.branch)root.SagaBranch.moves(s,u,add);
    if(s.buu)root.SagaBuuDirector.moves(s,u,add);
    const all = options.concat(linkMoves(s, u, foes));
    const result=s.sortie?tacticalMoves(s,u,foes,all):all;
    if (u.lore?.traits.includes("tri-beam")) {
      for (const m of result) {
        const cost = triBeamCost(u,m);
        if (!cost) continue;
        m.healthCost = cost;
        m.description += " Costs " + cost + " HP to fire." +
          (u.lore.traits.includes("suppression") ? " A hit pins the target for its next response." : "");
        if (u.hp <= cost) { m.enabled = false; m.reason = "Needs more than " + cost + " HP."; }
      }
    }
    if(supportOnly(u)){
      for(const m of result)if(["blast","beam","ultimate"].includes(m.id)||m.kind==="solo"){
        m.enabled=false;m.reason=u.name+" specializes in healing. Use "+u.kit.supportName+", a guard, or "+u.kit.strike+".";
      }
    }
    if(hiddenShuriken(s,u)){
      for(const m of result)if(m.id!=="end"){m.enabled=false;m.reason="Naruto is concealed in Sasuke’s shuriken through round "+s.wavesDirector.through+".";}
    }
    return result;
  }
  function preview(s, id, cellId) {
    const m = moves(s).find((v) => v.id === id);
    if (m?.kind === "solo" && m.enabled && m.targets.includes(cellId)) {
      return chainForecast(s, unit(s, s.active), m, at(s, cellId)).reduce(
        (sum, h) => sum + h.damage,
        0,
      );
    }
    return m?.enabled && m.targets.includes(cellId)
      ? projected(s, unit(s, s.active), m, at(s, cellId))
      : 0;
  }
  function absorption(s, id, cellId) {
    const m = moves(s).find((action) => action.id === id);
    if (!m?.enabled || !m.targets.includes(cellId)) return 0;
    const u = unit(s, s.active),
      v = at(s, cellId);
    return m.kind === "solo"
      ? chainForecast(s, u, m, v).reduce(
          (sum, step) => sum + (step.absorbed || 0),
          0,
        )
      : restoredEnergy(s, u, m, v);
  }
  function soloImpact(s, id, cellId) {
    const m = moves(s).find((a) => a.id === id);
    return m?.kind === "solo" && m.enabled && m.targets.includes(cellId)
      ? chainForecast(s, unit(s, s.active), m, at(s, cellId))
      : [];
  }
  function impacts(s, u, m, target, execute = false) {
    const impact = (v, technique) => {
      const roll = execute
        ? rolled(s, u, m, v, projected(s, u, technique, v) > 0)
        : null;
      return {
        id: v.id,
        cell: v.cell,
        damage: projected(s, u, technique, v, roll?.multiplier ?? 1),
        ...(roll && s.rolls ? { critical: roll.critical } : {}),
      };
    };
    const hits = [impact(target, m)];
    if (m.effect === "splash") {
      const splash = { id: "splash", strength: 16,partner:m.partner,formation:m.formation };
      for (const v of living(s, "enemy")) {
        if (distance(target.cell, v.cell) === 1) hits.push(impact(v, splash));
      }
    }
    return hits;
  }
  function linkImpact(s, id, cellId) {
    const m = moves(s).find((a) => a.id === id);
    return m?.kind === "team" && m.enabled && m.targets.includes(cellId)
      ? impacts(s, unit(s, s.active), m, at(s, cellId))
      : [];
  }
  function event(events, type, actor, from, to, text, amount = 0) {
    events.push({ type, actor, from, to, text, amount });
  }
  const spirit = (s, n) => {
    s.rage = Math.min(100, s.rage + n);
  };
  function finish(s, result, events, text) {
    if (result === "won" && s.lore?.bodyExchange?.original) {
      const u = unit(s,"goku"), original = s.lore.bodyExchange.original;
      changeBody(u,original.lore,original.name);
      u.kit = original.kit;
      u.sprite = original.sprite;
      const captain = leader(s);
      captain.name = "Ginyu · Namekian Frog";
      captain.sprite = "namekfrog";
      captain.form = null;
      captain.kit = {...captain.kit,transformSprite:null};
      text = "Goku regains his own body. Captain Ginyu is trapped in a Namekian frog.";
      event(events,"objective",u.id,u.cell,u.cell,"The captain tries another exchange. A Namekian frog takes the beam and Goku regains his body.");
    }
    s.phase = result;
    s.result = text;
    const b = leader(s);
    event(
      events,
      result === "won" ? "win" : "lose",
      b.id,
      b.cell,
      b.cell,
      text,
    );
  }
  function collect(s, u, events) {
    if(s.operation){root.SagaOperations.land(s,u,events,finish);return;}
    const c = cell(s, u.cell);
    if (!c.special || c.spent) return;
    c.spent = true;
    if (c.special === "exit") {
      finish(
        s,
        "won",
        events,
        u.name + " reaches the exit. The squad evacuates.",
      );
      return;
    }
    if (c.special === "switch") {
      s.pins++;
      event(
        events,
        "objective",
        u.id,
        u.cell,
        u.cell,
        s.pins === 2
          ? "Leader shield disabled!"
          : "Floor switch activated (1/2).",
      );
    } else {
      const n = Math.min(25, u.maxHp - u.hp);
      u.hp += n;
      u.ki = u.maxKi;
      event(
        events,
        "heal",
        u.id,
        u.cell,
        u.cell,
        s.roles.orbName + " restores Ki and " + n + " HP.",
        n,
      );
    }
  }
  function support(s, u, v, events) {
    const k = u.kit;
    if (k.utility === "heal") {
      const n = Math.min(loreHealing(s,u), v.maxHp - v.hp);
      v.hp += n;
      if(s.lore?.fieldCare && u.id==="dende" && u.id!==v.id)
        s.lore.fieldCare.healed=Math.min(s.lore.fieldCare.required,s.lore.fieldCare.healed+n);
      event(
        events,
        "heal",
        u.id,
        u.cell,
        v.cell,
        u.name + " restores " + n + " HP to " + v.name + ".",
        n,
      );
    } else if (k.utility === "ward") {
      v.guard = true;
      event(
        events,
        "guard",
        u.id,
        u.cell,
        v.cell,
        u.name + " shields " + v.name + ".",
      );
    } else if (k.utility === "rally") {
      const n = Math.min(2, v.maxKi - v.ki);
      v.ki += n;
      spirit(s, 12);
      event(
        events,
        "charge",
        u.id,
        u.cell,
        v.cell,
        u.name +
          " gives " +
          v.name +
          " " +
          n +
          " " +
          (v.kit.resource || "Ki") +
          ".",
        n,
      );
    } else if (k.utility === "blind") {
      v.blindRound = s.round;
      if(s.lore && u.lore.traits.includes("ice-mirrors") && !u.lore.traits.includes("projection")){
        u.mirrorField={cell:u.cell,until:s.round+1};
        event(events,"objective",u.id,u.cell,u.cell,"Ice mirrors form within 3 hexes through round "+u.mirrorField.until+".");
      }
      event(
        events,
        "objective",
        u.id,
        u.cell,
        v.cell,
        k.supportName +
          "! " +
          v.name +
          (s.versus
            ? s.sortie
              ? " cannot move next turn."
              : " will lose 1 AP next turn."
            : " loses the next attack."),
      );
    } else {
      v.markedBy = u.id;
      v.markBonus = 16;
      if (k.poleFootwork) {
        event(events,"blast",u.id,u.cell,v.cell,u.name + " draws a Blue Trace around " + v.name + ".");
        Object.assign(events.at(-1),{technique:k.supportName,targetId:v.id,nonDamaging:true});
      }
      event(
        events,
        "objective",
        u.id,
        u.cell,
        v.cell,
        u.name + " exposes " + v.name + " for +16 ally damage.",
      );
    }
  }
  // Forecast and execution choose the same empty hex without consuming a roll.
  function poleStep(s, u, v, id) {
    if (!u?.kit.poleFootwork || !v || !["blast","strike"].includes(id)) return null;
    const open = s.cells.filter(c => distance(c.id,v.cell) === 1 && !at(s,c.id) && !(c.opTile?.type === "prison" && c.opTile.active));
    if (id === "blast") {
      const span = distance(u.cell,v.cell);
      const [ax,ay] = coord(u.cell), [bx,by] = coord(v.cell);
      const deviation = c => {
        const [cx,cy] = coord(c.id);
        return Math.abs((cx-bx)*(by-ay) - (cy-by)*(bx-ax));
      };
      const landing = !u.moveLocked && !(u.pinnedThrough >= s.round) &&
        open.filter(c => distance(u.cell,c.id) === span + 1).sort((a,b) => deviation(a)-deviation(b))[0];
      return {kind:"vault", to:landing?.id || null};
    }
    const partner = living(s,u.team).filter(a => a.id !== u.id).sort((a,b) => distance(a.cell,v.cell)-distance(b.cell,v.cell))[0];
    const landing = partner && open.find(c => distance(partner.cell,c.id) < distance(partner.cell,v.cell));
    return {kind:"sweep", to:landing?.id || null, partner:partner?.name};
  }
  function attack(s, u, v, m, events) {
    const id = m.id,
      from = u.cell,
      roll = rolled(s, u, m, v, projected(s, u, m, v) > 0),
      damage = projected(s, u, m, v, roll.multiplier),
      hadMark = v.markedBy && v.markedBy !== u.id;
    const pole = poleStep(s,u,v,id);
    if (pole?.kind === "vault" && pole.to) {
      u.cell = pole.to;
      u.moved = true;
      event(events,"move",u.id,from,pole.to,u.name + " vaults over " + v.name + ".");
      collect(s,u,events);
      if (s.phase !== "player") return;
    }
    if (
      !u.kit.poleFootwork && !s.sortie &&
      id === "blast" &&
      u.kit.lunge &&
      distance(u.cell, v.cell) > 1
    ) {
      const landing = s.cells
        .filter((c) => distance(c.id, v.cell) === 1 && !at(s, c.id))
        .sort((a, b) => distance(from, a.id) - distance(from, b.id))[0];
      if (landing) {
        u.cell = landing.id;
        event(
          events,
          "move",
          u.id,
          from,
          u.cell,
          u.name + " vaults into range.",
        );
      }
    }
    const fx =
      m.kind === "reaction"
        ? m.style
        : id === "strike" || id === "ultimate" || u.kit.lunge
          ? "strike"
          : id === "beam" || id === "legacybeam"
            ? "beam"
            : "blast";
    event(events, fx, u.id, u.cell, v.cell, u.name + " uses " + m.name + ".");
    Object.assign(events.at(-1), { technique: m.name, targetId: v.id });
    if (pole?.kind === "vault") events.at(-1).poleLanding = pole.to;
    if(m.id==="supportshot")Object.assign(events.at(-1),{supportOrder:"attack",lead:s.active});
    if (!roll.landed) {
      event(
        events,
        "miss",
        v.id,
        u.cell,
        v.cell,
        v.name + " evades " + m.name + ".",
      );
      Object.assign(events.at(-1), { targetId: v.id, evaded: true });
      if (id === "ultimate") s.rage = 0;
      return;
    }
    v.hp -= damage;
    s.stats.damage += damage;
    event(
      events,
      "hit",
      v.id,
      u.cell,
      v.cell,
      damage
        ? (roll.critical ? "Critical! " : "") +
            v.name +
            " takes " +
            damage +
            " damage."
        : noDamage(s,u,v,m,"The shield absorbs the hit."),
      damage,
    );
    if (roll.critical) events.at(-1).critical = true;
    pinWithTriBeam(s,u,v,m,events);
    tailOpening(s,u,v,m,events);
    if (u.cell !== from && !pole) collect(s, u, events);
    if (pole?.kind === "sweep" && pole.to && damage > 0 && v.hp > 0) {
      const before = v.cell;
      v.cell = pole.to;
      event(events,"move",v.id,before,v.cell,u.name + " hooks " + v.name + " toward " + pole.partner + ".");
    }
    if (hadMark) {
      v.markedBy = null;
      v.markBonus = 0;
    }
    applyPalms(s, u, v, isContact(u, m), restoredEnergy(s, u, m, v), events);
    if (
      id === "blast" &&
      !(s.rule === "absorption" && damage === 0) &&
      living(s, "hero").length > 1
    ) {
      v.markedBy = u.id;
      v.markBonus = 8;
    }
    if (id === "strike") {
      u.ki = Math.min(u.maxKi, u.ki + 1);
      if (timing(s)) s.timingRound = s.round;
      if (v.leader) s.touched = true;
    }
    if (id === "ultimate") s.rage = 0;
    if (m.kind !== "reaction") spirit(s, id === "strike" ? 15 : 10);
    if (v.leader) {
      if (id === "beam" && s.rule === "armor" && !s.exposed) {
        s.exposed = true;
        event(
          events,
          "objective",
          u.id,
          u.cell,
          v.cell,
          "Armor open! Close strikes deal extra damage.",
        );
      }
      const counter =
        s.rule === "counter" &&
        (s.lastInterrupt == null || s.round > s.lastInterrupt + 1);
      if (
        id === "beam" &&
        (counter || (s.forecast?.interruptible && u.form)) &&
        !s.broken
      ) {
        s.broken = true;
        s.lastInterrupt = s.round;
        event(
          events,
          "objective",
          u.id,
          u.cell,
          v.cell,
          "Leader attack interrupted!",
        );
      }
      if (
        s.rule === "tail" &&
        !s.tailCut &&
        (v.hp<=v.maxHp*.5 || (s.lore && v.hp<=v.maxHp*.9 && living(s,"hero").filter(a=>distance(a.cell,v.cell)<=2).length>=2)) &&
        (id === "strike" || (id === "beam" && u.kit.tailCutter))
      ) {
        s.tailCut = true;
        s.broken = true;
        if(s.lore?.tailReversion){
          v.lore=s.lore.tailReversion;v.name="Vegeta";v.sprite="vegeta";
          v.maxHp=v.lore.vitalityHP;v.hp=Math.min(v.hp,v.maxHp);
          v.maxKi=v.lore.energyMax;v.ki=Math.min(v.ki,v.maxKi);
          event(events,"objective",v.id,v.cell,v.cell,"Vegeta reverts to his Saiyan body.");
        }
        event(
          events,
          "objective",
          u.id,
          u.cell,
          v.cell,
          s.roles.tailAssist + " severs the tail!",
        );
      }
    }
    if (!v.hp) {
      event(events, "ko", v.id, v.cell, v.cell, v.name + " is down.");
      if(s.operation)root.SagaOperations.afterKnockout(s,events,finish);
      else if (!living(s, "enemy").length || (!s.exhibition && v.leader))
        finish(
          s,
          "won",
          events,
          s.exhibition
            ? "The opposing team is defeated."
            : v.name + " is defeated.",
        );
    }
  }
  function soloAttack(s, u, v, m, events) {
    const steps = chainForecast(s, u, m, v, true);
    const total = steps.reduce((n, step) => n + step.damage, 0);
    const common = { actor: u.id, targetId: v.id, from: u.cell, to: v.cell };
    events.push({
      ...common,
      type: "solo",
      technique: m.name,
      steps,
      amount: total,
      text: u.name + " begins " + m.name + ".",
    });
    for (const [comboIndex, step] of steps.entries()) {
      events.push({
        ...common,
        type: step.style,
        technique: step.name,
        comboIndex,
        comboLength: steps.length,
        amount: 0,
        text: u.name + " uses " + step.name + ".",
      });
      v.hp -= step.damage;
      s.stats.damage += step.damage;
      event(
        events,
        step.landed === false ? "miss" : "hit",
        v.id,
        u.cell,
        v.cell,
        step.landed === false
          ? v.name + " evades " + step.name + "."
          : step.damage
            ? (step.critical ? "Critical! " : "") +
              v.name +
              " takes " +
              step.damage +
              " damage."
            : noDamage(s,u,v,{...m.steps[comboIndex],id:"chainHit",kind:"soloHit"},"The leader resists the hit."),
        step.damage,
      );
      if (step.critical) events.at(-1).critical = true;
      Object.assign(events.at(-1), {
        comboIndex,
        comboLength: steps.length,
        targetId: v.id,
      });
      applyPalms(s, u, v, step.disarmed, step.absorbed || 0, events);
      if (step.landed !== false) {
        pinWithTriBeam(s,u,v,step,events);
        tailOpening(s,u,v,step,events);
      }
      if (step.damage && v.markedBy !== u.id) {
        v.markedBy = null;
        v.markBonus = 0;
      }
    }
    spirit(s, 14);
    if (!v.hp) {
      event(events, "ko", v.id, v.cell, v.cell, v.name + " is down.");
      if(s.operation)root.SagaOperations.afterKnockout(s,events,finish);
      else if (!living(s, "enemy").length || (!s.exhibition && v.leader))
        finish(
          s,
          "won",
          events,
          s.exhibition
            ? "The opposing team is defeated."
            : v.name + " is defeated.",
        );
      return;
    }
    if (steps.at(-1)?.damage <= 0) return;
    if (m.effect === "stagger") {
      if (v.blindRound == null || s.round > v.blindRound + 1) {
        v.blindRound = s.round;
        event(
          events,
          "objective",
          u.id,
          u.cell,
          v.cell,
          v.name +
            (s.versus
              ? " cannot move next turn."
              : " loses the queued attack."),
        );
      }
      return;
    }
    if (m.effect === "pierce" && v.leader && s.rule === "armor") {
      s.exposed = true;
      event(
        events,
        "objective",
        u.id,
        u.cell,
        v.cell,
        "Armor open for the rest of this round.",
      );
    }
    v.markedBy = u.id;
    v.markBonus = 8;
    event(
      events,
      "objective",
      u.id,
      u.cell,
      v.cell,
      v.name + " is exposed to an ally’s next hit.",
    );
  }
  function teamAttack(s, u, v, m, events) {
    const partner = unit(s, m.partner),
      hits = impacts(s, u, m, v, true);
    partner.ap -= m.partnerApCost;
    s.rage -= m.spiritCost;
    events.push({
      type: "team",
      actor: u.id,
      partner: partner.id,
      from: u.cell,
      partnerFrom: partner.cell,
      to: v.cell,
      technique: m.name,
      formation: m.formation,
      effect: m.effect,
      amount: hits[0].damage,
      text: u.name + " and " + partner.name + " use " + m.name + "!",
    });
    for (const hit of hits) {
      const target = unit(s, hit.id);
      target.hp -= hit.damage;
      s.stats.damage += hit.damage;
      if (target.markedBy && target.markedBy !== u.id) {
        target.markedBy = null;
        target.markBonus = 0;
      }
      event(
        events,
        "hit",
        target.id,
        u.cell,
        target.cell,
        hit.damage
          ? (hit.critical ? "Critical! " : "") +
              target.name +
              " takes " +
              hit.damage +
              " damage."
          : noDamage(s,u,target,hit.id===v.id?m:{id:"splash",strength:16,partner:m.partner},"The leader resists the finisher."),
        hit.damage,
      );
      if (hit.critical) events.at(-1).critical = true;
      const technique = hit.id === v.id ? m : { id: "splash", strength: 16,partner:m.partner,formation:m.formation };
      applyPalms(
        s,
        u,
        target,
        isContact(u, technique),
        restoredEnergy(s, u, technique, target),
        events,
      );
      if (!target.hp)
        event(
          events,
          "ko",
          target.id,
          target.cell,
          target.cell,
          target.name + " is down.",
        );
    }
    if (m.effect === "ward") {
      for (const ally of [u, partner]) {
        ally.guard = true;
        event(
          events,
          "guard",
          ally.id,
          ally.cell,
          ally.cell,
          ally.name + " takes a guarded stance.",
        );
      }
    } else if (v.hp && hits[0].damage) {
      if (m.effect === "break") {
        v.blindRound = s.round;
        event(
          events,
          "objective",
          u.id,
          u.cell,
          v.cell,
          v.name +
            (s.versus
              ? s.sortie
                ? " cannot move next turn."
                : " will lose 1 AP next turn."
              : " loses the next action this round."),
        );
      } else if (m.effect === "mark") {
        v.markedBy = u.id;
        v.markBonus = 16;
        event(
          events,
          "objective",
          u.id,
          u.cell,
          v.cell,
          v.name + " is exposed to an ally’s next hit.",
        );
      }
    }
    if(s.operation){root.SagaOperations.afterKnockout(s,events,finish);return;}
    const b = leader(s);
    if (!living(s, "enemy").length || (!s.exhibition && !b.hp))
      finish(
        s,
        "won",
        events,
        s.exhibition
          ? "The opposing team is defeated."
          : b.name + " is defeated.",
      );
  }
  const reactions = ["brace", "evade", "counter"];
  function configureReactions(s, { mode = "ask", defaults = {} } = {}) {
    if (
      !s?.sortie ||
      !s.rolls ||
      s.versus ||
      s.phase !== "player" ||
      s.reactionPending ||
      !["off", "ask", "auto"].includes(mode) ||
      !defaults ||
      typeof defaults !== "object" ||
      Array.isArray(defaults)
    )
      return false;
    for (const [id, type] of Object.entries(defaults)) {
      if (unit(s, id)?.team !== "hero" || !reactions.includes(type))
        return false;
    }
    s.reactionConfig = {
      mode,
      defaults: { ...s.reactionConfig?.defaults, ...defaults },
    };
    return true;
  }
  function counterWeapon(s, v, attacker) {
    const close = distance(v.cell, attacker.cell) <= 1;
    return {
      id: "returnfire",
      kind: "reaction",
      style: close ? "strike" : "blast",
      name: close ? v.kit.strike : v.kit.blast,
      strength: (close ? 15 : 12) + Math.floor(s.base / 2),
      cost: 1,
      range: 4,
    };
  }
  function hiddenShuriken(s,u){
    return !!s.wavesDirector && root.SagaWavesDirector.concealed(s,u);
  }
  function incomingReaction(s, v, t, type) {
    const attacker = unit(s, t.actor);
    const o = odds(
      s,
      attacker,
      threatMove(s,attacker,t),
      v,
    );
    let base = incomingBase(s,v,t);
    if (type === "brace") {
      if (!v.guard && base>0) base = Math.max(1, Math.round(base * 0.7));
      o.critical = 0;
      o.factors = [...o.factors, "Brace blocks criticals"];
    } else if (type === "evade") {
      o.accuracy = Math.max(5, o.accuracy - 25);
      o.factors = [...o.factors, "Evade −25 hit chance"];
    }
    const normal = Math.min(v.hp, base);
    return {
      ...o,
      base,
      normal,
      absorption:restoredEnergy(s,attacker,threatMove(s,attacker,t),v),
      criticalDamage: o.critical
        ? Math.min(v.hp, Math.round(base * o.factor))
        : normal,
    };
  }
  const canSupport = s => s?.sortie && !s.dojo && !s.showcase && s.phase === "player";
  const fieldReady = (s,u) => !!u?.hp && !(s.wavesDirector && root.SagaWavesDirector?.concealed?.(s,u));
  const ordinaryAttack = id => ["strike","blast","beam","ultimate"].includes(id);
  function supportCost(s,pilot,ally) {
    const link = root.SagaBonds?.relationship(s,pilot,ally) || {wins:0,rank:"New pairing",trusted:false};
    return {...link, coordination:perpetual(pilot) || link.trusted ? 0 : 1};
  }
  function partnerWeapons(s,partner,ally,target) {
    const link=supportCost(s,partner,ally);
    // A reserve order is independent of a normal activation, including after
    // the partner has acted. Real movement, kit restrictions and range stay in effect.
    const observer={...s,active:partner.id,units:s.units.map(u=>u===partner?{...u,ap:1}:u)};
    return moves(observer).filter(m=>(m.id==="strike"||m.id==="blast") && m.enabled && m.targets.includes(target.cell)).flatMap(m=>{
      const cost=m.cost+link.coordination;
      if(partner.ki<cost || partner.hp<=triBeamCost(partner,m))return [];
      const weapon={id:"supportshot",kind:"reaction",style:m.id,name:m.name,range:m.range,
        strength:Math.max(1,Math.round(m.strength*.55)),cost};
      return [{key:partner.id+"/"+m.id,partner:partner.id,name:partner.name,resource:partner.kit.resource||"Ki",
        technique:m.name,weapon,range:m.range,cost,techniqueCost:m.cost,coordination:link.coordination,bond:link.rank,
        hpCost:triBeamCost(partner,weapon)}];
    });
  }
  function supportChoices(s,moveId,cellId) {
    if(!canSupport(s)||s.reactionPending||!ordinaryAttack(moveId))return [];
    const attacker=unit(s,s.active),target=at(s,cellId);
    const lead=moves(s).find(m=>m.id===moveId);
    if(!fieldReady(s,attacker)||!fieldReady(s,target)||target.team===attacker.team||!lead?.enabled||!lead.targets.includes(cellId))return [];
    return living(s,attacker.team).filter(p=>fieldReady(s,p)&&p!==attacker&&p.supportRound!==s.round&&distance(p.cell,attacker.cell)===1)
      .flatMap(p=>partnerWeapons(s,p,attacker,target));
  }
  function supportRisk(s,pilot,target,weapon) {
    const o=odds(s,pilot,weapon,target),normal=projected(s,pilot,weapon,target);
    return {accuracy:o.accuracy,critical:normal?o.critical:0,damage:normal,
      criticalDamage:normal&&o.critical?projected(s,pilot,weapon,target,o.factor):normal,
      absorbed:restoredEnergy(s,pilot,weapon,target),note:!normal?noDamage(s,pilot,target,weapon,"No damage."):null};
  }
  function supportAttackOptions(s,moveId,cellId) {
    const choices=supportChoices(s,moveId,cellId);
    if(!choices.length)return [];
    const target=at(s,cellId),lead=moves(s).find(m=>m.id===moveId),attacker=unit(s,s.active);
    // Preview a normal lead hit on an isolated, non-random battle. The real
    // opponent can also evade, take a critical or fall before support fires.
    const projectedState=structuredClone(s),dice=projectedState.rolls;
    delete projectedState.rolls;
    const projectedTarget=unit(projectedState,target.id);
    attack(projectedState,unit(projectedState,attacker.id),projectedTarget,lead,[]);
    if(dice)projectedState.rolls=dice;
    return choices.map(c=>{
      const pilot=unit(s,c.partner),onMiss=supportRisk(s,pilot,target,c.weapon);
      const inRange=distance(pilot.cell,projectedTarget.cell)<=c.range;
      const onHit=projectedTarget.hp && projectedState.phase==="player" && inRange
        ? supportRisk(projectedState,unit(projectedState,pilot.id),projectedTarget,c.weapon) : null;
      const {weapon,...publicChoice}=c;
      const holdReason=!projectedTarget.hp ? "The opening hit defeats the target." : !inRange
        ? "The opening hit moves the target out of range." : "The opening action completes the operation.";
      return {...publicChoice,onHit,onMiss,...(!onHit?{holdReason}:{})};
    });
  }
  function coverChoices(s,ward,t) {
    if(!canSupport(s)||!fieldReady(s,ward)||t.damage<=0||t.targets==null||!t.targets.includes(ward.cell))return [];
    return living(s,ward.team).filter(p=>fieldReady(s,p) && p!==ward && p.supportRound!==s.round && distance(ward.cell,p.cell)===1 &&
      !t.targets.includes(p.cell)).flatMap(p=>{
      const link=supportCost(s,p,ward);
      if(p.ki<link.coordination)return [];
      // The interception takes place on the protected fighter's terrain.
      const risk=incomingReaction(s,{...p,cell:ward.cell},t,"intercept");
      return [{id:p.id,name:p.name,hp:p.hp,ki:p.ki,cost:link.coordination,bond:link.rank,resource:p.kit.resource||"Ki",
        accuracy:risk.accuracy,critical:risk.critical,normal:risk.normal,criticalDamage:risk.criticalDamage,absorption:risk.absorption}];
    });
  }
  function commitSupport(s,u,cost) {
    u.supportRound=s.round;
    u.ki-=cost;
  }
  function reactionRows(s) {
    const threats = intent(s).threats.filter(
      (t) => t.damage > 0 && unit(s, t.actor)?.hp > 0,
    );
    return living(s, "hero").filter(v=>fieldReady(s,v)).flatMap((v) => {
      const aimed = threats.filter((t) => t.targets.includes(v.cell));
      if (!aimed.length) return [];
      const row = {
        id: v.id,
        name: v.name,
        hp: v.hp,
        ki: v.ki,
        cell: v.cell,
        token: s.reactionToken,
        preferred: s.reactionConfig.defaults[v.id] || "brace",
        threats: [],
      };
      for (const t of aimed) {
        const foe = unit(s, t.actor),
          gap = distance(v.cell, foe.cell),
          weapon = counterWeapon(s, v, foe);
        const reason =
          v.ki < weapon.cost
            ? "Requires 1 energy."
            : gap > weapon.range
              ? "Attacker beyond 4 hexes."
              : "";
        const returnOdds = odds(s, v, weapon, foe);
        const normal = projected(s, v, weapon, foe),
          critical = projected(s, v, weapon, foe, returnOdds.factor);
        row.threats.push({
          actor: foe.id,
          attackerName: foe.name,
          name: t.name,
          range: gap,
          brace: incomingReaction(s, v, t, "brace"),
          evade: incomingReaction(s, v, t, "evade"),
          covers: coverChoices(s,v,t),
          counter: {
            ...incomingReaction(s, v, t, "counter"),
            enabled: !reason,
            reason,
            returnFire: {
              name: weapon.name,
              cost: weapon.cost,
              range: weapon.range,
              ...returnOdds,
              normal,
              criticalDamage: returnOdds.critical ? critical : normal,
              absorption: restoredEnergy(s, v, weapon, foe),
            },
          },
        });
      }
      return [row];
    });
  }
  function reactionOptions(s) {
    return s?.reactionPending ? reactionRows(s) : [];
  }
  function autoChoice(row) {
    if (row.preferred !== "counter") return { type: row.preferred };
    const valid = row.threats
      .filter((t) => t.counter.enabled)
      .sort((a, b) => a.range - b.range);
    return valid.length
      ? { type: "counter", against: valid[0].actor }
      : { type: "brace" };
  }
  function readOrders(rows, choices) {
    if (
      !choices ||
      typeof choices !== "object" ||
      Array.isArray(choices) ||
      Object.keys(choices).length !== rows.length
    )
      return null;
    const plan = new Map(), reservists = new Set();
    for (const row of rows) {
      if (!Object.hasOwn(choices, row.id)) return null;
      const raw = choices[row.id],
        choice = typeof raw === "string" ? { type: raw } : raw;
      if (!choice || (!reactions.includes(choice.type) && choice.type!=="intercept")) return null;
      if (choice.type==="intercept") {
        const threats=row.threats.filter(t=>t.actor===choice.against && (!choice.technique || choice.technique===t.name));
        if (threats.length!==1 || !threats[0].covers.some(p=>p.id===choice.ally) || reservists.has(choice.ally))return null;
        reservists.add(choice.ally);
        plan.set(row.id,{type:"intercept",against:choice.against,technique:threats[0].name,ally:choice.ally});
        continue;
      }
      if (choice.type === "counter") {
        const options = row.threats.filter((t) => t.counter.enabled);
        const who =
          choice.against ?? (options.length === 1 ? options[0].actor : null);
        if (!who || !options.some((t) => t.actor === who)) return null;
        plan.set(row.id, { type: "counter", against: who });
      } else plan.set(row.id, { type: choice.type });
    }
    return plan;
  }
  function resolveReactions(s, orders, { auto = false } = {}) {
    const fail = (message) => ({ ok: false, message, events: [] });
    if (!s?.reactionPending || s.phase !== "player")
      return fail("No enemy phase awaits orders.");
    if (!orders || orders.token !== s.reactionToken)
      return fail("The reaction checkpoint has changed.");
    const rows = reactionRows(s);
    const choices =
      orders.choices == null && auto
        ? Object.fromEntries(rows.map((r) => [r.id, autoChoice(r)]))
        : orders.choices;
    const plan = readOrders(rows, choices);
    if (!plan)
      return fail("Choose one legal response for every threatened fighter.");
    // Validate the complete plan before consuming the checkpoint, energy or RNG.
    if (orders.choices != null)
      for (const [id, choice] of plan)
        s.reactionConfig.defaults[id] = choice.type==="intercept"?"brace":choice.type;
    if (auto) s.reactionConfig.mode = "auto";
    s.reactionPending = false;
    delete s.reactionToken;
    const events = [];
    round(s, events, plan);
    s.log.push(...events.map((e) => e.text));
    if (s.log.length > 140) s.log.splice(0, s.log.length - 140);
    return { ok: true, message: "Enemy phase resolved.", events };
  }
  function strikeForecast(s, t, events, plan, spent) {
    const foe = unit(s, t.actor);
    if(t.pattern==="prison"){
      event(events,"guard",foe.id,foe.cell,foe.cell,"Zabuza holds the Water Prison.");
      return;
    }
    if (t.pattern === "body-exchange") {
      const goku = unit(s,"goku");
      if (goku?.hp && t.targets.includes(goku.cell)) exchangeBodies(s,events);
      else event(events,"miss",foe.id,foe.cell,t.center,"Ginyu’s Body Change beam passes through the empty hex.");
      return;
    }
    const vitalityCost = triBeamCost(foe,t);
    if (vitalityCost && foe.hp <= vitalityCost) {
      event(events,"pass",foe.id,foe.cell,foe.cell,foe.name+" is too exhausted to fire "+t.name+".");
      return;
    }
    payTriBeamCost(s,foe,t,events);
    if(s.lore && t.advance){
      const stride=loreStride(s,foe),old=foe.cell;
      const legal=s.cells.filter(c=>!at(s,c.id)&&c.special!=="exit"&&distance(old,c.id)<=stride&&distance(c.id,t.center)<distance(old,t.center));
      legal.sort((a,b)=>distance(a.id,t.center)-distance(b.id,t.center)||distance(old,a.id)-distance(old,b.id));
      foe.pursuedRound=s.round;
      if(legal.length){foe.cell=legal[0].id;event(events,"move",foe.id,old,foe.cell,foe.name+" closes the distance.");}
      return;
    }
    if(s.lore && t.energyGain){
      const gain=Math.min(foe.maxKi-foe.ki,t.energyGain);
      foe.ki+=gain;
      event(events,"charge",foe.id,foe.cell,foe.cell,foe.name+" gathers "+gain+" "+(foe.kit.resource||"Ki")+".",gain);
      return;
    }
    if(s.lore && t.energyCost)foe.ki=Math.max(0,foe.ki-t.energyCost);
    if (t.heal) {
      const v = unit(s, t.recipient);
      if (!v?.hp) return;
      const amount = Math.min(t.heal, v.maxHp - v.hp);
      v.hp += amount;
      event(
        events,
        "heal",
        foe.id,
        foe.cell,
        v.cell,
        foe.name + " restores " + amount + " HP to " + v.name + ".",
        amount,
      );
      return;
    }
    event(
      events,
      t.pattern === "line" ? "beam" : "blast",
      foe.id,
      foe.cell,
      t.center,
      foe.name + " uses " + t.name + ".",
    );
    let hits = 0;
    for (const original of living(s, "hero")) {
      if (!fieldReady(s,original) || !t.targets.includes(original.cell)) continue;
      const choice = plan?.get(original.id);
      const cover=choice?.type==="intercept" && choice.against===t.actor && choice.technique===t.name
        ? coverChoices(s,original,t).find(c=>c.id===choice.ally) : null;
      const v=cover?unit(s,cover.id):original;
      if(cover){
        commitSupport(s,v,cover.cost);
        event(events,"objective",v.id,v.cell,original.cell,v.name+" intercepts "+t.name+" for "+original.name+".");
        Object.assign(events.at(-1),{supportOrder:"defend",protected:original.id,against:t.actor,cost:cover.cost});
      }
      const reply=choice?incomingReaction(s,cover?{...v,cell:original.cell}:v,t,cover?"intercept":choice.type==="intercept"?"brace":choice.type):null;
      const roll = reply
        ? root.SagaRolls.resolve(s, reply)
        : rolled(s, foe, threatMove(s,foe,t), v);
      hits++;
      if (!roll.landed) {
        event(
          events,
          "miss",
          v.id,
          foe.cell,
          v.cell,
          v.name + " evades " + t.name + ".",
        );
        Object.assign(events.at(-1), { targetId: v.id, evaded: true });
        continue;
      }
      const damage = Math.min(
        v.hp,
        Math.round(
          (reply?.base ?? incomingBase(s,v,t)) * roll.multiplier,
        ),
      );
      v.hp -= damage;
      s.stats.taken += damage;
      spirit(s, 8);
      event(
        events,
        "hit",
        v.id,
        foe.cell,
        v.cell,
        damage ? (roll.critical ? "Critical! " : "") +
          v.name +
          " takes " +
          damage +
          " damage." : noDamage(s,foe,v,threatMove(s,foe,t),"The attack deals no damage."),
        damage,
      );
      if (roll.critical) events.at(-1).critical = true;
      const actualMove=threatMove(s,foe,t);
      pinWithTriBeam(s,foe,v,actualMove,events);
      tailOpening(s,foe,v,actualMove,events);
      applyPalms(s,foe,v,isContact(foe,actualMove),restoredEnergy(s,foe,actualMove,v),events);
      if (!v.hp)
        event(events, "ko", v.id, v.cell, v.cell, v.name + " is down.");
    }
    // All recipients of the attack take their incoming rolls before any return
    // fire. An ally who drops the attacker saves later defenders their energy.
    if (plan) {
      for (const v of living(s, "hero")) {
        if (s.phase !== "player" || !foe.hp) break;
        const choice = plan.get(v.id);
        if (
          choice?.type !== "counter" ||
          choice.against !== foe.id ||
          !t.targets.includes(v.cell) ||
          spent.has(v.id)
        )
          continue;
        const weapon = counterWeapon(s, v, foe);
        if (v.ki < weapon.cost || distance(v.cell, foe.cell) > weapon.range)
          continue;
        spent.add(v.id);
        v.ki -= weapon.cost;
        event(
          events,
          "objective",
          v.id,
          v.cell,
          foe.cell,
          v.name + " returns fire.",
        );
        attack(s, v, foe, weapon, events);
      }
    }
    if (!hits)
      event(events, "miss", foe.id, foe.cell, t.center, "The attack misses.");
  }
  function advance(s, u, events, longJump) {
    const closest = living(s, "hero").filter(u=>!hiddenShuriken(s,u)).sort(
      (a, b) => distance(u.cell, a.cell) - distance(u.cell, b.cell),
    )[0];
    const old = u.cell,
      gap = distance(old, closest.cell);
    const spots = s.cells.filter(
      (c) =>
        !at(s, c.id) &&
        c.special !== "exit" &&
        (longJump
          ? distance(c.id, closest.cell) === 2
          : distance(c.id, old) === 1 && distance(c.id, closest.cell) < gap),
    );
    if (spots.length && (longJump || gap > 1)) {
      u.cell = spots[(s.round + s.chapter + gap) % spots.length].id;
      event(
        events,
        "move",
        u.id,
        old,
        u.cell,
        u.name + (longJump ? " vanishes and reappears." : " closes in."),
      );
    }
  }
  function round(s, events, plan = null) {
    if (s.versus) {
      root.SagaVersus.endSide(s, events);
      return;
    }
    if(s.operation && !plan)root.SagaOperations.startEnemy(s);
    if (
      !plan &&
      s.sortie &&
      s.reactionConfig &&
      s.reactionConfig.mode !== "off"
    ) {
      const rows = reactionRows(s);
      if (rows.length && s.reactionConfig.mode === "ask") {
        s.reactionPending = true;
        s.reactionToken = [
          s.rolls.seed,
          s.round,
          s.stats.actions,
          s.rolls.count,
        ].join("/");
        event(
          events,
          "reaction",
          s.active,
          unit(s, s.active).cell,
          unit(s, s.active).cell,
          "Enemy phase · choose defender responses.",
        );
        return;
      }
      if (rows.length)
        plan = new Map(rows.map((row) => [row.id, autoChoice(row)]));
    }
    const b = leader(s);
    event(events, "round", b.id, b.cell, b.cell, "Enemy phase.");
    if (plan) {
      for (const [id, choice] of plan) {
        const defender = unit(s, id);
        const action = {
          brace: " braces.",
          evade: " prepares to evade.",
          counter: " prepares to counter.",
          intercept: " calls for Support Defend.",
        }[choice.type];
        event(
          events,
          "reaction",
          id,
          defender.cell,
          defender.cell,
          defender.name + action,
        );
        events.at(-1).choice = choice.type;
      }
    }
    const spent = plan ? new Set() : null;
    for (const t of intent(s).threats) {
      if (unit(s, t.actor)?.hp > 0) strikeForecast(s, t, events, plan, spent);
      if (s.phase !== "player") return;
    }
    for (const u of living(s, "hero")) {
      if (u.form && u.hp > 1 && u.kit.strain !== 0) {
        const n = Math.min(u.kit.strain ?? 5, u.hp - 1);
        u.hp -= n;
        event(
          events,
          "hit",
          u.id,
          u.cell,
          u.cell,
          u.form + " strain costs " + n + " HP.",
          n,
        );
      }
    }
    const alive = living(s, "hero");
    if(s.buu){root.SagaBuuDirector.observe(s,events,finish,true);if(s.phase!=="player")return;}
    if(s.wavesDirector){
      const failure=root.SagaWavesDirector.loss(s);
      if(failure){finish(s,"lost",events,failure);return;}
    }
    if(s.operation && root.SagaOperations.endEnemy(s,events,finish))return;
    if(s.lore?.fieldCare){
      const care=s.lore.fieldCare;
      if(!unit(s,"dende").hp){finish(s,"lost",events,"Dende fell before the defenders could recover.");return;}
      if(care.healed>=care.required && s.round>=care.through){
        finish(s,"won",events,"The defenders recover. Frieza abandons his third form.");return;
      }
    }
    const requiredDown =
      s.rule === "grapple" &&
      (!unit(s, s.roles.restrainer).hp || !unit(s, s.roles.finisher).hp);
    const awakeningLost =
      s.rule === "awakening" &&
      s.form !== awakeningForm(s) &&
      !alive.some((hero) => hero.kit.transform === awakeningForm(s));
    const finalLost =
      s.rule === "laststand" &&
      (!unit(s, s.roles.disruptor).hp || !unit(s, s.roles.finisher).hp);
    const chargeLost =
      s.rule === "spiritbomb" && !alive.some((hero) => hero.id === "goku");
    if (
      !alive.length ||
      requiredDown ||
      awakeningLost ||
      chargeLost ||
      finalLost
    ) {
      finish(
        s,
        "lost",
        events,
        finalLost
          ? "Both partners must survive the final beam struggle."
          : chargeLost
            ? "Goku fell before he could release the Spirit Bomb."
            : awakeningLost
              ? s.mission.awakeningForm
                ? "The fighter fell before the awakening."
                : "Goku fell before he could awaken."
              : requiredDown
                ? "Both partners must survive the grapple."
                : "Your team is down.",
      );
      return;
    }
    if (s.round >= s.maxRounds) {
      if (s.rule === "hold") {
        finish(
          s,
          "won",
          events,
          "The squad held the line for three enemy phases.",
        );
        return;
      }
      const fraction = (team) => {
        const party = s.units.filter((u) => u.team === team);
        return (
          party.reduce((n, u) => n + u.hp, 0) /
          party.reduce((n, u) => n + u.maxHp, 0)
        );
      };
      const win =
        s.rule === "tournament" && fraction("hero") > fraction("enemy");
      finish(
        s,
        win ? "won" : "lost",
        events,
        win ? "Time! Your team wins the judges’ decision." : "Time ran out.",
      );
      return;
    }
    if (s.rule === "regenerate" && !s.touched) {
      const n = Math.min(13, b.maxHp - b.hp);
      b.hp += n;
      if (n)
        event(
          events,
          "heal",
          b.id,
          b.cell,
          b.cell,
          b.name + " regains " + n + " HP.",
          n,
        );
    }
    if (s.rule === "giant" && !s.giant && b.hp <= b.maxHp * 0.65) {
      s.giant = true;
      event(
        events,
        "transform",
        b.id,
        b.cell,
        b.cell,
        b.name + " unleashes Giant Form!",
      );
    }
    for (const foe of living(s, "enemy")) {
      if(foe.pursuedRound===s.round)continue;
      if ((foe.leader && (s.broken || s.held)) || foe.blindRound === s.round)
        continue;
      if (
        foe.leader
          ? s.rule === "rush" || s.rule === "ambush" || s.round % 2 === 0
          : foe.role === "striker" || s.round % 3 === 0
      )
        advance(s, foe, events, foe.leader && s.rule === "ambush");
    }
    s.round++;
    s.touched = false;
    s.held = false;
    s.broken = false;
    s.exposed = false;
    for (const u of alive) {
      u.ap = u.maxAp;
      u.guard = false;
      if (s.sortie) {
        u.moved = false;
        u.moveLocked = false;
      }
    }
    s.active = alive[0].id;
    spirit(s, 12);
    if(s.operation)root.SagaOperations.newRound(s,events,makeUnit,distance);
    refreshForecast(s);
    event(
      events,
      "round",
      s.active,
      alive[0].cell,
      alive[0].cell,
      "Round " + s.round + " · " + alive[0].name + " leads.",
    );
  }
  function select(s, id) {
    const u = unit(s, id);
    if (
      s.phase !== "player" ||
      s.reactionPending ||
      u?.team !== "hero" ||
      !u.hp ||
      !u.ap
    )
      return false;
    s.active = id;
    return true;
  }
  function act(s, id, targetId, options = {}) {
    const m = moves(s).find((v) => v.id === id);
    if (!m?.enabled)
      return {
        ok: false,
        message: m?.reason || "Action unavailable.",
        events: [],
      };
    if (m.requiresTarget && !m.targets.includes(targetId))
      return { ok: false, message: "Choose a highlighted hex.", events: [] };
    const followUp=options?.support ? supportChoices(s,id,targetId).find(c=>c.key===options.support) : null;
    if(options?.support && !followUp)return {ok:false,message:"That partner cannot assist this attack.",events:[]};
    const events = [],
      u = unit(s, s.active),
      v = at(s, targetId),
      here = u.cell;
    u.ap -= m.apCost;
    u.ki -= m.cost;
    payTriBeamCost(s,u,m,events);
    s.stats.actions++;
    if(s.wavesDirector&&m.directorNote)root.SagaWavesDirector.act(s,u,m,v,events,finish);
    if(m.buuOrder)root.SagaBuuDirector.act(s,u,m,v,events,finish);
    if(m.branchOrder)root.SagaBranch.act(s,u,m,events,finish);
    if (id === "end") {
      u.ap = 0;
      event(events, "pass", u.id, here, here, u.name + " passes.");
    }
    if (id === "move") {
      u.cell = targetId;
      if (s.sortie) u.moved = true;
      spirit(s, 5);
      if (trail(s)) u.trailUsed = true;
      event(events, "move", u.id, here, targetId, u.name + " moves.");
      collect(s, u, events);
    }
    if (id === "charge" || id === "guard") {
      const amount = Math.min(
        u.maxKi - u.ki,
        id === "guard" ? 1 : focusGain(s,u),
      );
      u.ki += amount;
      if (
        id === "charge" &&
        s.rule === "spiritbomb" &&
        u.id === "goku" &&
        s.bombCharges < 3
      ) {
        s.bombCharges++;
        event(
          events,
          "objective",
          u.id,
          here,
          here,
          "Spirit Bomb charge " + s.bombCharges + "/3.",
        );
      }
      spirit(s, id === "guard" ? 16 : 14);
      if (id === "guard") u.guard = true;
      event(
        events,
        id,
        u.id,
        here,
        here,
        u.name +
          (id === "guard" ? " guards" : " focuses") +
          " (+" +
          amount +
          " " +
          (u.kit.resource || "Ki") +
          ").",
        amount,
      );
    }
    if (id === "transform") {
      const previousSprite=u.lore?.sprite||u.sprite;
      s.form = u.form = u.kit.transform;
      s.rage = 0;
      if(s.lore && u.loreForm){
        u.maxHp+=u.loreForm.vitalityHP-u.lore.vitalityHP;
        u.maxKi+=u.loreForm.energyMax-u.lore.energyMax;
        u.hp=Math.min(u.hp,u.maxHp);
        u.ki=Math.min(u.ki,u.maxKi);
        u.lore=u.loreForm;
      }
      u.ki = Math.min(u.maxKi, u.ki + 3);
      event(
        events,
        id,
        u.id,
        here,
        here,
        u.name + " unleashes " + u.form + "!",
      );
      const sprite = root.SagaLore?.formSprite?.(u) || u.kit.transformSprite || u.lore?.sprite ||
        (u.id==="goku" && u.form==="Kaio-ken" ? "kaioken" :
         u.id==="goku" && u.form==="Super Saiyan" ? "ssjgoku" : u.sprite);
      Object.assign(events.at(-1),{technique:u.form,targetId:u.id,
        formChange:{fighterId:u.fighterId||u.id,fromSprite:previousSprite,sprite,name:u.name,form:u.form,hp:u.hp,maxHp:u.maxHp}});
    }
    if (id === "grapple") {
      s.held = true;
      const fin = unit(s, s.roles.finisher);
      if (!s.sortie) fin.ap = Math.max(1, fin.ap);
      fin.ki = Math.max(3, fin.ki);
      event(
        events,
        "strike",
        u.id,
        here,
        v.cell,
        u.name + " restrains " + v.name + ". " + fin.name + " is ready!",
      );
    }
    if (id === "openingshot") {
      s.openThrough = s.round + 1;
      s.broken = true;
      event(events, "blast", u.id, u.cell, v.cell, "Vegeta uses Opening Shot.");
      Object.assign(events.at(-1), { technique: m.name, targetId: v.id });
      event(
        events,
        "objective",
        u.id,
        u.cell,
        v.cell,
        "The firing window is open through round " + s.openThrough + ".",
      );
    }
    if (id === "support") support(s, u, v, events);
    if (m.kind === "team") teamAttack(s, u, v, m, events);
    else if (m.kind === "solo") soloAttack(s, u, v, m, events);
    else if (m.strength&&!m.buuOrder) attack(s, u, v, m, events);
    if(followUp && s.phase==="player" && v.hp){
      const partner=unit(s,followUp.partner);
      if(partner?.hp && partner.supportRound!==s.round && partner.ki>=followUp.cost && distance(partner.cell,v.cell)<=followUp.range){
        commitSupport(s,partner,followUp.cost);
        payTriBeamCost(s,partner,followUp.weapon,events);
        event(events,"objective",partner.id,partner.cell,v.cell,partner.name+" follows with "+followUp.technique+".");
        Object.assign(events.at(-1),{supportOrder:"attack",lead:u.id,technique:followUp.technique,cost:followUp.cost});
        attack(s,partner,v,followUp.weapon,events);
      }
    }
    if(s.buu)root.SagaBuuDirector.observe(s,events,finish);
    if (s.phase === "player" && u.ap <= 0) {
      const next = living(s, "hero").find((f) => f.ap > 0);
      if (next) s.active = next.id;
      else round(s, events);
    }
    s.log.push(...events.map((e) => e.text));
    if (s.log.length > 140) s.log.splice(0, s.log.length - 140);
    return { ok: true, message: events[0]?.text || "", events };
  }
  root.DBEngine = {
    create,
    createExhibition,
    createOperation,
    sortie,
    applyLore,
    loreComparison,
    registerPack,
    fighters,
    roster,
    moves,
    preview,
    absorption,
    linkImpact,
    soloImpact,
    combatOdds,
    poleStep,
    threatOdds,
    deploy,
    pairTechnique,
    act,
    configureReactions,
    reactionOptions,
    supportAttackOptions,
    resolveReactions,
    intent,
    objective,
    select,
    distance,
    lessons,
    get chapters() {
      return chapters();
    },
  };
})();
