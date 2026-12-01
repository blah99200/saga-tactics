/* Single-elimination tournament state. Combat remains a standard exhibition match. */
(() => {
  "use strict";
  const E = window.DBEngine;
  const rounds = ["Quarterfinal", "Semifinal", "Final"];
  const arenas = [17, 18, 20, 21, 22, 24, 26, 27, 29, 31, 32, 35];
  const names = [
    "Solar Vipers",
    "Blue Comets",
    "Jade Tempest",
    "Crimson Jackals",
    "Silver Cyclone",
    "Iron Lotus",
    "Neon Tigers",
    "Phantom Guard",
    "Wild Horizon",
    "Midnight Crew",
    "Golden Talons",
    "Crane Brigade",
  ];
  const recovery = [
    {
      id: "medical",
      name: "Medical capsule",
      description: "Restore 55% of each fighter’s maximum HP.",
      hp: 0.55,
      energy: 0,
      spirit: 0,
    },
    {
      id: "energy",
      name: "Power capsule",
      description:
        "Restore 20% HP and 3 energy to each fighter. Gain 20 Spirit.",
      hp: 0.2,
      energy: 3,
      spirit: 20,
    },
    {
      id: "armor",
      name: "Barrier capsule",
      description:
        "Restore 30% HP. Every fighter starts the next match guarding.",
      hp: 0.3,
      energy: 0,
      spirit: 0,
      guard: true,
    },
  ];

  function rng(seed) {
    let n = seed >>> 0;
    return () => {
      n = (n + 0x6d2b79f5) >>> 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(items, random) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const k = Math.floor(random() * (i + 1));
      [copy[i], copy[k]] = [copy[k], copy[i]];
    }
    return copy;
  }
  function create(team, seed) {
    const players = E.fighters(),
      ids = players.map((f) => f.id);
    if (
      !Array.isArray(team) ||
      team.length < 2 ||
      team.length > 3 ||
      new Set(team).size !== team.length ||
      !team.every((id) => ids.includes(id))
    )
      throw new Error("Select two or three different fighters.");
    const random = rng(seed),
      allNames = shuffle(names, random),
      fighters = shuffle(
        ids.filter((id) => !team.includes(id)),
        random,
      );
    const stages = shuffle(
      arenas.filter((i) => E.chapters[i]),
      random,
    );
    if (!stages.length) stages.push(0);
    const teams = [{ id: 0, name: "Your squad", fighters: team.slice() }];
    for (let id = 1; id < 8; id++) {
      const line = [];
      for (const candidate of fighters
        .slice((id - 1) * team.length)
        .concat(fighters, ids)) {
        if (!line.includes(candidate)) line.push(candidate);
        if (line.length === team.length) break;
      }
      teams.push({ id, name: allNames[id - 1], fighters: line });
    }
    return {
      version: 1,
      seed: seed >>> 0,
      phase: "ready",
      round: 0,
      teams,
      arenas: Array.from({ length: 3 }, (_, i) => stages[i % stages.length]),
      bracket: [
        Array.from({ length: 4 }, (_, i) => ({
          sides: [i * 2, i * 2 + 1],
          winner: null,
        })),
        Array.from({ length: 2 }, () => ({
          sides: [null, null],
          winner: null,
        })),
        [{ sides: [null, null], winner: null }],
      ],
      locker: null,
      choice: null,
      history: [],
      champion: null,
    };
  }
  const matchId = (run) => run.seed + "/" + run.round;
  const current = (run) => run.bracket[run.round][0];
  function nextSeed(previous) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] === previous ? (buf[0] + 1) >>> 0 : buf[0];
  }
  function makeMatch(run) {
    const rivals = run.teams[current(run).sides[1]];
    const s = E.createExhibition({
      heroes: run.teams[0].fighters,
      enemies: rivals.fighters,
      arena: run.arenas[run.round],
    });
    s.cup = true;
    if(window.SagaLore)E.applyLore(s);
    s.cupMatch = matchId(run);
    s.mission = {
      ...s.mission,
      title: "Capsule Cup · " + rounds[run.round],
      location: E.chapters[s.chapter].location,
    };
    s.log = [
      "Capsule Cup " +
        rounds[run.round] +
        " · " +
        rivals.name +
        " enters the arena.",
    ];
    if (run.locker) {
      const item = recovery.find((c) => c.id === run.choice);
      s.rage = Math.min(100, Math.floor(run.locker.spirit / 2) + item.spirit);
      for (const hero of s.units.filter((u) => u.team === "hero")) {
        const previous = run.locker.fighters[hero.fighterId];
        hero.hp = Math.min(
          hero.maxHp,
          Math.round(hero.maxHp * (previous.hp / previous.maxHp + item.hp)),
        );
        hero.ki = Math.min(hero.maxKi, previous.ki + item.energy);
        hero.guard = !!item.guard;
      }
      s.log.push(item.name + " applied.");
    }
    return s;
  }
  function persist(save) {
    if (typeof save === "function") save();
  }
  function begin(
    team,
    { profile, save },
    seed = nextSeed(profile.cupRun?.seed),
  ) {
    if (
      profile.cupRun &&
      !["eliminated", "champion"].includes(profile.cupRun.phase)
    )
      return null;
    const run = create(team, seed);
    profile.cupRun = run;
    profile.cupBattle = null;
    profile.cupDraft = team.slice();
    persist(save);
    return run;
  }
  function enter({ profile, save }) {
    const run = profile.cupRun;
    if (!run) return null;
    if (run.phase === "battle")
      return profile.cupBattle?.cupMatch === matchId(run)
        ? profile.cupBattle
        : null;
    if (run.phase !== "ready") return null;
    const s = makeMatch(run);
    run.phase = "battle";
    profile.cupBattle = s;
    persist(save);
    return s;
  }
  function retry(s, { profile, save }) {
    const run = profile.cupRun;
    if (
      !run ||
      run.phase !== "battle" ||
      s?.phase !== "player" ||
      s.cupMatch !== matchId(run)
    )
      return null;
    profile.cupBattle = makeMatch(run);
    persist(save);
    return profile.cupBattle;
  }
  function pick(run, choice) {
    if (run?.phase !== "recovery" || !recovery.some((c) => c.id === choice))
      return false;
    run.choice = choice;
    run.phase = "ready";
    return true;
  }
  function resolve(run, round, playerWin) {
    const level = run.bracket[round],
      random = rng(run.seed ^ Math.imul(round + 1, 0x9e3779b1));
    level.forEach((match, index) => {
      const roll = random();
      if (match.sides.includes(0))
        match.winner = playerWin ? 0 : match.sides.find((id) => id !== 0);
      else match.winner = match.sides[roll < 0.5 ? 0 : 1];
      if (round < 2)
        run.bracket[round + 1][Math.floor(index / 2)].sides[index % 2] =
          match.winner;
      else run.champion = match.winner;
    });
  }
  function finish(s, { profile, save }) {
    const run = profile.cupRun;
    if (
      !run ||
      !s?.cup ||
      s.cupMatch !== matchId(run) ||
      run.phase !== "battle" ||
      !["won", "lost"].includes(s.phase)
    )
      return run;
    const won = s.phase === "won",
      round = run.round;
    run.history.push({
      round,
      won,
      rival: current(run).sides[1],
      turns: s.round,
    });
    resolve(run, round, won);
    profile.cupBattle = null;
    if (!won) {
      for (let level = round + 1; level < 3; level++)
        resolve(run, level, false);
      run.phase = "eliminated";
    } else if (round === 2) {
      run.phase = "champion";
    } else {
      run.locker = { spirit: s.rage, fighters: {} };
      for (const hero of s.units.filter((u) => u.team === "hero"))
        run.locker.fighters[hero.fighterId] = {
          hp: hero.hp,
          maxHp: hero.maxHp,
          ki: hero.ki,
          maxKi: hero.maxKi,
        };
      run.round++;
      run.choice = null;
      run.phase = "recovery";
    }
    persist(save);
    return run;
  }
  function retire({ profile, save }) {
    const run = profile.cupRun;
    if (!run || ["champion", "eliminated"].includes(run.phase)) return false;
    for (let level = run.round; level < 3; level++) resolve(run, level, false);
    run.phase = "eliminated";
    run.retired = true;
    profile.cupBattle = null;
    persist(save);
    return true;
  }
  window.SagaCup = {
    create,
    begin,
    enter,
    retry,
    finish,
    retire,
    pick,
    recovery,
    rounds,
  };
})();
