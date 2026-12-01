/* An original three-operation side campaign. All decisions and delayed arrivals
   needed to resume a mission live in its serializable battle state. */
window.SagaBranch = (() => {
  "use strict";
  const pilots = Object.freeze([
    "goku",
    "krillin",
    "nami",
    "sakura",
    "luffy",
    "geninnaruto",
  ]);
  const dialogue = (who, sprite, line) => ({ who, sprite, line });
  const stages = [
    {
      id: "breakwater-lantern-quay",
      title: "The Last Boats Out",
      location: "Lantern Quay",
      field: "fields/voyage0.webp",
      arena: 0,
      width: 16,
      height: 10,
      intro:
        "The cable ferry has lost its engine. Three harbor pilots wait beside the moorings, watching the black pennant above the headland. If the gate crew abandons its post, the tide will pin the boats against the quay.",
      tactic:
        "Hold H6 through one enemy phase. From beside a mooring, use Support to release its boat. Goku can haul the line and Nami can pilot it free. Any two teammates beside the same mooring can work it together. Release at least one boat, then signal departure.",
      outro:
        "The pier bell rings once for every hull that clears the chain. On the far bank, the lock crew counts the answering lamps.",
      dialogue: [
        dialogue(
          "Harbor pilot",
          "raidgunner",
          "You can take the chain off by hand, if you’re strong enough. Otherwise send us a navigator or two good pairs of hands.",
        ),
        dialogue(
          "Nami",
          "nami",
          "Read the light on the water. When the swell dips, that’s your chance.",
        ),
        dialogue(
          "Krillin",
          "krillin",
          "I’ll tell the gate crew what the bell means. Nobody leaves the pier guessing.",
        ),
      ],
      map: [
        "~~~~~...^...~~~~",
        "~~~~...^^....~~~",
        "~~.....^.^....~~",
        "~.....^^..^....~",
        "......^......~~~",
        "....^.....^.....",
        "......^^.^.....~",
        "~~.....^....~~~~",
        "~~~...^^...~~~~~",
        "~~~~~.....~~~~~~",
      ],
    },
    {
      id: "breakwater-telegraph-head",
      title: "Three Flashes on the Headland",
      location: "Telegraph Head",
      field: "fields/voyage1.webp",
      arena: 13,
      width: 17,
      height: 11,
      intro:
        "Don Krieg’s spotters pass firing orders from one ridge to the next. Down on the water, the ferries have nowhere to hide. The lookout can feed the guns a false bearing for a while. Cutting both posts silences them for good.",
      tactic:
        "Defeat Don Krieg, cut the two signal posts from an adjacent hex, or hold the lookout through three enemy phases. Choose an objective that fits this squad. The commander’s fate changes the final reinforcements.",
      outro:
        "A searchlight sweeps past an empty channel. The locks have a little more time.",
      dialogue: [
        dialogue(
          "Krieg",
          "krieg",
          "Lamp to lamp. The first ferry that shows its bow gets every gun on this ridge.",
        ),
        dialogue(
          "Sakura",
          "sakura",
          "Their spotters can see the water or each other. They can’t see both from one post.",
        ),
        dialogue(
          "Naruto",
          "geninnaruto",
          "Three flashes? I can keep them watching the wrong cliff!",
        ),
      ],
      map: [
        "~~~~~~~~~....^^^^",
        "~~~~~~....^^..^^^",
        "~~~~...^^......^^",
        "~~...^^..^^...^^.",
        "~....^......^....",
        "....^^.^...^^....",
        "..^^.....^^.....^",
        ".^^...^^^....^^..",
        "^^...^.....^^...~",
        "^...^^...^^...~~~",
        "...^^......~~~~~~",
      ],
    },
    {
      id: "breakwater-double-lock",
      title: "Six Hands at the Locks",
      location: "The Outer Breakwater",
      field: "fields/waves3.webp",
      arena: 17,
      width: 18,
      height: 12,
      intro:
        "Two lock gates stand between the storm tide and Lantern Quay. The vanguard reaches the western road on foot. Across the estuary, the three relief fighters wait for the harbor boats to tie up.",
      tactic:
        "Put different living allies on both gate wheels and hold them through the same enemy phase. The quay result sets the vanguard deployment and relief boat schedule. The headland result sets Krieg’s final assault.",
      outro:
        "The northern wheel clicks home. Across the spillway, its twin answers. Lanterns bob on quiet water as the six fighters meet at the lockhouse door.",
      dialogue: [
        dialogue(
          "Luffy",
          "luffy",
          "The water was up to the windows last time we came by. Where are the wheels?",
        ),
        dialogue(
          "Sakura",
          "sakura",
          "One on each side. Hold the first until the second crew gives the signal.",
        ),
        dialogue(
          "Goku",
          "goku",
          "I can hear them from here. Whatever happens, we finish this together.",
        ),
      ],
      map: [
        "~~~~~~~....~~~~~~~",
        "~~~~....^^....~~~~",
        "~~~....^^...^...~~",
        "~~....^.......^..~",
        "....^...~~~.......",
        "...^....~~~..^....",
        "...^^...~~~...^^..",
        ".....^..~~~.......",
        "~....^^.....^^...~",
        "~~....^..^.....~~~",
        "~~~~....^^...~~~~~",
        "~~~~~~.....~~~~~~~",
      ],
    },
  ].map((stage) => ({ ...stage, heroes: [...pilots] }));
  const harbor = {
    pier: "7,5",
    boats: [
      { cell: "5,2", name: "Morning Star" },
      { cell: "10,5", name: "Red Gull" },
      { cell: "7,8", name: "Reed Cutter" },
    ],
  };
  const head = {
    lookout: "7,5",
    posts: [
      { cell: "8,2", name: "North post" },
      { cell: "11,8", name: "South post" },
    ],
  };
  const locks = ["12,3", "13,8"];
  const tile = (id) => {
    const [q, r] = id.split(",").map(Number);
    return String.fromCharCode(65 + q) + (r + 1);
  };
  const E = () => window.DBEngine;
  const heroes = (s) => s.units.filter((u) => u.team === "hero" && u.hp > 0);
  const at = (s, id) => s.units.find((u) => u.hp > 0 && u.cell === id);
  const dist = (a, b) => E().distance(a, b);
  const near = (u, id) => dist(u.cell, id) <= 1;
  const canonical = (value) =>
    Number.isInteger(value) ? Math.max(0, Math.min(3, value)) : 0;
  const boatCount = (n) => n + (n === 1 ? " boat" : " boats");
  function prior(results) {
    const quay = results?.[0],
      ridge = results?.[1];
    return {
      boats: canonical(quay?.boats),
      commander: ["captured", "jammed", "delayed"].includes(ridge?.commander)
        ? ridge.commander
        : null,
    };
  }
  const foe = (fighter, cell, name, role = "gunner", damage = 14) => ({
    fighter,
    cell,
    name,
    role,
    damage,
  });
  function specFor(index, chosen, r) {
    const d = stages[index];
    let positions, waves, limit;
    if (index === 0) {
      positions = ["3,4", "2,6", "3,2"];
      limit = r.commander === "captured" || r.commander === "jammed" ? 7 : 6;
      waves = [
        {
          name: "Dockside raiders",
          enemies: [
            foe("raidgunner", "11,3", "Quay gunner"),
            foe("reefbrawler", "12,7", "Chain guard", "striker", 12),
          ],
        },
        {
          name: "Pier boarding party",
          arrivalRound: 4,
          enemies: [foe("raidgunner", "14,5", "Boarding gunner", "gunner", 12)],
        },
      ];
    } else if (index === 1) {
      positions = r.boats >= 2 ? ["5,5", "5,3", "5,7"] : ["3,5", "2,3", "3,7"];
      limit = 8;
      waves = [
        {
          name: "Krieg’s signal corps",
          enemies: [
            foe("krieg", "13,5", "Don Krieg", "gunner", 19),
            foe("raidgunner", "12,2", "North spotter", "gunner", 11),
            foe("raidgunner", "14,9", "South spotter", "gunner", 11),
          ],
        },
      ];
    } else {
      const v = r.boats >= 3 ? 6 : r.boats === 2 ? 4 : 2;
      positions = [v + ",5", v + ",3", v + ",8"];
      limit = 12;
      waves = [
        {
          name: "Lockhouse occupation",
          enemies: [
            foe("kuro", "14,6", "Captain Kuro", "striker", 18),
            foe("raidgunner", "13,2", "North watch"),
            foe("reefbrawler", "15,9", "Spillway guard", "striker", 12),
          ],
        },
      ];
      if (r.commander !== "captured")
        waves.push({
          name: "Krieg’s landing party",
          arrivalRound: r.commander === "jammed" ? 6 : 4,
          enemies:
            r.commander === "jammed"
              ? [foe("krieg", "16,5", "Don Krieg", "gunner", 19)]
              : [
                  foe("krieg", "16,5", "Don Krieg", "gunner", 19),
                  foe("raidgunner", "15,1", "Signal gunner", "gunner", 12),
                ],
        });
    }
    return {
      ...d,
      limit,
      waves,
      goal: { type: "breakwater" },
      heroes: chosen.map((fighter, i) => ({ fighter, cell: positions[i] })),
    };
  }
  function note(events, actor, where, msg, type = "objective") {
    events.push({
      type,
      actor: actor.id,
      from: actor.cell,
      to: where,
      text: msg,
      amount: 0,
    });
  }
  function marker(s, id, badge, label, status, active) {
    const cell = s.cells.find((c) => c.id === id);
    cell.opTile = {
      type: "branch",
      badge,
      label,
      status,
      active,
      color: active ? "#88e3ba" : "#ffcf78",
    };
  }
  function sync(s) {
    const b = s.branch;
    if (b.index === 0) {
      marker(
        s,
        harbor.pier,
        "P",
        "Pier gate",
        b.pierHeld ? "Pier secured" : "Hold through one enemy phase",
        b.pierHeld,
      );
      harbor.boats.forEach((p, i) =>
        marker(
          s,
          p.cell,
          String(i + 1),
          p.name,
          b.launched.includes(i) ? "Boat clear" : "Mooring line fast",
          b.launched.includes(i),
        ),
      );
    } else if (b.index === 1) {
      marker(
        s,
        head.lookout,
        "L",
        "False-bearing lookout",
        b.lookout + "/3 enemy phases",
        b.lookout >= 3,
      );
      head.posts.forEach((p, i) =>
        marker(
          s,
          p.cell,
          i ? "S" : "N",
          p.name,
          b.jammed.includes(i) ? "Signal cut" : "Transmitting",
          b.jammed.includes(i),
        ),
      );
    } else
      locks.forEach((id, i) => {
        const present = heroes(s).find((u) => u.cell === id);
        marker(
          s,
          id,
          i ? "S" : "N",
          i ? "South gate wheel" : "North gate wheel",
          present ? present.name + " holding" : "Awaiting gate crew",
          !!present,
        );
      });
  }
  function brief(index, earlierResults = {}) {
    const r = prior(earlierResults);
    if (index === 0)
      return r.commander === "captured" || r.commander === "jammed"
        ? "Headland guns disrupted. The last tide falls after round 7."
        : "The last tide falls after round 6. Goku or Nami can release a boat alone. Other pilots need one partner beside its mooring.";
    if (index === 1)
      return r.boats >= 2
        ? "Two harbor launches carry the squad two columns forward to the foot of the ridge."
        : "The squad starts on the lower road. Taking out Krieg is optional. The lookout and the signal posts offer two other ways through.";
    return [
      r.boats +
        " boat" +
        (r.boats === 1 ? "" : "s") +
        " clear. Vanguard starts in column " +
        (r.boats >= 3 ? "G" : r.boats === 2 ? "E" : "C") +
        ".",
      "The other three fighters land in round " +
        (r.boats >= 2 ? 2 : 3) +
        (r.boats >= 3 ? " at the inner pier." : " at the western pier."),
      r.commander === "captured"
        ? "Krieg is captured. His landing party cannot join the battle."
        : r.commander === "jammed"
          ? "Krieg arrives alone in round 6 with his signal corps cut off."
          : "Krieg and his signal gunner arrive in round 4.",
    ].join(" ");
  }
  function build(index, pilotIds, earlierResults = {}, options = {}) {
    if (!stages[index] || !Number.isInteger(index))
      throw Error("Unknown Breakwater front.");
    if (
      !Array.isArray(pilotIds) ||
      pilotIds.length !== 3 ||
      new Set(pilotIds).size !== 3 ||
      pilotIds.some((id) => !pilots.includes(id))
    )
      throw Error("Assign three different Breakwater pilots.");
    const r = prior(earlierResults);
    if (index === 2 && (!r.boats || !r.commander))
      throw Error("Resolve both crisis fronts before opening the locks.");
    const spec = specFor(index, pilotIds, r);
    const s = E().createOperation(spec, {
      ...options,
      routeKey: "breakwater",
      routeIndex: index,
    });
    s.branch = {
      version: 1,
      index,
      prior: r,
      launched: [],
      pierHeld: false,
      jammed: [],
      lookout: 0,
      holders: [],
      commander: null,
      commanderId: s.units.find((u) => u.fighterId === "krieg")?.id || null,
      crewJoined: false,
    };
    // Train only pilots that actually enter the field. Relief troops and their
    // joint experience are frozen now, then activated on their arrival round.
    if (index === 2) {
      const remaining = pilots.filter((id) => !pilotIds.includes(id));
      const relief = E().createExhibition({
        heroes: remaining,
        enemies: ["kuro", "raidgunner"],
        arena: spec.arena,
      });
      Object.assign(relief, {
        routeKey: "breakwater",
        routeIndex: 2,
        mission: { ...s.mission },
      });
      E().sortie(relief, { random: false });
      E().applyLore(relief, options.profile);
      s.branch.relief = relief.units.filter((u) => u.team === "hero");
      s.branch.reliefRound = r.boats >= 2 ? 2 : 3;
      if (s.growthSnapshot && relief.growthSnapshot) {
        s.branch.arrivalParticipants = [
          ...new Set([
            ...s.growthSnapshot.participants,
            ...relief.growthSnapshot.participants,
          ]),
        ];
        if (window.SagaBonds && options.profile) {
          const joint = {
            ...s,
            units: [...s.units, ...s.branch.relief],
            squadBonds: null,
            growthSnapshot: {
              ...s.growthSnapshot,
              participants: s.branch.arrivalParticipants,
            },
          };
          window.SagaBonds.apply(options.profile, joint);
          s.branch.arrivalBonds = joint.squadBonds || null;
        }
      }
    }
    sync(s);
    s.log.push(brief(index, earlierResults));
    return s;
  }
  function moves(s, u, add) {
    const b = s.branch;
    function choice(id, name, description, reason) {
      const m = add(id, name, description, 0, 0, 0, null, reason, 1);
      m.orderGroup = "support";
      m.branchOrder = true;
      m.icon = "flag";
    }
    if (b.index === 0) {
      harbor.boats.forEach((p, i) => {
        if (b.launched.includes(i)) return;
        const specialist = ["goku", "nami"].includes(u.fighterId),
          helper = heroes(s).find((v) => v !== u && near(v, p.cell));
        const reason = !near(u, p.cell)
          ? "Stand within one hex of " + p.name + " at " + tile(p.cell) + "."
          : !specialist && !helper
            ? "Bring one other pilot within one hex of this mooring."
            : "";
        choice(
          "branch-boat-" + i,
          "Release " + p.name,
          "Use one action to launch this boat from " +
            tile(p.cell) +
            ". Goku or Nami can do it alone. Other pilots need a nearby teammate.",
          reason,
        );
      });
      choice(
        "branch-depart",
        "Signal departure",
        "End this operation now with the boats already launched.",
        !b.pierHeld
          ? "Secure the pier at " +
              tile(harbor.pier) +
              " through an enemy phase."
          : !b.launched.length
            ? "Release at least one boat."
            : "",
      );
    } else if (b.index === 1) {
      head.posts.forEach((p, i) => {
        if (!b.jammed.includes(i))
          choice(
            "branch-post-" + i,
            "Cut " + p.name.toLowerCase(),
            "Sever the signal cable at " +
              tile(p.cell) +
              ". Cutting both posts ends this operation.",
            near(u, p.cell)
              ? ""
              : "Stand within one hex of " + tile(p.cell) + ".",
          );
      });
    }
  }
  function complete(s, events, finish, reason) {
    sync(s);
    finish(s, "won", events, reason);
  }
  function act(s, u, m, events, finish) {
    const b = s.branch;
    if (m.id === "branch-depart") {
      complete(s, events, finish, "The pier crew signals the last boat away.");
      return;
    }
    if (m.id.startsWith("branch-boat-")) {
      const i = Number(m.id.slice(-1)),
        p = harbor.boats[i];
      if (!p || b.launched.includes(i)) return;
      b.launched.push(i);
      const how =
        u.fighterId === "nami"
          ? "reads the cross-current and pilots"
          : u.fighterId === "goku"
            ? "lifts the chain and frees"
            : "works the mooring crew to free";
      note(
        events,
        u,
        p.cell,
        u.name +
          " " +
          how +
          " " +
          p.name +
          ". " +
          b.launched.length +
          "/3 boats clear.",
      );
      if (b.launched.length === 3 && b.pierHeld)
        complete(s, events, finish, "All three boats clear the secured pier.");
    } else if (m.id.startsWith("branch-post-")) {
      const i = Number(m.id.slice(-1)),
        p = head.posts[i];
      if (!p || b.jammed.includes(i)) return;
      b.jammed.push(i);
      note(
        events,
        u,
        p.cell,
        u.name + " cuts the cable at the " + p.name.toLowerCase() + ".",
      );
      if (b.jammed.length === 2) {
        b.commander = "jammed";
        complete(
          s,
          events,
          finish,
          "Both spotter posts fall silent. Krieg loses his escorts.",
        );
      }
    }
    sync(s);
  }
  function afterKnockout(s, events, finish) {
    if (
      s.branch.index !== 1 ||
      s.units.find((u) => u.id === s.branch.commanderId)?.hp !== 0
    )
      return false;
    s.branch.commander = "captured";
    complete(
      s,
      events,
      finish,
      "Don Krieg is captured. The headland guns are silent.",
    );
    return true;
  }
  function startEnemy(s) {
    const b = s.branch,
      sites =
        b.index === 0 ? [harbor.pier] : b.index === 1 ? [head.lookout] : locks;
    b.holders = sites.map(
      (id) => heroes(s).find((u) => u.cell === id)?.id || null,
    );
  }
  function endEnemy(s, events, finish) {
    const b = s.branch,
      alive = heroes(s);
    if (!alive.length) return false;
    const sites =
      b.index === 0 ? [harbor.pier] : b.index === 1 ? [head.lookout] : locks;
    const held = sites.every((id, i) =>
      alive.some((u) => u.id === b.holders[i] && u.cell === id),
    );
    b.holders = [];
    if (b.index === 0) {
      if (held && !b.pierHeld) {
        b.pierHeld = true;
        note(
          events,
          at(s, harbor.pier),
          harbor.pier,
          "The pier gate is secured.",
        );
      }
      if (
        b.pierHeld &&
        b.launched.length &&
        (b.launched.length === 3 || s.round >= s.maxRounds)
      ) {
        complete(
          s,
          events,
          finish,
          "The last tide carries " +
            boatCount(b.launched.length) +
            " to the breakwater.",
        );
        return true;
      }
    } else if (b.index === 1 && held) {
      b.lookout++;
      note(
        events,
        at(s, head.lookout),
        head.lookout,
        "The lookout flashes a false bearing. " +
          b.lookout +
          "/3 enemy phases.",
      );
      if (b.lookout >= 3) {
        b.commander = "delayed";
        complete(
          s,
          events,
          finish,
          "Krieg’s guns range on empty water. The convoy slips through.",
        );
        return true;
      }
    } else if (b.index === 2 && held) {
      complete(
        s,
        events,
        finish,
        "Both gate wheels hold. The storm tide breaks on the outer wall.",
      );
      return true;
    }
    sync(s);
    return false;
  }
  function newRound(s, events) {
    const b = s.branch;
    if (b.index !== 2 || b.crewJoined || s.round < b.reliefRound) return;
    const forward = b.prior.boats >= 3 ? 9 : 4,
      starts = [forward + ",8", forward + ",6", forward + ",3"];
    const occupied = new Set(
      s.units.filter((u) => u.hp > 0).map((u) => u.cell),
    );
    for (const [i, u] of b.relief.entries()) {
      const target = starts[i],
        candidates = s.cells.filter((c) => !occupied.has(c.id));
      candidates.sort(
        (a, c) =>
          dist(a.id, target) - dist(c.id, target) || a.r - c.r || a.q - c.q,
      );
      u.cell = candidates[0].id;
      occupied.add(u.cell);
      u.ap = u.maxAp;
      s.units.push(u);
      note(
        events,
        u,
        u.cell,
        u.name + " steps off the relief launch at " + tile(u.cell) + ".",
        "reinforcement",
      );
    }
    b.crewJoined = true;
    delete b.relief;
    if (b.arrivalParticipants && s.growthSnapshot)
      s.growthSnapshot.participants = b.arrivalParticipants;
    if (b.arrivalBonds) s.squadBonds = b.arrivalBonds;
    delete b.arrivalParticipants;
    delete b.arrivalBonds;
    sync(s);
  }
  function objective(s) {
    const b = s.branch;
    if (b.index === 0)
      return (
        "Boats clear " +
        b.launched.length +
        "/3 · Pier " +
        (b.pierHeld
          ? "secured"
          : "hold " + tile(harbor.pier) + " through an enemy phase") +
        ". Release a boat from an adjacent hex using Support. Signal departure with at least one boat, or stay until the tide ends after round " +
        s.maxRounds +
        "."
      );
    if (b.index === 1)
      return (
        "Capture Don Krieg, cut both signal posts (" +
        b.jammed.length +
        "/2 at " +
        head.posts.map((p) => tile(p.cell)).join(" and ") +
        "), or hold the lookout at " +
        tile(head.lookout) +
        " through three enemy phases (" +
        b.lookout +
        "/3)."
      );
    return (
      "Hold " +
      locks.map(tile).join(" and ") +
      " with two different fighters through one enemy phase. " +
      (b.crewJoined
        ? "The relief squad is on the field."
        : "Relief boat arrives in round " + b.reliefRound + ".") +
      " " +
      (b.prior.commander === "captured"
        ? "Krieg’s landing party is grounded."
        : b.prior.commander === "jammed"
          ? "Krieg lands alone in round 6."
          : "Krieg and a signal gunner land in round 4.")
    );
  }
  function outcome(s) {
    if (s.phase !== "won" || s.routeKey !== "breakwater" || !s.branch)
      return null;
    const b = s.branch,
      base = {
        index: b.index,
        front: ["harbor", "headland", "reunion"][b.index],
        round: s.round,
      };
    if (b.index === 0)
      return {
        ...base,
        boats: b.launched.length,
        pierHeld: b.pierHeld,
        launched: b.launched.map((i) => harbor.boats[i].name),
      };
    if (b.index === 1)
      return {
        ...base,
        commander: b.commander,
        posts: b.jammed.length,
        lookout: b.lookout,
      };
    return {
      ...base,
      ...b.prior,
      crewJoined: b.crewJoined,
      crew: heroes(s).length,
      gates: 2,
    };
  }
  function summary(r) {
    if (!r) return "";
    if (r.front === "harbor")
      return r.boats + "/3 boats evacuated. Pier secured.";
    if (r.front === "headland")
      return (
        {
          captured: "Don Krieg captured. His final landing party is grounded.",
          jammed: "Both posts jammed. Krieg can land alone in round 6.",
          delayed:
            "Krieg delayed. His landing party reaches the locks in round 4.",
        }[r.commander] || ""
      );
    return (
      "Both lock gates secured. " +
      boatCount(r.boats) +
      " evacuated. " +
      (r.crewJoined
        ? "Both squads reunited."
        : "The vanguard closed the gates before relief arrived.")
    );
  }
  return {
    pilots,
    stages,
    build,
    brief,
    outcome,
    summary,
    moves,
    act,
    startEnemy,
    endEnemy,
    newRound,
    afterKnockout,
    objective,
    sync,
  };
})();
