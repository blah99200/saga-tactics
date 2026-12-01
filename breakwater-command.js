/* A command map links the two simultaneous fronts to their reunion battle. */
window.SagaBreakwater = (() => {
  "use strict";
  const B = window.SagaBranch;
  const key = "breakwater";
  const frontNames = ["Harbor", "Headland", "Reunion"];
  const sizes = ["16 × 10", "17 × 11", "18 × 12"];
  const nameOf = (id) =>
    DBEngine.fighters().find((f) => f.id === id)?.name || id;
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const legalSquad = (ids) =>
    Array.isArray(ids) &&
    ids.length === 3 &&
    new Set(ids).size === 3 &&
    ids.every((id) => B.pilots.includes(id));
  function newRun() {
    return {
      version: 1,
      harbor: ["nami", "krillin", "luffy"],
      reunion: ["goku", "nami", "sakura"],
      lead: 0,
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
      committed: false,
      results: {},
    };
  }
  function runFor(p) {
    const r = p.breakwaterRun;
    if (
      r?.version === 1 &&
      legalSquad(r.harbor) &&
      legalSquad(r.reunion) &&
      [0, 1].includes(r.lead) &&
      r.results
    )
      return r;
    return (p.breakwaterRun = newRun());
  }
  function next(r) {
    return [r.lead, 1 - r.lead, 2].find((i) => !r.results[i]) ?? null;
  }
  function team(r, i) {
    return i === 2
      ? r.reunion
      : i === 0
        ? r.harbor
        : B.pilots.filter((id) => !r.harbor.includes(id));
  }
  function available(i, p) {
    const r = runFor(p);
    return Number.isInteger(i) && i >= 0 && i <= 2 && i === next(r);
  }
  const route = {
    key,
    id: "breakwater-line",
    title: "The Breakwater Line",
    region: "Breakwater Bay",
    chapter: "Operation",
    log: "Command map",
    levels: "Coastal operations",
    entry: "Command both fronts",
    finish: "Dawn at the locks",
    retry: "Regroup",
    team: "DEPLOYED SQUAD",
    banner: "fields/voyage0.webp",
    blurb:
      "Split six fighters across a flooded harbor and a coastal blockade. Reunite at the locks with the help you earned.",
    stages: B.stages,
    storage: "breakwaterClears",
    slot: "breakwaterBattle",
    available,
    create(stage, i, p) {
      const r = runFor(p);
      if (!available(i, p)) return null;
      const seed = (r.seed + Math.imul(i + 1, 2654435761)) >>> 0;
      const battle = B.build(i, [...team(r, i)], structuredClone(r.results), {
        profile: p,
        seed,
        reactions: p.defenseMode || "ask",
      });
      r.committed = true;
      return battle;
    },
    afterCheckpoint(s, p) {
      if (s.phase !== "won") return;
      const r = runFor(p),
        i = s.routeIndex;
      if (i === next(r)) r.results[i] = B.outcome(s);
    },
  };
  SagaRoutes.register(route);
  const shortName = (id) =>
    ({
      goku: "Goku",
      krillin: "Krillin",
      nami: "Nami",
      sakura: "Sakura",
      luffy: "Luffy",
      geninnaruto: "Naruto",
    })[id] || nameOf(id);
  const role = (id) =>
    ({
      goku: "Vanguard",
      krillin: "Disruption",
      nami: "Navigation",
      sakura: "Protection",
      luffy: "Brawler",
      geninnaruto: "Decoys",
    })[id] || "Fighter";
  function cardPilot(id, art, action, selected, disabled) {
    const attr = action
      ? " data-bw-" +
        action +
        '="' +
        escape(id) +
        '" aria-pressed="' +
        selected +
        '"'
      : "";
    const tag = disabled ? "div" : "button";
    return (
      "<" +
      tag +
      (disabled ? "" : ' type="button"') +
      ' class="bw-pilot' +
      (selected ? " selected" : "") +
      '"' +
      attr +
      '><img src="' +
      art("faces/" + id + ".webp") +
      '" alt=""><span><b>' +
      escape(shortName(id)) +
      "</b><small>" +
      escape(role(id)) +
      "</small></span></" +
      tag +
      ">"
    );
  }
  const situation = [
    "Hold the pier and get the boats out. Goku or Nami can work a mooring alone. Other fighters can work in pairs.",
    "Capture the commander, cut the spotter posts, or buy time at the lookout.",
    "Choose your three-fighter vanguard. The other three are your relief squad at the locks.",
  ];
  function briefMarkup(i, p, art) {
    const r = runFor(p),
      m = B.stages[i];
    const hasCheckpoint =
      p.breakwaterBattle?.phase === "player" &&
      p.breakwaterBattle.routeIndex === i;
    const radio = (m.dialogue || [])
      .map(
        (line) =>
          '<div class="bw-radio-line"><img alt="" src="' +
          art("faces/" + line.sprite + ".webp") +
          '"><p><b>' +
          escape(line.who) +
          "</b> " +
          escape(line.line) +
          "</p></div>",
      )
      .join("");
    return (
      '<article class="bw-brief"><div class="bw-brief-art"><img src="' +
      art(m.field) +
      '" alt=""><div><small>' +
      frontNames[i] +
      " · " +
      sizes[i] +
      " hexes</small><h2>" +
      escape(m.title) +
      "</h2><p>" +
      escape(m.location) +
      '</p></div></div><div class="bw-brief-body"><p>' +
      escape(m.intro) +
      "</p>" +
      (radio
        ? '<details class="bw-radio"><summary>Squad radio</summary>' +
          radio +
          "</details>"
        : "") +
      "<h3>Mission orders</h3><p>" +
      escape(m.tactic) +
      "</p>" +
      '<div class="bw-dispatch">' +
      escape(B.brief(i, r.results)) +
      "</div><h3>" +
      (i === 2 ? "Vanguard" : "Your squad") +
      '</h3><div class="bw-party">' +
      team(r, i)
        .map((id) => cardPilot(id, art, "", false, true))
        .join("") +
      "</div>" +
      '<div class="row"><button class="btn primary" data-go="routefight:breakwater/' +
      i +
      '">' +
      (hasCheckpoint ? "Resume battle" : "Deploy squad") +
      '</button><button class="btn secondary" data-go="close">Back to command map</button></div></div></article>'
    );
  }
  function debrief(s, p) {
    const r = runFor(p),
      i = s.routeIndex,
      won = s.phase === "won",
      result = r.results[i];
    return {
      title: won
        ? i === 2
          ? route.finish
          : "Front secured"
        : "Regroup at the command map",
      text: won && result ? B.summary(result) : s.result,
      detail: won ? B.stages[i].outro : "",
      next: won
        ? next(r) === null
          ? "View campaign record"
          : "Return to command map"
        : "Retry operation",
    };
  }
  function open({ app, profile, art, save, home, brief }) {
    let focusPilot = null,
      confirmReset = false;
    let run = runFor(profile);
    save();
    function assign(i) {
      const squad = team(run, i);
      return (
        '<section class="bw-team ' +
        (i === 1 ? "inland" : "coast") +
        '"><header><span>' +
        frontNames[i] +
        '</span><em>3 fighters</em></header><div class="bw-party">' +
        squad
          .map((id) =>
            cardPilot(id, art, "pilot", focusPilot === id, run.committed),
          )
          .join("") +
        "</div></section>"
      );
    }
    function stageCard(i, target) {
      const m = B.stages[i],
        result = run.results[i],
        active = i === target,
        first = !run.committed && i !== 2;
      const resume =
        profile.breakwaterBattle?.phase === "player" &&
        profile.breakwaterBattle.routeIndex === i;
      let action = "";
      if (first && !active)
        action =
          '<button data-bw-lead="' +
          i +
          '" class="btn secondary">Lead ' +
          frontNames[i].toLowerCase() +
          " first</button>";
      else if (active)
        action =
          '<button data-bw-brief="' +
          i +
          '" class="btn primary">' +
          (resume ? "Resume briefing" : "Mission briefing") +
          "</button>";
      return (
        '<article class="bw-operation ' +
        (active ? "current " : result ? "done " : "") +
        '"><div class="bw-port-art"><img alt="" src="' +
        art(m.field) +
        '"><span>' +
        frontNames[i] +
        " · " +
        sizes[i] +
        '</span></div><div class="bw-port-copy"><small>' +
        escape(
          result
            ? "Secured"
            : active
              ? resume
                ? "In progress"
                : "Ready to deploy"
              : i === 2
                ? "After both fronts"
                : "Second front",
        ) +
        "</small><h3>" +
        escape(m.title) +
        "</h3><p>" +
        escape(result ? B.summary(result) : situation[i]) +
        "</p>" +
        action +
        "</div></article>"
      );
    }
    function render(note = "") {
      const target = next(run),
        locked = run.committed;
      app.innerHTML =
        '<div class="crumb"><button data-bw-home>Campaign</button> / Crossover campaigns</div><section class="bw-hero"><img class="bw-land" src="' +
        art(B.stages[0].field) +
        '" alt=""><div class="bw-hero-pilots" aria-hidden="true">' +
        ["sakura", "goku", "nami"]
          .map(
            (id) => '<img src="' + art("sprites/" + id + ".webp") + '" alt="">',
          )
          .join("") +
        '</div><div class="bw-hero-text"><small>CROSSOVER CAMPAIGN</small><h1>The Breakwater Line</h1><p>' +
        escape(route.blurb) +
        "</p></div></section>" +
        '<div class="bw-heading"><div><small>COMMAND MAP</small><h2>' +
        escape(target === null ? "Campaign record" : "Two fronts, one roster") +
        "</h2></div><strong>" +
        Object.keys(run.results).length +
        " / 3 cleared</strong></div>" +
        '<div class="bw-team-grid">' +
        assign(0) +
        assign(1) +
        "</div>" +
        '<p class="bw-assignment" role="status">' +
        escape(
          note ||
            (focusPilot
              ? "Choose a fighter on the other front to swap with " +
                shortName(focusPilot) +
                "."
              : locked
                ? "Your two squads are deployed. Both return for the final operation."
                : "To swap fighters, select one from each squad. Then choose which front you will lead first."),
        ) +
        "</p>" +
        '<div class="bw-stages">' +
        [0, 1, 2].map((i) => stageCard(i, target)).join("") +
        "</div>" +
        (target === 2
          ? '<section class="bw-vanguard"><h3>Reunion vanguard</h3><p>' +
            (profile.breakwaterBattle?.routeIndex === 2
              ? "The vanguard has deployed."
              : "Choose a vanguard fighter, then a reserve to swap them.") +
            '</p><div class="bw-vanguard-grid">' +
            [run.reunion, B.pilots.filter((id) => !run.reunion.includes(id))]
              .map(
                (ids, j) =>
                  "<div><small>" +
                  (j ? "RELIEF SQUAD" : "VANGUARD") +
                  '</small><div class="bw-party">' +
                  ids
                    .map((id) =>
                      cardPilot(
                        id,
                        art,
                        "reunion",
                        focusPilot === id,
                        profile.breakwaterBattle?.routeIndex === 2,
                      ),
                    )
                    .join("") +
                  "</div></div>",
              )
              .join("") +
            "</div></section>"
          : "") +
        (locked
          ? '<div class="bw-reset">' +
            (confirmReset
              ? '<p>Start a new command plan? This replaces this run’s assignments, outcomes and battle checkpoint. Earned XP, bonds and clear records stay saved.</p><button class="btn secondary" data-bw-reset="yes">Start a new run</button> <button class="btn secondary" data-bw-reset="no">Keep this run</button>'
              : '<button class="mutebtn" data-bw-reset="ask">' +
                (target === null ? "Play another route" : "Restart campaign") +
                "</button>") +
            "</div>"
          : "");
    }
    function pairSwap(id, field) {
      const side = run[field];
      if (!focusPilot || side.includes(focusPilot) === side.includes(id)) {
        focusPilot = focusPilot === id ? null : id;
        render(
          focusPilot
            ? "Choose a fighter from the other squad to swap with " +
                shortName(focusPilot) +
                "."
            : "",
        );
        return;
      }
      const old = side.includes(id) ? id : focusPilot,
        replacement = old === id ? focusPilot : id;
      run[field] = side.map((v) => (v === old ? replacement : v));
      focusPilot = null;
      save();
      render(
        shortName(id) +
          " and " +
          shortName(old === id ? replacement : old) +
          " switched squads.",
      );
      app
        .querySelector(
          "[data-bw-" +
            (field === "harbor" ? "pilot" : "reunion") +
            '="' +
            id +
            '"]',
        )
        ?.focus({ preventScroll: true });
    }
    function click(e) {
      const button = e.target.closest("button");
      if (!button) return;
      const d = button.dataset;
      if ("bwHome" in d) {
        home();
        return;
      }
      if ("bwPilot" in d && !run.committed) {
        pairSwap(d.bwPilot, "harbor");
        return;
      }
      if (
        "bwReunion" in d &&
        next(run) === 2 &&
        profile.breakwaterBattle?.routeIndex !== 2
      ) {
        pairSwap(d.bwReunion, "reunion");
        return;
      }
      if ("bwLead" in d && !run.committed) {
        run.lead = Number(d.bwLead);
        focusPilot = null;
        save();
        render(
          "You will lead the " +
            frontNames[run.lead].toLowerCase() +
            " front first.",
        );
        return;
      }
      if ("bwBrief" in d && available(Number(d.bwBrief), profile)) {
        brief(Number(d.bwBrief));
        return;
      }
      if ("bwReset" in d) {
        if (d.bwReset === "yes" && confirmReset) {
          run = profile.breakwaterRun = newRun();
          profile.breakwaterBattle = null;
          focusPilot = null;
          save();
        }
        confirmReset = d.bwReset === "ask";
        render();
      }
    }
    app.addEventListener("click", click);
    render();
    return () => app.removeEventListener("click", click);
  }
  return { route, team, runFor, next, briefMarkup, debrief, open };
})();
