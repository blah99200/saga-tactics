/* Each side story owns its chapters and checkpoint. Battles share the normal engine. */
window.SagaRoutes = (() => {
  const routes = new Map();
  function register(route) {
    if (
      !route.key ||
      routes.has(route.key) ||
      !Array.isArray(route.stages) ||
      !route.stages.length
    )
      return false;
    routes.set(route.key, route);
    return true;
  }
  register({
    key: "voyage",
    id: "east-blue",
    title: "Straw Hat Voyage",
    region: "East Blue",
    chapter: "Port",
    log: "Captain’s log",
    levels: "Ports of call",
    entry: "Set sail",
    finish: "A flag over East Blue",
    retry: "Regroup the crew",
    team: "YOUR CREW",
    blurb: "Gather the crew on a journey from Orange Town to Arlong Park.",
    banner: "crew.webp",
    stages: SAGA_VOYAGE,
    storage: "voyageClears",
    slot: "voyageBattle",
  });
  if (window.SAGA_WAVES)
    register({
      key: "waves",
      id: "land-of-waves",
      title: "Land of Waves",
      region: "Land of Waves",
      chapter: "Mission",
      log: "Mission log",
      levels: "Team 7 assignments",
      entry: "Accept mission",
      finish: "The Great Naruto Bridge",
      retry: "Regroup Team 7",
      team: "MISSION SQUAD",
      blurb: "Escort the bridge builder through the mist with Team 7.",
      banner: "waves.webp",
      stages: SAGA_WAVES,
      storage: "wavesClears",
      slot: "wavesBattle",
    });
  function of(state) {
    return routes.get(
      state?.routeKey || (state?.voyageIndex != null ? "voyage" : ""),
    );
  }
  const index = (state) => state?.routeIndex ?? state?.voyageIndex;
  const available = (r, i, p) =>
    Number.isInteger(i) &&
    !!r?.stages[i] &&
    (r.available ? r.available(i,p) : r.openSelection === true || i === 0 || !!p[r.storage]?.[i - 1] || !!p[r.storage]?.[i]);
  function checkpoint(s, p) {
    const r = of(s);
    if (!r) return false;
    p[r.slot] = s;
    if (s.phase === "won") {
      const i = index(s);
      p[r.storage] ??= {};
      p[r.storage][i] = Math.min(p[r.storage][i] || Infinity, s.round);
    }
    r.afterCheckpoint?.(s,p);
    return true;
  }
  function prepare(key, i, p, retry = false) {
    const r = routes.get(key);
    if (!available(r, i, p)) return null;
    const prior = p[r.slot];
    if (!retry && prior?.phase === "player" && index(prior) === i) return prior;
    const m = r.stages[i];
    if (r.create) return r.create(m, i, p);
    if (key === "trials" && m.layout) {
      const layout=m.layout, map=layout.map;
      const state=DBEngine.createOperation({
        id:m.id,title:m.title,location:m.location,arena:m.arena,field:m.field,
        width:map[0].length,height:map.length,map,limit:12,goal:{type:"clear"},
        heroes:m.heroes.map((fighter,j)=>({fighter,cell:layout.positions[j]})),
        waves:[{name:"Sparring partners",enemies:m.enemyIds.map((fighter,j)=>({fighter,cell:layout.rivals[j],role:layout.enemies[j]}))}],
      },{routeKey:key,routeIndex:i,profile:p});
      state.rage=layout.spirit;
      return state;
    }
    const s = DBEngine.createExhibition({
        heroes: m.heroes,
        enemies: m.enemyIds,
        arena: m.arena,
      });
    Object.assign(s, { routeKey: key, routeIndex: i });
    if (key === "voyage") s.voyageIndex = i;
    Object.assign(s.mission, {
      title: m.title,
      location: m.location,
      field: m.field,
    });
    if(key==="waves")window.SagaWavesDirector?.install(s,m);
    return s;
  }
  return {
    register,
    of,
    index,
    available,
    checkpoint,
    prepare,
    get: (key) => routes.get(key),
    all: () => [...routes.values()],
  };
})();
