/* Only committed attacks advance this battle's private, serializable random stream. */
window.SagaRolls = (() => {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function start(state, seed) {
    if (state.rolls) return;
    const key =
      seed === undefined
        ? crypto.getRandomValues(new Uint32Array(1))[0]
        : seed >>> 0;
    state.rolls = { seed: key, cursor: key, count: 0 };
  }
  function next(state) {
    const r = state.rolls;
    r.cursor = (r.cursor + 0x6d2b79f5) >>> 0;
    r.count++;
    let t = Math.imul(r.cursor ^ (r.cursor >>> 15), r.cursor | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function odds(state, u, move, target, distance) {
    const fixed =
      move.id === "spiritbomb" ||
      (state.rule === "grapple" &&
        state.held &&
        u.id === state.roles.finisher &&
        move.id === "beam");
    if (!state.rolls || fixed)
      return {
        accuracy: 100,
        critical: 0,
        factor: 1,
        factors: [fixed ? "Story finisher" : "Fixed outcome"],
      };
    const gap = distance(u.cell, target.cell),
      ridge =
        state.cells.find((c) => c.id === target.cell)?.terrain === "ridge";
    const mark = target.markedBy && target.markedBy !== u.id;
    let accuracy =
      move.kind === "solo"
        ? 88
        : move.id === "beam"
          ? 86
          : move.id === "strike"
            ? 94
            : 90;
    let critical = 8;
    const factors = [];
    if (gap <= 2) {
      accuracy += 5;
      critical += 4;
      factors.push("Close range");
    }
    if (gap >= 5) {
      accuracy -= 6;
      factors.push("Long range");
    }
    if (ridge) {
      accuracy -= 9;
      factors.push("Target in cover");
    }
    if (mark) {
      accuracy += 12;
      critical += 10;
      factors.push("Ally marked target");
    }
    if (target.guard) {
      critical = 0;
      factors.push("Guard blocks criticals");
    }
    if (move.kind !== "team" && window.SagaTraining)
      accuracy = SagaTraining.adjustAccuracy(
        state,
        u,
        target,
        accuracy,
        factors,
      );
    if (move.kind === "team") {
      accuracy = 100;
      critical = target.guard ? 0 : critical + 8;
      factors.push("Formation guarantees contact");
    }
    return {
      accuracy: move.kind === "team" ? 100 : clamp(accuracy, 65, 98),
      critical: clamp(critical, 0, 30),
      factor: 1.4,
      factors,
    };
  }
  function resolve(state, o) {
    if (!state.rolls || (o.accuracy === 100 && !o.critical))
      return { landed: true, critical: false, multiplier: 1 };
    const landed = o.accuracy === 100 || next(state) * 100 < o.accuracy;
    const critical = landed && o.critical > 0 && next(state) * 100 < o.critical;
    return {
      landed,
      critical,
      multiplier: landed ? (critical ? o.factor : 1) : 0,
    };
  }
  return { start, next, odds, resolve };
})();
