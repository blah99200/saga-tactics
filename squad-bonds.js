/* A pair has to deploy and win together. Individual service records never create pair receipts. */
(() => {
  "use strict";
  const family = id => window.SagaGrowth?.family(id) || id;
  const pilot = u => family(u.fighterId || u.id);
  const keyFor = (a,b) => [family(a),family(b)].sort().join("~");
  const rank = n => n >= 2 ? "Trusted" : n === 1 ? "Familiar" : "New pairing";
  function sanitize(source, receipts) {
    const data = source?.squadBonds || source;
    const clean = {version:1,pairs:{}};
    if (data?.version !== 1 || !data.pairs || typeof data.pairs !== "object" || !window.SagaGrowth) return clean;
    const eligible = new Map(SagaGrowth.pilots().map(p=>[p.id,new Set(p.episodes)]));
    for (const [raw,keys] of Object.entries(data.pairs)) {
      const pair = raw.split("~");
      if (pair.length !== 2 || pair[0] === pair[1] || raw !== keyFor(...pair) || !Array.isArray(keys)) continue;
      const [a,b] = pair;
      if (!eligible.has(a) || !eligible.has(b)) continue;
      const checked = [...new Set(keys.filter(k=>eligible.get(a).has(k) && eligible.get(b).has(k) &&
        (!receipts || (receipts.pilots?.[a]?.episodes?.includes(k) && receipts.pilots?.[b]?.episodes?.includes(k)))))].sort();
      if (checked.length) clean.pairs[raw] = checked;
    }
    return clean;
  }
  function merge(profile,incoming) {
    const saved = sanitize(profile), other = sanitize(incoming);
    for (const [pair,keys] of Object.entries(other.pairs)) saved.pairs[pair] = [...new Set([...(saved.pairs[pair] || []),...keys])].sort();
    return saved;
  }
  function apply(profile,state) {
    const snapshot = state.growthSnapshot;
    if (state.squadBonds || !Array.isArray(snapshot?.participants) || state.phase !== "player" || state.round !== 1 || state.stats.actions) return;
    const active = new Set(state.units.filter(u=>u.team==="hero").map(pilot));
    const participants = [...new Set(snapshot.participants)].filter(id=>active.has(id)).sort();
    const saved = sanitize(profile), pairs = {};
    for (let i=0;i<participants.length;i++) for (const b of participants.slice(i+1)) {
      const key=keyFor(participants[i],b);
      pairs[key]=saved.pairs[key]?.length || 0;
    }
    state.squadBonds={episode:snapshot.episode,pairs};
  }
  function award(profile,state) {
    const saved=state.squadBonds,credited=[];
    if (state.phase!=="won" || state.versus || state.cup || state.dojo || state.showcase ||
      !saved || saved.episode!==state.growthSnapshot?.episode || (state.exhibition&&!state.routeKey&&state.voyageIndex==null)) return credited;
    // Potara can replace both deployed fighters with a single combat body.
    // The sortie ledger also adds late arrivals only once they take the field.
    const deploy=new Set((state.growthSnapshot.participants||[]).map(family)),data=sanitize(profile);
    for (const key of Object.keys(saved.pairs)) {
      const [a,b]=key.split("~");
      if(!deploy.has(a)||!deploy.has(b))continue;
      const victories=data.pairs[key] || [];
      if(victories.includes(saved.episode))continue;
      if(![a,b].every(id=>SagaGrowth.sheet(profile,id)?.eligibleEpisodes.includes(saved.episode)))continue;
      data.pairs[key]=[...victories,saved.episode].sort();
      credited.push({pair:key,clears:data.pairs[key].length,rank:rank(data.pairs[key].length)});
    }
    if(credited.length){profile.squadBonds=data;state.bondAward=credited;}
    return credited;
  }
  function relationship(state,a,b) {
    const key=keyFor(pilot(a),pilot(b)),wins=state.squadBonds?.pairs?.[key] || 0;
    return {key,wins,rank:rank(wins),trusted:wins>=2};
  }
  function partners(profile,id) {
    const form=family(id),pairs=sanitize(profile).pairs;
    return Object.entries(pairs).filter(([key])=>key.split("~").includes(form)).map(([key,episodes])=>{
      const other=key.split("~").find(v=>v!==form);
      return {id:other,name:SagaGrowth.fighter(other)?.name||other,wins:episodes.length,rank:rank(episodes.length),episodes};
    }).sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name));
  }
  window.SagaBonds={sanitize,merge,apply,award,relationship,partners};
})();
