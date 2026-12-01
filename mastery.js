/* One optional mastery objective per episode, recorded only on a successful clear. */
window.SagaMastery = (() => {
  const goals = {
    evade:
      "Get through one enemy phase without your squad taking a damaging hit.",
    mark: "Hit an enemy that another member of your squad marked.",
    switches: "Activate both relays by the end of round 3.",
    chain: "Connect every hit of a solo combo for damage.",
    relay: "Use a team finisher that damages its primary target.",
    ridge: "Deal damage with an attack launched from a ridge.",
    wing: "Defeat a support enemy while its leader is still standing.",
    spring: "Use Focus on a water hex.",
    team: "Have every deployed fighter contribute damage.",
    heal: "Restore a teammate’s missing HP with a support technique.",
    quick: "Win by the end of round 4.",
    exit: "Reach the exit by the end of round 3.",
    trio: "Deploy three fighters and deal damage with all three.",
    guard: "Absorb a damaging enemy hit while guarded on a ridge.",
    intact: "Finish with every deployed fighter on at least half HP.",
    finish: "Finish the leader with a solo combo.",
    drain: "Disarm the android and damage it with energy in the same round.",
    charge: "Charge the Spirit Bomb and launch it by round 5.",
    window:
      "Release the Father–Son Kamehameha in the same round that Vegeta creates the opening.",
  };
  const list = [
    ["Sandstep", "evade"],
    ["Hands at a Distance", "mark"],
    ["Lights Out", "switches"],
    ["Turtle Combination", "chain"],
    ["Empty Landing Zone", "evade"],
    ["Master and Student", "relay"],
    ["High Ground", "ridge"],
    ["Tower Breach", "wing"],
    ["Read the Footsteps", "chain"],
    ["Still Water", "spring"],
    ["Karin’s Footwork", "guard"],
    ["Cut the Supply Line", "wing"],
    ["An Old Lesson", "team"],
    ["Clean Finish", "finish"],
    ["No Room to Flee", "quick"],
    ["At the Gates", "mark"],
    ["One Decisive Combination", "finish"],
    ["Keep Your Promise", "chain"],
    ["All Hands in the Ring", "team"],
    ["Trust Your Enemy", "intact"],
    ["Breaking the Formation", "wing"],
    ["Earth’s Defenders", "relay"],
    ["Channel the Current", "spring"],
    ["A Fighting Chance", "mark"],
    ["Silent Landing", "evade"],
    ["Out of Sight", "exit"],
    ["Uneasy Alliance", "team"],
    ["A Stolen Opening", "mark"],
    ["The Whole Squad", "trio"],
    ["Ground the Wingman", "wing"],
    ["No Easy Target", "evade"],
    ["The Guardian Endures", "intact"],
    ["Double Pressure", "relay"],
    ["A Healer on the Field", "heal"],
    ["Borrowed Time", "charge"],
    ["Golden Combination", "chain"],
    ["From the Future", "quick"],
    ["Empty Palms", "drain"],
    ["Sever the Signal", "wing"],
    ["Hold the High Ground", "guard"],
    ["Leave No Opening", "finish"],
    ["Coordinated Pressure", "mark"],
    ["Protect What Lives", "intact"],
    ["A Narrow Escape", "exit"],
    ["Control the Pace", "evade"],
    ["Read the Champion", "chain"],
    ["Stand Together", "relay"],
    ["The Last Opening", "window"],
  ];
  const byId = new Map(
    list.map(([name, kind], i) => [
      "episode-" + (i + 1),
      { name, kind, description: goals[kind] },
    ]),
  );
  const spec = (s) => byId.get(s?.mission?.id || s?.id);
  const heroes = (s) => s.units.filter((u) => u.team === "hero");
  function begin(s) {
    if (!s.exhibition && spec(s) && s.stats.actions === 0)
      s.mastery = { earned: false, contributors: [], openingRound: 0 };
  }
  function observe(before, id, to, result, s) {
    const m = s.mastery,
      g = spec(s);
    if (!m || !g || m.earned || !result.ok) return;
    const actions = result.events,
      turn = actions.findIndex((e) => e.type === "round"),
      own = turn < 0 ? actions : actions.slice(0, turn);
    const actor = before.units.find((u) => u.id === before.active),
      target = before.units.find((u) => u.cell === to && u.hp > 0);
    const foes = before.units.filter((u) => u.team === "enemy");
    const hit = own.some(
      (e) =>
        e.type === "hit" && e.amount > 0 && foes.some((u) => u.id === e.actor),
    );
    if (hit && id !== "resolve-reactions") {
      const participants = [
        actor.id,
        ...own.filter((e) => e.type === "team").map((e) => e.partner),
      ];
      m.contributors = [...new Set([...m.contributors, ...participants])];
    }
    if (id === "openingshot") m.openingRound = before.round;
    let ok = false;
    switch (g.kind) {
      case "mark":
        ok = hit && target?.markedBy && target.markedBy !== actor.id;
        break;
      case "switches":
        ok = s.pins >= 2 && before.round <= 3;
        break;
      case "chain":
        ok = own.some(
          (e) =>
            e.type === "solo" &&
            e.steps.length >= 2 &&
            e.steps.every((h) => h.damage > 0),
        );
        break;
      case "relay":
        ok = hit && own.some((e) => e.type === "team");
        break;
      case "ridge":
        ok =
          hit &&
          before.cells.some(
            (c) => c.id === actor.cell && c.terrain === "ridge",
          );
        break;
      case "spring":
        ok =
          id === "charge" &&
          before.cells.some(
            (c) => c.id === actor.cell && c.terrain === "water",
          );
        break;
      case "team":
        ok = heroes(s).every((u) => m.contributors.includes(u.id));
        break;
      case "trio":
        ok = m.contributors.length >= 3;
        break;
      case "wing":
        ok =
          own.some(
            (e) =>
              e.type === "ko" &&
              foes.some((u) => u.id === e.actor && !u.leader),
          ) && s.units.some((u) => u.leader && u.hp > 0);
        break;
      case "heal":
        ok =
          id === "support" &&
          target?.id !== actor.id &&
          own.some((e) => e.type === "heal" && e.amount > 0);
        break;
      case "drain": {
        if (!target?.leader || s.disarmedRound !== before.round) break;
        let energy = false;
        for (const e of own) {
          if (
            e.actor === actor.id &&
            ["strike", "blast", "beam"].includes(e.type)
          )
            energy = e.type === "beam" || e.type === "blast";
          if (
            e.type === "hit" &&
            e.actor === target.id &&
            e.amount > 0 &&
            energy
          ) {
            ok = true;
            break;
          }
        }
        break;
      }
      case "finish":
        ok =
          s.phase === "won" &&
          id.startsWith("solo/") &&
          own.some(
            (e) =>
              e.type === "ko" && foes.some((u) => u.id === e.actor && u.leader),
          );
        break;
      case "charge":
        ok = s.phase === "won" && id === "spiritbomb" && before.round <= 5;
        break;
      case "window":
        ok =
          s.phase === "won" &&
          id === "legacybeam" &&
          m.openingRound === before.round;
        break;
      case "quick":
        ok = s.phase === "won" && before.round <= 4;
        break;
      case "exit":
        ok =
          s.phase === "won" &&
          before.round <= 3 &&
          s.cells.some((c) => c.special === "exit" && c.spent);
        break;
      case "intact":
        ok = s.phase === "won" && heroes(s).every((u) => u.hp / u.maxHp >= 0.5);
        break;
      case "evade": {
        const enemy = turn < 0 ? [] : actions.slice(turn);
        ok =
          enemy.some(
            (e) =>
              ["beam", "blast", "strike"].includes(e.type) &&
              foes.some((u) => u.id === e.actor),
          ) &&
          !enemy.some(
            (e) =>
              e.type === "hit" &&
              e.amount > 0 &&
              heroes(s).some((u) => u.id === e.actor),
          );
        break;
      }
      case "guard": {
        if (turn < 0) break;
        const guarded = new Set(
          heroes(before)
            .filter((u) => u.guard)
            .map((u) => u.id),
        );
        for (const e of own)
          if (e.type === "guard") {
            const guard = heroes(before).find((u) => u.cell === e.to);
            if (guard) guarded.add(guard.id);
          }
        ok = actions
          .slice(turn)
          .some(
            (e) =>
              e.type === "hit" &&
              e.amount > 0 &&
              guarded.has(e.actor) &&
              before.cells.some((c) => c.id === e.to && c.terrain === "ridge"),
          );
        break;
      }
    }
    m.earned = Boolean(ok);
  }
  return { spec, begin, observe };
})();
