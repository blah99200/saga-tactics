/* Local scenario documents contain roster IDs, terrain, positions and rules. */
window.SagaLab = (() => {
  "use strict";
  const format = "saga-tactics/scenario",
    version = 1;
  const themes = [
    { id: "dock", name: "South City dry dock", source: 0 },
    { id: "harbor", name: "East Blue harbor", source: 1 },
    { id: "bridge", name: "Land of Waves bridge", source: 6 },
    { id: "ravine", name: "Gero’s ravine", source: 5 },
  ];
  const terrain = { ".": "Open ground", "^": "Ridge", "~": "Water" };
  const goalTitles = {
    clear: "Defeat all waves",
    relays: "Synchronize two relays",
    rescue: "Escort a passenger",
  };
  const defaults = {
    squad: [
      ["luffy", "1,3"],
      ["zoro", "2,5"],
      ["sakura", "1,1"],
    ],
    opposition: [
      ["arlong", "8,2"],
      ["haku", "8,5"],
      ["raidgunner", "10,4"],
    ],
    reserves: [
      ["kuro", "10,2"],
      ["iceimage", "10,6"],
    ],
    objectives: ["4,2", "7,5"],
  };
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const sizes = [[12,8],[16,10],[18,12],[20,14]];
  function resize(raw,width,height) {
    if(!sizes.some(([w,h])=>w===width&&h===height))throw Error("Choose a supported board size.");
    const d=clone(raw),old=raw.map,w=old[0].length,h=old.length;
    d.map=Array.from({length:height},(_,r)=>Array.from({length:width},(_,q)=>old[Math.round(r*(h-1)/(height-1))][Math.round(q*(w-1)/(width-1))]).join(""));
    const mapped=new Map(),used=new Set();
    function translate(id){
      if(mapped.has(id))return mapped.get(id);
      const [q,r]=id.split(",").map(Number),x=q*(width-1)/(w-1),y=r*(height-1)/(h-1);
      let best,score=Infinity;
      for(let b=0;b<height;b++)for(let a=0;a<width;a++){
        const cell=a+","+b,delta=(a-x)**2+(b-y)**2;
        if(!used.has(cell)&&delta<score){best=cell;score=delta;}
      }
      mapped.set(id,best);used.add(best);return best;
    }
    for(const group of [d.squad,d.opposition,d.reserves])for(const member of group)member[1]=translate(member[1]);
    d.objectives=d.objectives.map(translate);
    return d;
  }
  const stamp = (cell) => {
    const [q, r] = cell.split(",").map(Number);
    return String.fromCharCode(65 + q) + (r + 1);
  };
  function create() {
    return {
      type: format,
      version,
      title: "Three Shores Scramble",
      theme: "harbor",
      seed: 413,
      rounds: 12,
      goal: "relays",
      arrival: 3,
      map: [...SAGA_CHRONICLE[1].map],
      squad: clone(defaults.squad),
      opposition: clone(defaults.opposition.slice(0, 2)),
      reserves: clone(defaults.reserves.slice(0, 1)),
      objectives: [...defaults.objectives],
    };
  }
  function normalize(raw) {
    if (!raw || raw.type !== format || raw.version !== version)
      throw Error("This file does not contain a Saga Tactics scenario.");
    const integer = (v, min, max, label) => {
      if (!Number.isSafeInteger(v) || v < min || v > max)
        throw Error(label + " must be between " + min + " and " + max + ".");
      return v;
    };
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!title || title.length > 58)
      throw Error("Give the scenario a name of 1 to 58 characters.");
    if (
      !themes.some((t) => t.id === raw.theme) ||
      !Object.hasOwn(goalTitles, raw.goal)
    )
      throw Error("Unknown battlefield or victory condition.");
    const w=raw.map?.[0]?.length,h=raw.map?.length;
    if (!Array.isArray(raw.map)||!sizes.some(([width,height])=>w===width&&h===height)||
        raw.map.some(row=>typeof row!=="string"||row.length!==w||!/^[.~^]+$/.test(row)))throw Error("Choose a supported board size and valid terrain.");
    function validCell(id){
      if(typeof id!=="string"||!/^\d{1,2},\d{1,2}$/.test(id))return false;
      const [q,r]=id.split(",").map(Number);return id===q+","+r&&q<w&&r<h;
    }
    const roster = new Set(DBEngine.fighters().map((u) => u.id));
    function group(name, low, high) {
      const list = raw[name];
      if (!Array.isArray(list) || list.length < low || list.length > high)
        throw Error("Check the number of fighters in " + name + ".");
      return list.map((row) => {
        if (
          !Array.isArray(row) ||
          row.length !== 2 ||
          !roster.has(row[0]) ||
          !validCell(row[1])
        )
          throw Error("A fighter or starting hex is unknown.");
        return [row[0], row[1]];
      });
    }
    const squad = group("squad", 2, 3),
      opposition = group("opposition", 1, 3),
      reserves = group("reserves", 0, 2);
    const unique = (items, label) => {
      if (new Set(items).size !== items.length) throw Error(label);
    };
    unique(
      squad.map((row) => row[0]),
      "Each squad member must be a different fighter.",
    );
    unique(
      [...squad, ...opposition].map((row) => row[1]),
      "The opening fighters need distinct deployment hexes.",
    );
    unique(
      reserves.map((row) => row[1]),
      "Reinforcements need different landing hexes.",
    );
    if (
      !Array.isArray(raw.objectives) ||
      raw.objectives.length !== 2 ||
      !raw.objectives.every(validCell) ||
      raw.objectives[0] === raw.objectives[1]
    )
      throw Error("Choose two different objective hexes.");
    const rounds = integer(raw.rounds, 4, 30, "Round limit");
    return {
      type: format,
      version,
      title,
      theme: raw.theme,
      seed: integer(raw.seed, 0, 4294967295, "Seed"),
      rounds,
      arrival: integer(raw.arrival, 2, rounds, "Arrival round"),
      goal: raw.goal,
      map: [...raw.map],
      squad,
      opposition,
      reserves,
      objectives: [...raw.objectives],
    };
  }
  function operation(raw) {
    const d = normalize(raw),
      base = SAGA_CHRONICLE[themes.find((t) => t.id === d.theme).source];
    const enemy = ([fighter, cell]) => ({
      fighter,
      cell,
      role: DBEngine.fighters().find((f) => f.id === fighter)?.kit?.medic
        ? "medic"
        : "gunner",
    });
    const waves = [
      { name: "Opposing squad", enemies: d.opposition.map(enemy) },
    ];
    if (d.reserves.length)
      waves.push({
        name: "Reinforcements",
        arrivalRound: d.arrival,
        enemies: d.reserves.map(enemy),
      });
    const [a, b] = d.objectives;
    const goal =
      d.goal === "relays"
        ? {
            type: "relays",
            relays: [
              { cell: a, label: "Relay A" },
              { cell: b, label: "Relay B" },
            ],
          }
        : d.goal === "rescue"
          ? {
              type: "rescue",
              passenger: {
                cell: a,
                label: "the field engineer",
                sprite: "bulma",
              },
              extraction: { cell: b, label: "Extraction gate" },
            }
          : { type: "clear" };
    return {
      id: "local-scenario",
      title: d.title,
      location: themes.find((t) => t.id === d.theme).name,
      arena: base.arena,
      field: base.field,
      width:d.map[0].length,height:d.map.length,
      limit: d.rounds,
      map: d.map,
      heroes: d.squad.map(([fighter, cell]) => ({ fighter, cell })),
      waves,
      goal,
    };
  }
  function launch(raw, profile) {
    const design = normalize(raw),
      defaults = {};
    for (const [id] of design.squad)
      if (profile.defenseDefaults?.[id])
        defaults[id] = profile.defenseDefaults[id];
    const s = DBEngine.createOperation(operation(design), {
      simulation: true,
      seed: design.seed,
      reactions: profile.defenseMode || "ask",
      defaults,
    });
    s.labDesign = design;
    return s;
  }
  function download(raw) {
    const d = normalize(raw),
      url = URL.createObjectURL(
        new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
      );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      (d.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") ||
        "scenario") + ".saga.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function file(text) {
    if (typeof text !== "string" || text.length > 20000)
      throw Error("Choose a scenario file smaller than 20 KB.");
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw Error("Choose a valid scenario JSON file.");
    }
    return normalize(parsed);
  }
  return {
    create,
    normalize,
    operation,
    launch,
    download,
    file,
    themes,
    terrain,
    goalTitles,
    defaults,
    resize,sizes,
    stamp,
  };
})();
