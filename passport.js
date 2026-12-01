/* Portable milestone record. Imported values are reconciled with local catalog IDs. */
window.SagaPassport = (() => {
  const type = "saga-tactics/progress",
    version = 1,
    ranks = ["S", "A", "B"];
  const rounds = (n) => Number.isSafeInteger(n) && n >= 1 && n <= 99;
  const safeObject = (value) =>
    value !== null && typeof value === "object" && !Array.isArray(value);
  function encode(profile, routes) {
    const episodes = SAGA_STAGES.filter((s) =>
      safeObject(profile.records?.[s.index]),
    ).map((s) => {
      const r = profile.records[s.index];
      return {
        id: s.id,
        rank: r.rank,
        rounds: r.rounds,
        ...(r.mastered === true ? { mastered: true } : {}),
      };
    });
    const sideStories = [];
    for (const route of routes) {
      route.stages.forEach((s, i) => {
        const n = profile[route.storage]?.[i];
        if (rounds(n))
          sideStories.push({ route: route.id, id: s.id, rounds: n });
      });
    }
    const growth=window.SagaGrowth?.export(profile);
    const bonds=window.SagaBonds?.sanitize(profile,growth);
    return { type, version, episodes, sideStories,...(growth&&Object.keys(growth.pilots).length?{growth}:{}),
      ...(bonds&&Object.keys(bonds.pairs).length?{squadBonds:bonds}:{}) };
  }
  function decode(json, routes) {
    if (typeof json !== "string" || json.length > 128000)
      throw Error("Choose a Saga Tactics progress file smaller than 128 KB.");
    let data;
    try {
      data = JSON.parse(json);
    } catch {
      throw Error("This file does not contain valid JSON.");
    }
    if (
      !safeObject(data) ||
      data.type !== type ||
      data.version !== version ||
      !Array.isArray(data.episodes) ||
      !Array.isArray(data.sideStories)
    )
      throw Error(
        "Choose a Saga Tactics progress file exported from Game options.",
      );
    const records = {},
      side = {},
      byId = new Map(SAGA_STAGES.map((s) => [s.id, s.index]));
    for (const r of data.episodes) {
      if (
        !safeObject(r) ||
        !rounds(r.rounds) ||
        !ranks.includes(r.rank) ||
        typeof r.id !== "string"
      )
        throw Error("The file contains an invalid battle result.");
      const index = byId.get(r.id);
      if (index === undefined) continue;
      const old = records[index];
      records[index] = {
        ...(old?.mastered || r.mastered === true ? { mastered: true } : {}),
        rounds: Math.min(old?.rounds || 99, r.rounds),
        rank:
          old && ranks.indexOf(old.rank) < ranks.indexOf(r.rank)
            ? old.rank
            : r.rank,
      };
    }
    for (const r of data.sideStories) {
      if (
        !safeObject(r) ||
        !rounds(r.rounds) ||
        typeof r.id !== "string" ||
        typeof r.route !== "string"
      )
        throw Error("The file contains an invalid side-story result.");
      const route = routes.find((x) => x.id === r.route);
      if (!route) continue;
      const index = route.stages.findIndex((s) => s.id === r.id);
      if (index < 0) continue;
      (side[route.storage] ??= {})[index] = Math.min(
        side[route.storage][index] || 99,
        r.rounds,
      );
    }
    const growth=window.SagaGrowth?.sanitize(data.growth||{});
    if(growth){
      const recognized=new Set([...Object.keys(records).map(i=>"campaign/"+SAGA_STAGES[i].id),
        ...routes.flatMap(route=>Object.keys(side[route.storage]||{}).map(i=>"route/"+route.id+"/"+route.stages[i].id))]);
      for(const entry of Object.values(growth.pilots))entry.episodes=entry.episodes.filter(key=>recognized.has(key));
    }
    return {
      records,
      side,
      ...(growth?{growth:SagaGrowth.sanitize(growth)}:{}),
      ...(growth&&window.SagaBonds?{squadBonds:SagaBonds.sanitize(data.squadBonds||{},growth)}:{}),
      count:
        Object.keys(records).length +
        Object.values(side).reduce((n, x) => n + Object.keys(x).length, 0),
    };
  }
  function merge(profile, input) {
    profile.records ??= {};
    let added = 0,
      improved = 0;
    for (const [i, r] of Object.entries(input.records)) {
      const old = profile.records[i];
      if (!old) {
        profile.records[i] = { ...r };
        added++;
        continue;
      }
      const rank =
        ranks.indexOf(old.rank) < ranks.indexOf(r.rank) ? old.rank : r.rank;
      const time = Math.min(old.rounds, r.rounds);
      if (
        rank !== old.rank ||
        time !== old.rounds ||
        (r.mastered && !old.mastered)
      ) {
        profile.records[i] = {
          rank,
          rounds: time,
          ...(r.mastered || old.mastered ? { mastered: true } : {}),
        };
        improved++;
      }
    }
    for (const [field, route] of Object.entries(input.side)) {
      const existing = (profile[field] ??= {});
      for (const [i, time] of Object.entries(route)) {
        if (!existing[i]) {
          existing[i] = time;
          added++;
        } else if (time < existing[i]) {
          existing[i] = time;
          improved++;
        }
      }
    }
    if(input.growth&&window.SagaGrowth)profile.growth=SagaGrowth.merge(profile,input.growth);
    if(input.squadBonds&&window.SagaBonds)profile.squadBonds=SagaBonds.merge(profile,input.squadBonds);
    return { added, improved };
  }
  function download(profile, routes) {
    const buffer = new Blob(
        [JSON.stringify(encode(profile, routes), null, 2)],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(buffer);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Saga Tactics - progress.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return { encode, decode, merge, download };
})();
