(() => {
  "use strict";
  const app = document.querySelector("#app"),
    dlg = document.querySelector("#modal"),
    body = document.querySelector("#modal-content");
  const stages = window.SAGA_STAGES,
    arcs = window.SAGA_ARCS,
    E = window.DBEngine,
    S = window.SagaSound;
  const key = "dragonball.saga-tactics.v1",
    pad = (n) => String(n).padStart(2, "0");
  const art = (f) => window.SAGA_ASSETS?.[f] || "art/" + f,
    portrait = (id, i) =>
      art(
        "faces/" +
          (id === "goku" && i < 17
            ? i >= 3
              ? "kidturtle"
              : "kidgoku"
            : i >= 24 && i < 36 && ["gohan", "krillin"].includes(id)
              ? "namek" + id
              : id) +
          ".webp",
      );
  const icons = {
    book: "M3 4h6q2 0 3 2 1-2 3-2h6v15h-6q-2 0-3 2-1-2-3-2H3z M12 6v15",
    play: "m7 4 13 8-13 8z",
    lock: "M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3",
    check: "m4 12 5 5L20 6",
    chev: "m9 5 7 7-7 7",
    close: "m5 5 14 14 M19 5 5 19",
    audio: "m3 9 4 0 5-5v16l-5-5H3z M16 8q5 4 0 8 M19 5q8 7 0 14",
    mute: "m3 9 4 0 5-5v16l-5-5H3z M16 9l5 6 M21 9l-5 6",
    pin: "M12 21s7-8 7-13a7 7 0 0 0-14 0c0 5 7 13 7 13z M12 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
    move: "M3 10 11 2l9 8-8 5z M3 14l9 6 9-7 M4 18l8 5 8-6",
    strike: "m2 16 8-7-2-5 5 2 3-4 1 6 5 1-4 3 1 6-6-2-7 6z",
    blast: "m4 21 6-9 M2 15l5-7 M9 21l6-5 M10 8c0-8 12-8 12 0s-12 9-12 0z",
    beam: "m2 21 12-14 5 4-15 12 M14 4l1-3 M19 5l4-2 M20 9h3",
    charge: "m13 2-9 12h7l-1 8 10-13h-8z",
    guard: "m12 2 8 3v6q0 6-8 11-8-5-8-11V5z M8 12l3 3 5-7",
    transform: "M12 2c2 5 0 6 4 8l2-4c8 13-4 19-9 14-7-2-8-9-4-13l2 4z",
    ultimate: "m12 2 2.4 6.5 7 .5-5.4 4.6 1.8 7-5.8-4-5.8 4 1.8-7L2.5 9l7-.5z",
    grapple: "M3 10l7-6 5 2 3-1 4 6-8 9-6-1-6-6z M8 10l5-4 M11 16l4 3",
    end: "m4 4 12 8-12 8z M20 4v16",
    log: "M5 4h14v16H5z M8 8h8 M8 12h8 M8 16h5",
    target:
      "M12 3a9 9 0 1 0 .1 0 M12 8a4 4 0 1 0 .1 0 M12 1v4 M12 19v4 M1 12h4 M19 12h4",
    bolt: "m13 2-9 12h7l-1 8 10-13h-8z",
    swords:
      "M3 3l4 1 12 13-2 2L4 7z M21 3l-4 1-5 6 M9 13l-4 4 2 2 4-4 M3 20l3-3 M18 18l3 3 M3 15l6 6 M15 21l6-6",
    flag: "M5 22V3q4-3 9 0t7 0l-3 5 3 5q-4 3-8 0t-8 0",
    star: "m12 2 3 7 7 .4-5.5 4.8 1.6 7-6.1-3.9-6.2 3.9 1.7-7L2 9.4 7 9z",
  };
  const ic = (n) =>
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    (icons[n] || icons.bolt) +
    '"/></svg>';
  const esc = (s) =>
    String(s ?? "").replace(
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
  const btn = (label, go, style = "secondary", icon = "") =>
    '<button class="btn ' +
    style +
    '" data-go="' +
    go +
    '">' +
    (icon ? ic(icon) : "") +
    label +
    "</button>";
  const closeBtn =
    '<button class="close" data-go="close" aria-label="Close">' +
    ic("close") +
    "</button>";
  let profile = {
      records: {},
      sound: true,
      music: false,
      fast: false,
      lesson: "",
      battle: null,
    },
    storageOK = true;
  try {
    Object.assign(profile, JSON.parse(localStorage.getItem(key) || "{}"));
    if (!profile.records || typeof profile.records !== "object")
      profile.records = {};
  } catch {}
  let state =
    profile.battle?.mission &&
    Array.isArray(profile.battle.units) &&
    stages[profile.battle.chapter]
      ? profile.battle
      : null;
  if (state && state.cells.length !== 70) {
    state =
      state.phase === "player" ? E.create(state.chapter, state.lessonId) : null;
    profile.battle = state;
  }
  let formationIndex = -1,
    formation = [];
  const portraitId = (u) => SagaLore.wingSprite(u) || u.sprite || u.fighterId || u.id;
  const face = (u) => {
    const sprite = window.SagaSignatureCinema?.castArt(state,u);
    if (sprite && (window.SAGA_ASSET_INDEX?.has("faces/"+sprite+".webp") || window.SAGA_ASSETS?.["faces/"+sprite+".webp"]))
      return art("faces/"+sprite+".webp");
    return portrait(portraitId(u),state.exhibition ? 23 : state.chapter);
  };
  let view = "home",
    arena = null,
    aim = "",
    busy = false,
    epoch = 0,
    hint = "",
    toastTask,
    briefIndex = 0;
  const unlocked = (i) =>
    Number.isInteger(i) &&
    i >= 0 &&
    i < stages.length &&
    (i === 0 ||
      i === 24 ||
      i === 36 ||
      Boolean(profile.records[i] || profile.records[i - 1]));
  const cleared = () =>
    Object.keys(profile.records).filter((k) => stages[k]).length;
  function current() {
    const last = profile.battle?.chapter ?? 0;
    if (profile.battle?.phase === "player") return last;
    if (!profile.records[last]) return last;
    if (last + 1 < stages.length && !profile.records[last + 1]) return last + 1;
    const pending = stages.find(
      (s) => unlocked(s.index) && !profile.records[s.index],
    );
    return pending?.index ?? stages.length - 1;
  }
  function save() {
    if(state?.friendChallenge){
      profile.friendBattle=state;
    } else if (state?.simulation) {
      profile.labBattle=state;
    } else if (state?.showcase) {
      profile.showcaseBattle = state;
    } else if (state?.versus) {
      SagaVersus.save(profile, state);
    } else if (state?.cup) {
      if (state.phase === "player") profile.cupBattle = state;
      else SagaCup.finish(state, { profile });
    } else if (SagaRoutes.of(state)) {
      SagaRoutes.checkpoint(state, profile);
    } else if (state?.exhibition) profile.exhibitionBattle = state;
    else profile.battle = state;
    persist();
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(profile));
    } catch {
      if (storageOK)
        note(
          "Browser storage unavailable. Keep this tab open to retain progress.",
        );
      storageOK = false;
    }
  }
  function note(msg) {
    const t = document.querySelector("#toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTask);
    toastTask = setTimeout(() => t.classList.remove("on"), 2800);
  }
  function openModal(html, kind = "") {
    if (dlg.open) dlg.close();
    body.innerHTML = html;
    dlg.dataset.kind = kind;
    dlg.showModal();
    dlg.scrollTop = 0;
  }
  function close() {
    if (dlg.open) dlg.close();
  }
  function modal(label, title, html, kind = "") {
    if (kind === "result" && state) {
      html+=SagaSupportOrders.milestones(state);
      const xp=state.growthAward;
      if(xp?.pilots?.length)html+='<section class="xp-awards"><b>PILOT EXPERIENCE</b>'+xp.pilots.map(p=>'<p>'+esc(p.name)+' · +'+p.xp+' XP'+(p.level>p.oldLevel?' · LEVEL '+p.level+' · +'+p.points+' SP':'')+'</p>').join("")+btn("Pilot skill trees","growth","secondary","bolt")+'</section>';

      if (!html.includes('class="ending-art"')) {
        const field =
          state.mission.field ||
          "fields/arc" + state.mission.arcIndex + ".webp";
        html =
          '<div class="result-lineup"><img class="result-land" src="' +
          art(field) +
          '" alt="">' +
          state.units
            .filter((u) => u.team === "hero")
            .map((u) => '<img src="' + face(u) + '" alt="' + esc(u.name) + '">')
            .join("") +
          "</div>" +
          html;
      }
      html +=
        (state.phase === "won" && state.mastery?.earned
          ? masteryPanel(state, "Mastery medal earned")
          : "") +
        (state.trainingAward > 0
          ? '<p class="points-earned">+' +
            state.trainingAward +
            " Training Points</p>"
          : "") +
        '<button class="card-export" data-go="battlecard">' +
        ic("book") +
        " Save battle card</button>";
      const recording = SagaReplays.completedFor(state, replayMeta(state));
      if (recording)
        html += btn(
          "Watch replay",
          "theater:" + recording,
          "secondary",
          "play",
        );
    }
    openModal(
      '<div class="modal-inner">' +
        closeBtn +
        '<div class="eyebrow">' +
        label +
        "</div><h2>" +
        title +
        "</h2>" +
        html +
        "</div>",
      kind,
    );
  }
  function teardown() {
    if(closeBreakwater){closeBreakwater();closeBreakwater=null;}
    if (closeLab) { closeLab(); closeLab=null; }
    window.SagaPilotInspect?.close();
    window.SagaReplays?.close();
    window.SagaDeployment?.close();
    window.SagaGrowth?.close?.();
    window.SagaBattleScene?.cancel();
    pendingForecast = null;
    undoState = null;
    firePlan = null;
    window.SagaDojo?.close();
    epoch++;
    busy = false;
    aim = "";
    if (arena) {
      arena.destroy();
      arena = null;
    }
    close();
  }
  function nav() {
    document
      .querySelector("#navhome")
      .classList.toggle(
        "current",
        ["home", "cup", "dojo", "intermission", "theater","lab"].includes(view) ||
          !!SagaRoutes.get(view) ||
          (view === "battle" &&
            (!state?.exhibition || state?.simulation || state?.cup || !!SagaRoutes.of(state))),
      );
    document
      .querySelector("#navdraft")
      .classList.toggle(
        "current",
        view === "draft" ||
          (view === "battle" &&
            state?.exhibition &&
            !state.simulation &&
            !state.cup &&
            !SagaRoutes.of(state)),
      );
    document
      .querySelector("#navguide")
      .classList.toggle("current", view === "guide");
    document.querySelector("#audio").innerHTML = ic(
      profile.sound ? "audio" : "mute",
    );
  }
  function home() {
    teardown();
    view = "home";
    S.scene("home");
    state = profile.battle;
    nav();
    const next = current(),
      started = state?.phase === "player",
      all = cleared() === stages.length;
    app.innerHTML =
      '<section class="hero"><div class="hero-art"></div><div class="hero-copy"><div class="kicker">TACTICAL RPG</div><h1><strong>DRAGON <em>BALL</em></strong><span>SAGA TACTICS</span></h1><p>' +
      (started
        ? "Battle " +
          pad(state.chapter + 1) +
          " · " +
          esc(stages[state.chapter].title)
        : "Lead your squad from Goku’s first adventure through the Cell Games, then take on the Majin Buu saga.") +
      '</p><div class="row">' +
      btn(
        started
          ? "Resume battle"
          : all
            ? "Replay finale"
            : cleared()
              ? "Continue saga"
              : "Begin saga",
        "begin",
        "primary",
        "play",
      ) +
      btn("Try a combo", "showcases", "secondary", "swords") +
      '</div></div><div class="hero-badge"><b>' +
      stages.length +
      "</b> BATTLES &nbsp;/&nbsp; <b>" +
      pad(arcs.length) +
      "</b> CHAPTERS</div></section>" +
      adventures() +
      '<div class="section-head"><div><div class="eyebrow">Story mode</div><h2>Campaign chapters</h2></div><div class="progress-caption"><span class="ticks">' +
      arcs
        .map(
          (a, i) =>
            '<i class="' +
            (stages
              .filter((s) => s.arcIndex === i)
              .every((s) => profile.records[s.index])
              ? "on"
              : "") +
            '"></i>',
        )
        .join("") +
      "</span>" +
      cleared() +
      " / " +
      stages.length +
      ' cleared</div></div><section class="arcgrid" aria-label="Campaign chapters">' +
      arcs
        .map((a, i) => {
          const list = stages.filter((s) => s.arcIndex === i),
            n = list.filter((s) => profile.records[s.index]).length,
            cur = stages[next].arcIndex === i && !all,
            locked = !unlocked(list[0].index),
            done = n === list.length;
          return (
            '<button class="arc-card ' +
            (cur ? "selected" : "") +
            '" data-go="arc:' +
            i +
            '"><div class="arcimg"><img src="' +
            art("arc" + i + ".webp") +
            '" alt=""><span class="arcnum">CHAPTER ' +
            pad(i + 1) +
            '</span><span class="arcstatus ' +
            (cur ? "current" : "") +
            '">' +
            (cur
              ? ic("play") + " ACTIVE"
              : locked
                ? ic("lock") + " LOCKED"
                : done
                  ? ic("check") + " CLEARED"
                  : ic("play") + " AVAILABLE") +
            '</span></div><div class="arcbody"><div><h3>' +
            a[0] +
            "</h3><p>Battles " +
            pad(list[0].index + 1) +
            "–" +
            pad(list.at(-1).index + 1) +
            "</p></div>" +
            ic("chev") +
            "</div></button>"
          );
        })
        .join("") +
      "</section>";
    app.style.setProperty("--cover", 'url("' + art("cover.webp") + '")');
    window.scrollTo(0, 0);
  }
  function arc(i) {
    const a = arcs[i],
      list = stages.filter((s) => s.arcIndex === i);
    openModal(
      '<div class="modalart"><img src="' +
        art("arc" + i + ".webp") +
        '" alt="">' +
        closeBtn +
        '</div><div class="modal-inner"><div class="eyebrow">Chapter ' +
        pad(i + 1) +
        " · " +
        a[2] +
        "</div><h2>" +
        a[0] +
        "</h2><p>" +
        a[3] +
        "</p>" +
        (unlocked(list[0].index)
          ? btn("Watch prologue", "saga:" + i, "secondary", "play")
          : "") +
        '<div class="episodes">' +
        list
          .map(
            (s) =>
              '<button class="episode" data-go="episode:' +
              s.index +
              '" aria-disabled="' +
              !unlocked(s.index) +
              '"><span class="num">' +
              pad(s.index + 1) +
              "</span><strong>" +
              s.title +
              "</strong>" +
              (profile.records[s.index]
                ? '<span class="rank">' +
                  profile.records[s.index].rank +
                  (profile.records[s.index].mastered ? " ★" : "") +
                  "</span>"
                : ic(unlocked(s.index) ? "play" : "lock")) +
              "</button>",
          )
          .join("") +
        "</div>" +
        (profile.records[list.at(-1).index]
          ? btn("View chapter ending", "memory:" + i, "secondary", "book")
          : "") +
        "</div>",
      "arc",
    );
  }
  function lessons(i) {
    return (E.lessons || []).filter(
      (l) => profile.records[l.unlockAfter] && i > l.unlockAfter,
    );
  }
  function brief(i) {
    if (state?.exhibition) state = profile.battle;
    if (!unlocked(i)) {
      note("Clear the preceding battle to unlock this one.");
      return;
    }
    briefIndex = i;
    if (formationIndex !== i) {
      const roster = E.roster(i),
        allowed = new Set(roster.map((f) => f.id));
      const saved =
        state?.chapter === i && state.phase === "player"
          ? state.units
              .filter((u) => u.team === "hero")
              .map((u) => u.fighterId || u.id)
          : profile.formations?.[i];
      formation = [
        ...new Set([
          ...roster.filter((f) => f.required).map((f) => f.id),
          ...(saved || roster.slice(0, 2).map((f) => f.id)),
        ]),
      ]
        .filter((id) => allowed.has(id))
        .slice(0, 3);
      formationIndex = i;
    }
    const m = stages[i], learned = lessons(i), line = window.SAGA_LINES[i];
    const lesson = learned.find(item => item.id === profile.lesson);
    const test = E.create(i, lesson?.id || null, formation);
    E.applyLore(test, profile);
    SagaTraining.apply(test, profile);
    const leader = test.units.find(unit => unit.leader);
    const strongest = test.units.filter(unit => unit.team === "hero").sort((left, right) => right.lore.power - left.lore.power)[0];
    const gap = leader.lore.durability / strongest.lore.power;
    const scout = gap >= 4 ? "Your strongest fighter, " + strongest.name + ", faces an opponent well beyond their striking power. Use the terrain, your support techniques and the mission objective."
      : gap <= .25 ? strongest.name + " has a decisive power advantage against " + leader.name + ". Check the objective before committing a finisher."
      : "";
    openModal(
      '<div class="modalart"><img src="' +
        art("arc" + m.arcIndex + ".webp") +
        '" alt="">' +
        closeBtn +
        '</div><div class="modal-inner"><div class="eyebrow">Battle ' +
        pad(i + 1) +
        " / " +
        stages.length +
        " · " +
        m.location +
        "</div><h2>" +
        m.title +
        '</h2><div class="dialogue"><img src="' +
        portrait(m.enemy, i) +
        '" alt=""><div><b>' +
        m.foe +
        "</b><p>“" +
        esc(line[0]) +
        "”</p></div></div><p>" +
        (line[1] ? esc(line[1]) + " " : "") +
        m.intro +
        '</p><div class="briefline"><b>OBJECTIVE</b>' +
        esc(E.objective(test)) +
        "</div>" +
        (scout ? '<div class="briefline"><b>SCOUT REPORT</b>' + esc(scout) + '</div>' : "") +
        masteryPanel(
          m,
          profile.records[i]?.mastered ? "Mastered" : "Optional mastery",
        ) +
        formationPanel(i) +
        (learned.length
          ? '<div class="loadout"><label for="lesson">Training lesson</label><select id="lesson"><option value="">No lesson equipped</option>' +
            learned
              .map(
                (l) =>
                  '<option value="' +
                  l.id +
                  '" ' +
                  (profile.lesson === l.id ? "selected" : "") +
                  ">" +
                  l.name +
                  "</option>",
              )
              .join("") +
            '</select><small id="lesson-desc">' +
            esc(
              learned.find((l) => l.id === profile.lesson)?.description ||
                "Choose one earned lesson to take into battle.",
            ) +
            "</small></div>"
          : "") +
        (state?.phase === "player" && state.chapter !== i
          ? '<p class="replace-note">Starting this battle replaces the turn saved in ' +
            esc(stages[state.chapter].title) +
            ". Cleared battles stay in your campaign.</p>"
          : "") +
        '<div class="row">' +
        btn(
          state?.chapter === i && state.phase === "player"
            ? "Resume battle"
            : "Enter battle",
          "fight:" + i,
          "primary",
          "swords",
        ) +
        (state?.chapter === i && state.phase === "player"
          ? ""
          : btn("Deployment map", "deployment:" + i, "secondary", "pin")) +
        btn(
          "Training hall · " + SagaTraining.wallet(profile).available + " TP",
          "intermission:" + i,
        ) +
        btn("Chapter battles", "arc:" + m.arcIndex) +
        "</div></div>",
      "brief",
    );
  }
  function masteryPanel(m, label) {
    const goal = SagaMastery.spec(m);
    return goal
      ? '<div class="mastery-note"><b>★ ' +
          esc(label) +
          " · " +
          esc(goal.name) +
          "</b><span>" +
          esc(goal.description) +
          "</span></div>"
      : "";
  }
  function formationPanel(i) {
    const members = E.roster(i),
      resumed = state?.chapter === i && state.phase === "player";
    return (
      '<div class="formation-title"><h3>Your squad</h3><small>' +
      (resumed ? "DEPLOYED" : formation.length + " / 3 SELECTED") +
      '</small></div><div class="formation">' +
      members
        .map((f) => {
          const selected = formation.includes(f.id);
          return (
            '<button class="formation-card ' +
            (selected ? "chosen" : "") +
            '" data-go="formation:' +
            f.id +
            '" aria-pressed="' +
            selected +
            '" title="' +
            esc(f.description) +
            '"><img src="' +
            portrait(f.sprite || f.id, i) +
            '" alt=""><span><b>' +
            esc(f.name) +
            "</b><small>" +
            esc(f.role) +
            "</small></span><i>" +
            (f.required ? "◆" : selected ? "✓" : "+") +
            "</i></button>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function chooseMember(id) {
    if (state?.phase === "player" && state.chapter === briefIndex) {
      note("This squad is already deployed.");
      return;
    }
    const member = E.roster(briefIndex).find((x) => x.id === id);
    if (!member) return;
    if (formation.includes(id)) {
      if (member.required) {
        note("This fighter is required for the story objective.");
        return;
      }
      formation = formation.filter((v) => v !== id);
    } else if (formation.length < 3) formation.push(id);
    else {
      note("Remove a fighter to free a slot.");
      return;
    }
    const before = dlg.scrollTop;
    brief(briefIndex);
    dlg.scrollTop = before;
  }
  function adventures() {
    const stories = [
      ["Branching campaign","The Breakwater Line","Command both fronts","breakwater","fields/voyage0.webp"],
      ...(SagaRoutes.get("buu")?[["Dragon Ball Z","Majin Buu Saga","Continue beyond Cell","buu",SagaRoutes.get("buu").banner]]:[]),
      ["Saga entry", "Planet Namek", "Start on Namek", "saga:6", "arc6.webp"],
      [
        "Saga entry",
        "The Android Warning",
        "Meet Future Trunks",
        "saga:9",
        "arc9.webp",
      ],
      ...SagaRoutes.all().filter(r=>r.key!=="breakwater"&&r.key!=="buu").map((r) => [
        "Side story",
        r.title,
        r.entry,
        r.key,
        r.banner,
      ]),
    ];
    const modes = [
      [
        "intermission",
        "bolt",
        "Intermission",
        SagaTraining.wallet(profile).available + " TP available",
      ],
      ["dojo", "book", "Turtle School Dojo", "Interactive training"],
      ["cup", "flag", "Capsule Cup", "Eight-team tournament"],
      ["versus", "swords", "Local Versus", "Two players · one device"],
      ["theater", "play", "Battle Theater", "Replays and highlights"],
      ["growth","star","Pilot skill trees","Levels and specializations"],
      ["lab","pin","Scenario lab","Build and share a crossover operation"],
    ];
    return (
      '<div class="adventures">' +
      stories
        .map(
          ([kind, title, button, action, pic]) =>
            '<button class="adventure" data-go="' +
            action +
            '">' + (action === "chronicle" ? SagaChronicle.artwork(art) : '<img src="'+art(pic)+'" alt="">') + '<span><small>' +
            kind +
            "</small><strong>" +
            title +
            "</strong><em>" +
            button +
            " ›</em></span></button>",
        )
        .join("") +
      '</div><div class="mode-strip">' +
      modes
        .map(
          ([go, icon, title, line]) =>
            '<button data-go="' +
            go +
            '">' +
            ic(icon) +
            "<span><b>" +
            title +
            "</b><small>" +
            line +
            "</small></span></button>",
        )
        .join("") +
      "</div>"
    );
  }
  let cinemaArc = 0,
    cinemaSlide = 0;
  function cinema(arcId, step = 0) {
    const start = stages.find((s) => s.arcIndex === arcId);
    if (!start || !unlocked(start.index)) {
      note("Open this chapter to watch its prologue.");
      return;
    }
    cinemaArc = arcId;
    cinemaSlide = step;
    const lines = SAGA_SCENES[arcId],
      line = lines[step],
      left = step % 2 === 0;
    openModal(
      '<div class="film"><div class="film-stage ' +
        (left ? "from-left" : "from-right") +
        '"><img class="film-bg" src="' +
        art("arc" + arcId + ".webp") +
        '" alt=""><img class="film-fighter" src="' +
        art("sprites/" + line[0] + ".webp") +
        '" alt="' +
        esc(line[1]) +
        '"><span class="film-label">CHAPTER ' +
        pad(arcId + 1) +
        " · PROLOGUE</span>" +
        closeBtn +
        '</div><div class="film-dialogue"><div class="eyebrow">' +
        esc(line[1]) +
        "</div><p>" +
        esc(line[2]) +
        '</p><div class="film-controls"><span>' +
        pad(step + 1) +
        " / " +
        pad(lines.length) +
        "</span>" +
        (step ? btn("Back", "cinemaback") : "") +
        btn(
          step === lines.length - 1 ? "Prepare squad" : "Continue",
          "cinemanext",
          "primary",
        ) +
        (step < lines.length - 1
          ? '<button class="logbtn" data-go="episode:' +
            start.index +
            '">Skip scene</button>'
          : "") +
        "</div></div></div>",
      "cinema",
    );
  }
  function cinemaNext() {
    const start = stages.find((s) => s.arcIndex === cinemaArc);
    if (cinemaSlide + 1 >= SAGA_SCENES[cinemaArc].length) brief(start.index);
    else cinema(cinemaArc, cinemaSlide + 1);
  }
  function routeHub(id = "voyage") {
    const r = SagaRoutes.get(id);
    if (!r) return;
    teardown();
    view = id;
    nav();
    if(id==="breakwater"){
      S.scene("chronicle");
      closeBreakwater=SagaBreakwater.open({app,profile,art,save:persist,home,brief:i=>routeBrief(id,i)});
      window.scrollTo(0,0);
      return;
    }
    S.scene(id);
    const cleared = profile[r.storage] || {};
    app.innerHTML =
      '<div class="crumb"><button data-go="home">Campaign</button> / Side stories</div><section class="voyage-head">' +
      (id === "chronicle" ? SagaChronicle.artwork(art) : id === "buu" ? '<img src="'+art(r.banner)+'" alt=""><span class="majin-cast" aria-hidden="true">'+["ssj3goku","majinbuu","kidbuu"].map(f=>'<img src="'+art("sprites/"+f+".webp")+'" alt="">').join("")+"</span>" : '<img src="'+art(r.banner)+'" alt="">') + '<div><div class="kicker">' +
      esc(r.region.toUpperCase()) +
      " · " +
      r.stages.length +
      " BATTLES</div><h1>" +
      esc(r.title) +
      "</h1><p>" +
      esc(r.blurb) +
      '</p></div></section><div class="section-head"><div><div class="eyebrow">' +
      esc(r.log) +
      "</div><h2>" +
      esc(r.levels) +
      '</h2></div><div class="progress-caption">' +
      Object.keys(cleared).length +
      " / " +
      r.stages.length +
      ' cleared</div></div><div class="voyage-grid">' +
      r.stages
        .map((m, i) => {
          const open = SagaRoutes.available(r, i, profile),
            resume =
              profile[r.slot]?.phase === "player" &&
              SagaRoutes.index(profile[r.slot]) === i;
          return (
            '<button class="port" data-go="routebrief:' +
            id +
            "/" +
            i +
            '" aria-disabled="' +
            !open +
            '"><img src="' +
            art(m.briefArt || m.field) +
            '" alt=""><div class="port-copy"><small>' +
            esc(r.chapter.toUpperCase()) +
            " " +
            pad(i + 1) +
            " · " +
            esc(m.location) +
            "</small><strong>" +
            esc(m.title) +
            "</strong><span>" +
            (cleared[i]
              ? "Cleared · replay"
              : resume
                ? "Resume battle"
                : open
                  ? "Prepare squad"
                  : "Locked") +
            "</span></div></button>"
          );
        })
        .join("") +
      "</div>";
    window.scrollTo(0, 0);
  }
  function routeBrief(id, i) {
    const r = SagaRoutes.get(id);
    if (!r) return;
    if (!SagaRoutes.available(r, i, profile)) {
      note(id==="breakwater"?"Return to the command map to select your active front.":"Finish the preceding battle first.");
      return;
    }
    if(id==="breakwater"){openModal(closeBtn+SagaBreakwater.briefMarkup(i,profile,art),"breakwater");return;}
    const m = r.stages[i],
      names = m.heroes.map(
        (id) => E.fighters().find((f) => f.id === id)?.name || id,
      );
    if (m.operation) {
      const screen = SagaChronicle.briefing({stage:m,index:i,art,close,
        series:id==="buu"?r.title:r.region,chapter:r.chapter,
        launch:{resume:profile[r.slot]?.phase==="player" && SagaRoutes.index(profile[r.slot])===i,start:()=>startRoute(id,i)}});
      openModal(closeBtn+screen.html,"chronicle");
      screen.bind(body);
      return;
    }
    modal(
      esc(r.title) + " · " + esc(r.chapter) + " " + pad(i + 1),
      esc(m.title),
      '<img class="ending-art" src="' +
        art(m.briefArt || m.field) +
        '" alt=""><p>' +
        esc(m.intro) +
        '</p><div class="briefline"><b>' +
        esc(r.team) +
        "</b>" +
        names.map(esc).join(" · ") +
        '</div><div class="briefline"><b>TACTICS</b>' +
        esc(m.tactic) +
        "</div>" +
        btn(
          profile[r.slot]?.phase === "player" &&
            SagaRoutes.index(profile[r.slot]) === i
            ? "Resume battle"
            : "Enter battle",
          "routefight:" + id + "/" + i,
          "primary",
          "swords",
        ),
    );
  }
  function startRoute(id, i, retry = false) {
    const match = SagaRoutes.prepare(id, i, profile, retry);
    if (match) {
      state = match;
      if (!state.stats.actions){E.applyLore(state,profile);E.sortie(state);configureDefense();}
      save();
      battle();
    }
  }
  function routeResult() {
    const r = SagaRoutes.of(state),
      i = SagaRoutes.index(state),
      m = r.stages[i],
      won = state.phase === "won",
      final = i === r.stages.length - 1;
    if(r.key==="breakwater"){
      const d=SagaBreakwater.debrief(state,profile);
      modal("The Breakwater Line · "+(won?"Dispatch":"Defeat"),esc(d.title),
        '<img class="ending-art" src="'+art(m.field)+'" alt=""><p>'+esc(d.text)+'</p><p>'+esc(d.detail)+'</p><div class="row">'+
        btn(d.next,won?r.key:"retry","primary")+(won?btn("Challenge a friend","bwshare"):btn("Return to command map",r.key))+'</div>',"result");
      return;
    }
    modal(
      esc(r.title) + " · " + (won ? "Battle cleared" : "Defeat"),
      esc(won ? (final ? r.finish : "Victory at " + m.location) : r.retry),
      '<img class="ending-art" src="' +
        art(m.briefArt || m.field) +
        '" alt=""><p>' +
        esc(won ? m.outro.replace("{escort}",state.units.find(u => u.id === state.operation?.carrier)?.name || "The rescue party") : state.result) +
        '</p><div class="row">' +
        (won && !final
          ? btn(
              "Next " + r.chapter.toLowerCase(),
              "routebrief:" + r.key + "/" + (i + 1),
              "primary",
              "play",
            )
          : btn(won ? r.log : "Try again", won ? r.key : "retry", "primary")) +
        btn(won ? "Replay battle" : "Return to story", won ? "retry" : r.key) +
        "</div>",
      "result",
    );
  }
  function cupHub() {
    teardown();
    view = "cup";
    nav();
    SagaCup.open({
      app,
      profile,
      save: persist,
      art,
      home,
      startBattle: (s) => {
        state = s;
        if (!state.stats.actions) E.sortie(state);
        save();
        battle();
      },
    });
    window.scrollTo(0, 0);
  }
  function cupResult() {
    const run = SagaCup.finish(state, { profile, save: persist }),
      win = state.phase === "won";
    modal(
      "Capsule Cup · " + esc(state.mission.title),
      run?.phase === "champion"
        ? "Capsule Cup champions!"
        : win
          ? "Through to the next round"
          : "Eliminated",
      "<p>" +
        esc(state.result) +
        '</p><div class="record"><div><b>' +
        state.round +
        "</b>Rounds</div><div><b>" +
        state.stats.damage +
        "</b>Damage dealt</div></div>" +
        btn("Tournament bracket", "cup", "primary", "flag"),
      "result",
    );
  }
  function showcases() {
    const samples = SagaShowcase.entries
      .map(
        (m) =>
          '<button class="showcase-choice" data-go="showcase:' +
          m.id +
          '"><span>' +
          m.heroes
            .map(
              (id) => '<img src="' + art("faces/" + id + ".webp") + '" alt="">',
            )
            .join("") +
          "</span><div><small>" +
          esc(m.group.toUpperCase()) +
          " COMBO</small><b>" +
          esc(m.name) +
          "</b><p>" +
          esc(m.tip) +
          "</p></div></button>",
      )
      .join("");
    modal(
      "Practice sortie",
      "Try a combo",
      '<p>Start with full energy and 90 Spirit. These practice fights have a separate checkpoint.</p><div class="showcase-options">' +
        samples +
        "</div>" +
        (profile.showcaseBattle?.phase === "player"
          ? btn("Resume practice", "showcaseresume")
          : ""),
    );
  }
  function startShowcase(id, resume = false) {
    const m = SagaShowcase.entries.find((v) => v.id === id);
    if (!m) return;
    state = resume ? profile.showcaseBattle : SagaShowcase.create(id);
    save();
    battle();
    SagaOrders.open(m.group);
    hint = m.tip;
    draw();
  }
  function replayMeta(s) {
    return s.friendChallenge ? {slot:"friend",mode:"Friend challenge",title:s.mission.title} : s.simulation ? {slot:"lab",mode:"Scenario lab",title:s.mission.title} : s.showcase
      ? { slot: "showcase", mode: "Practice sortie", title: s.mission.title }
      : undefined;
  }
  function theater(id) {
    teardown();
    view = "theater";
    nav();
    S.scene("home");
    SagaReplays.open({ app, art, home, id: id || null });
    window.scrollTo(0, 0);
  }
  function configureDefense() {
    if (
      !state?.sortie ||
      state.versus ||
      state.reactionPending ||
      state.phase !== "player"
    )
      return;
    const mode = state.showcase ? "auto" : profile.defenseMode || "ask";
    const defaults = {};
    for (const u of state.units.filter((u) => u.team === "hero")) {
      const choice = profile.defenseDefaults?.[u.fighterId || u.id];
      if (choice) defaults[u.id] = choice;
    }
    E.configureReactions(state, { mode, defaults });
  }
  function reactionModal() {
    if (!state?.reactionPending || busy) return;
    const scroll =
      dlg.open && dlg.dataset.kind === "reactions" ? dlg.scrollTop : 0;
    modal(
      "Enemy phase · Round " + pad(state.round),
      "Defender responses",
      SagaDefenseMenu.markup(state, face),
      "reactions",
    );
    dlg.scrollTop = scroll;
  }
  async function resolveDefense() {
    if (!state.reactionPending || busy) return;
    const order = SagaDefenseMenu.order(),
      automatic = SagaDefenseMenu.automatic();
    close();
    await perform("resolve-reactions", null, { order, automatic });
  }
  function help() {
    modal(
      "Field manual",
      "How to play",
      '<div class="manual"><h3>Choose a fighter, then issue an order</h3><p>Select a friendly sprite or portrait. Each fresh sortie gives every fighter one optional move and one major action per player phase. A major action ends that fighter’s activation. Wait passes it.</p><h3>Move before attacking</h3><p>Choose Move and a highlighted hex. You can undo that move before another action. Stationary techniques require you to hold position. Techniques marked After move can fire from your new tile.</p><h3>Read the forecast</h3><p>Open Attack, Solo combo or Team combo, choose a technique and a target, then review projected damage, energy and action costs. Execute commits the attack. Close range and ally marks improve accuracy. Cover makes the target harder to hit. A critical deals 1.4× damage, and Guard prevents criticals. You can skip the battle scene or choose Map only in the forecast.</p><h3>Set up a combination</h3><p>Solo combos chain several hits from one fighter. Team combos need 70 shared Spirit, the indicated formation and one action from each partner. A pincer puts the enemy between the partners. A tandem keeps the partners close together.</p><h3>Protect the squad</h3><p>Enemy threats cover the marked red hexes. Ridges provide cover, Spirit commands build power, and Support offers healing, protection or an opening for another fighter. Check the battle objective for special win conditions.</p><p class="shortcuts"><b>Keyboard</b> · Number keys choose the visible order · Arrow keys cycle targets · Enter selects · Esc returns.</p></div>' +
        btn("Got it", "close", "primary"),
      "help",
    );
  }
  let incomingPassport = null;
  function transfer(incoming = null, problem = "") {
    incomingPassport = incoming;
    modal(
      "Game options",
      "Transfer progress",
      '<p>Transfer episode clears, best ranks, mastery medals and pilot experience. Matching XP receipts count once. Pilots with a local skill build keep it when records merge.</p><div class="row">' +
        btn("Export progress", "exportpass", "primary") +
        '<label class="btn">Choose progress file<input id="passport" type="file" accept=".json,application/json" class="visually-hidden"></label></div>' +
        (problem
          ? '<div class="briefline">' + esc(problem) + "</div>"
          : incoming
            ? '<div class="briefline"><b>READY TO MERGE</b>' +
              incoming.count +
              " recognized battle results.</div>" +
              btn("Merge results", "mergepass", "primary")
            : ""),
      "transfer",
    );
  }
  function defenseSetting() {
    return (
      '<label class="settingsrow"><span><b>Enemy-phase responses</b><small>Brace, evade or counter incoming attacks</small></span><select id="defense-mode">' +
      [
        ["ask", "Choose each phase"],
        ["auto", "Remembered orders"],
        ["off", "Standard defense"],
      ]
        .map(
          ([id, n]) =>
            '<option value="' +
            id +
            '" ' +
            ((profile.defenseMode || "ask") === id ? "selected" : "") +
            ">" +
            n +
            "</option>",
        )
        .join("") +
      "</select></label>"
    );
  }
  function settings() {
    modal(
      "Options",
      "Game options",
      defenseSetting() +
        '<div class="settingsrow"><div><b>Game audio</b><small>Master audio on this device</small></div><button class="mutebtn toggle" data-go="toggle:sound">' +
        (profile.sound ? "On" : "Off") +
        '</button></div><div class="settingsrow"><div><b>Arcade score</b><small>' +
        esc(S.title()) +
        ' · adaptive original music</small></div><button class="mutebtn toggle" data-go="toggle:music">' +
        (profile.music ? "On" : "Off") +
        '</button></div><div class="settingsrow"><div><b>Fast battles</b><small>Shorter pauses between attacks</small></div><button class="mutebtn toggle" data-go="toggle:fast">' +
        (profile.fast ? "On" : "Off") +
        "</button></div>" +
        '<label class="settingsrow"><b>Master volume</b><input type="range" id="mix-volume" min="0" max="100" value="' +
        Math.round((profile.volume ?? 0.65) * 100) +
        '"></label>' +
        btn("Done", "close", "primary") +
        btn("Transfer progress", "transfer", "secondary", "book"),
      "settings",
    );
  }
  const helpCards = [
    [
      "Action economy",
      "Each fighter can move once before taking a major action. Check the stationary tag before moving a ranged specialist.",
    ],
    [
      "Terrain & threat",
      "Ridges soften incoming damage. Focusing on water recovers extra Ki. Red telegraphs show the next attack.",
    ],
    [
      "Training & mastery",
      "Clear chapters to earn equippable lessons. Replay a cleared battle for a higher rank by finishing quickly and protecting your team.",
    ],
  ];
  function guide() {
    teardown();
    view = "guide";
    nav();
    const roster = E.fighters(),
      packs = [...new Set(roster.map((f) => f.packId))];
    const sections = packs
      .map((id) => {
        const members = roster.filter((f) => f.packId === id);
        return (
          '<div class="section-head"><div><div class="eyebrow">Fighter library</div><h2>' +
          esc(members[0].packName || id) +
          '</h2></div><div class="progress-caption">' +
          members.length +
          ' fighters</div></div><div class="roster">' +
          members
            .map(
              (f) =>
                '<button class="fighter" data-go="fighter:' +
                esc(f.id) +
                '"><img loading="lazy" src="' +
                portrait(f.sprite, 23) +
                '" alt=""><span>' +
                esc(f.name) +
                "</span></button>",
            )
            .join("") +
          "</div>"
        );
      })
      .join("");
    app.innerHTML =
      '<div class="page-head"><div><div class="eyebrow">Saga Tactics</div><h1 class="page-title">Field guide</h1></div>' +
      '<div class="row">'+btn("Compare fighters","comparison","primary","swords")+btn("How to play", "help", "secondary", "book") + '</div></div><div class="guidegrid">'  +
      helpCards
        .map(
          (a) =>
            '<div class="panel guidebox"><h3>' +
            a[0] +
            "</h3><p>" +
            a[1] +
            "</p></div>",
        )
        .join("") +
      "</div>" +
      sections;
    window.scrollTo(0, 0);
  }
  function fighterDossier(id) {
    const f = E.fighters().find((v) => v.id === id);
    if (!f) return;
    const stage = stages.find((m) => m.enemy === id),
      kit = f.kit,model=SagaLore.build(id,{exhibition:true});
    modal(
      esc(f.packName || f.packId) + " · " + esc(f.role),
      esc(f.name),
      '<div class="fighter-profile"><img src="' +
        art("sprites/" + f.sprite + ".webp") +
        '" alt=""><div><p>' +
        esc(f.description) + '</p><div class="briefline"><b>'+esc(model.era)+'</b>'+esc(model.reason)+'</div><div class="briefline"><b>TECHNIQUES</b>'  +
        [kit.strike, kit.blast, kit.beam, kit.ultimate].map(esc).join(" · ") +
        '</div><div class="briefline"><b>TEAM SUPPORT</b>' +
        esc(kit.supportName) +
        '</div></div></div><div class="row">' +
        btn("Compare fighter","comparison:"+id+"/luffy","primary","swords")+ (SagaGrowth.sheet(profile,id)?btn("Skill tree","growth:"+id):"")+btn("Team exhibition", "draft", "secondary") +
        (stage ? btn("Story encounter", "dossier:" + stage.index) : "") +
        "</div>",
    );
  }
  function dossier(i) {
    const m = stages[i];
    modal(
      "Fighter dossier · Battle " + pad(i + 1),
      m.foe,
      '<img class="resultportrait" src="' +
        portrait(m.enemy, i) +
        '" alt=""><p>' +
        m.intro +
        '</p><div class="briefline"><b>SIGNATURE TECHNIQUES</b>' +
        m.techniques.join(" · ") +
        "</div>" +
        btn("Chapter battles", "arc:" + m.arcIndex, "primary"),
    );
  }
  function start(i) {
    if (!unlocked(i)) return;
    if (
      !state ||
      state.exhibition ||
      state.chapter !== i ||
      state.phase !== "player"
    ) {
      const team = formationIndex === i ? formation : profile.formations?.[i];
      if (team && team.length < 2) {
        note("Select at least two fighters.");
        return;
      }
      const lesson = lessons(i).find((l) => l.id === profile.lesson);
      state = E.create(i, lesson?.id || null, team);E.applyLore(state,profile);
      SagaTraining.apply(state, profile);
      E.sortie(state);
      if (
        profile.deployments?.[i] &&
        !SagaDeployment.arrange(state, profile.deployments[i])
      )
        note("Squad changed. Using the original formation.");
      SagaMastery.begin(state);
      configureDefense();
      profile.formations ??= {};
      profile.formations[i] = state.units
        .filter((u) => u.team === "hero")
        .map((u) => u.fighterId || u.id);
      save();
    }
    battle();
  }
  let draftMode = "solo";
  function draft(mode = "solo") {
    teardown();
    view = "draft";
    draftMode = mode === "versus" ? "versus" : "solo";
    nav();
    S.scene("exhibition");
    SagaDraft.setup(
      draftMode === "versus" ? profile.versusDraft : profile.draft,
      draftMode,
    );
    renderDraft();
    window.scrollTo(0, 0);
  }
  function renderDraft() {
    const match =
      draftMode === "versus" ? profile.versusBattle : profile.exhibitionBattle;
    SagaDraft.render(
      app,
      !!match && ["player", "handoff"].includes(match.phase),
    );
  }
  function saveDraft() {
    profile[draftMode === "versus" ? "versusDraft" : "draft"] =
      SagaDraft.config();
    persist();
  }
  function launchMatch(rematch) {
    const config = rematch || SagaDraft.config();
    if (config.heroes.length < 2 || config.enemies.length < 2) {
      note("Draft at least two fighters for each team.");
      return;
    }
    const hotseat = draftMode === "versus" && !rematch;
    state = hotseat ? SagaVersus.create(config) : E.createExhibition(config);
    E.applyLore(state);
    E.sortie(state);
    state.draftConfig = config;
    profile[hotseat ? "versusDraft" : "draft"] = config;
    save();
    battle();
  }
  function versusScreen() {
    teardown();
    view = "battle";
    nav();
    const v = SagaVersus.view(state),
      team = v.teams[v.finished ? (v.winner ?? v.side) : v.side];
    const heading = v.finished
      ? v.winner == null
        ? "A hard-fought draw"
        : v.winningLabel + " wins!"
      : "Pass to " + v.label;
    const line = v.finished
      ? v.teams
          .map((t) => t.name + " · " + t.hp + "/" + t.maxHp + " HP")
          .join("  /  ")
      : "Your squad has the field. Take the device, then begin your turn.";
    app.innerHTML =
      '<section class="versus-handoff"><img class="vs-backdrop" src="' +
      art("arc" + stages[state.chapter].arcIndex + ".webp") +
      '" alt=""><div class="vs-info"><div class="kicker">LOCAL VERSUS · ' +
      (v.finished ? "MATCH COMPLETE" : "ROUND " + pad(v.round)) +
      "</div><h1>" +
      esc(heading) +
      "</h1><p>" +
      esc(line) +
      '</p><div class="row">' +
      (v.finished
        ? btn("Rematch · switch initiative", "vsrematch", "primary", "swords")
        : btn("Begin turn", "vsclaim", "primary", "play")) +
      btn("Team select", "versus") +
      (v.finished ? btn("Save card", "battlecard") : "") +
      '</div></div><div class="handoff-party">' +
      team.fighters
        .map(
          (u) =>
            '<img src="' +
            art(
              "sprites/" +
                (u.form === "Kaio-ken" ? "kaioken" : u.sprite) +
                ".webp",
            ) +
            '" alt="' +
            esc(u.name) +
            '">',
        )
        .join("") +
      "</div></section>";
    window.scrollTo(0, 0);
  }
  function deployment(i) {
    if (!unlocked(i)) return;
    if (formationIndex !== i || formation.length < 2) {
      note("Select two or three fighters before opening the deployment map.");
      return;
    }
    if (state?.chapter === i && state.phase === "player") {
      note("This squad is already deployed.");
      return;
    }
    const selected = lessons(i).find((l) => l.id === profile.lesson),
      preview = E.create(i, selected?.id || null, formation);
    E.applyLore(preview,profile);SagaTraining.apply(preview, profile);
    teardown();
    view = "deployment";
    nav();
    function store(p) {
      profile.deployments ??= {};
      profile.deployments[i] = p;
      persist();
    }
    SagaDeployment.open({
      app,
      state: preview,
      prior: profile.deployments?.[i],
      art,
      back: () => {
        home();
        brief(i);
      },
      done: (p) => {
        store(p);
        home();
        brief(i);
      },
      launch: (p) => {
        store(p);
        start(i);
      },
    });
    window.scrollTo(0, 0);
  }
  function growth(id,back=()=>intermission(null)){
    teardown();view="growth";nav();S.scene("home");SagaGrowth.open({app,profile,save:persist,art,home:back,id:id||undefined});
  }
  function comparison(left,right,back=guide){
    teardown();view="comparison";nav();S.scene("exhibition");
    SagaLoreDesk.open({app,art,home,back,left:left||undefined,right:right||undefined});window.scrollTo(0,0);
  }
  function intermission(returnEpisode){
    teardown();view="intermission";nav();S.scene("home");const i=Number.isInteger(returnEpisode)?returnEpisode:current();
    SagaCommandDeck.open({app,profile,art,episode:i,act:(action,id)=>{
      if(action==="home")return home();
      if(action==="brief"){home();return brief(i);}
      if(action==="training")return trainingHall(i);
      if(action==="growth")return growth(id,()=>intermission(i));
      if(action==="comparison")return comparison(null,null,()=>intermission(i));
      if(action==="theater")return theater();
    }});
    window.scrollTo(0,0);
  }
  function trainingHall(returnEpisode) {
    teardown();
    view = "intermission";
    nav();
    S.scene("home");
    SagaTraining.open({
      app,
      profile,
      save: persist,
      art,
      home: () => {
        home();
        if (Number.isInteger(returnEpisode) && unlocked(returnEpisode))
          brief(returnEpisode);
      },
    });
    window.scrollTo(0, 0);
  }
  function dojo() {
    teardown();
    view = "dojo";
    nav();
    S.scene("dojo");
    SagaDojo.open({ app, profile, save: persist, art, home });
    window.scrollTo(0, 0);
  }
  let watchEnemy = "", closeLab = null,closeBreakwater=null;
  function labHub() {
    teardown();view="lab";nav();S.scene("chronicle");
    closeLab=SagaLabUI.open({app,profile,save:persist,art,home,share:shareChallenge,
      start:s=>{state=s;save();battle();},resume:()=>{if(profile.labBattle?.phase==="player"){state=profile.labBattle;battle();}}});
    window.scrollTo(0,0);
  }

  function battle() {
    if (state?.versus && state.phase !== "player") {
      versusScreen();
      return;
    }
    teardown();
    view = "battle";
    nav();
    watchEnemy = "";
    if (!state.reactionConfig) configureDefense();
    const voyage = SagaRoutes.of(state),
      cupMatch = !!state.cup,
      exhibition = !!state.exhibition,
      stage = stages[state.chapter],
      m = exhibition
        ? {
            ...stage,
            ...state.mission,
            arc: voyage
              ? voyage.title
              : state.simulation ? "Scenario lab"
              : cupMatch
                ? "Capsule Cup"
                : "Team battle",
          }
        : stage;
    hint =
      !state.exhibition && state.chapter === 0 && state.round === 1
        ? "Move Goku into staff range, then open Attack. Check the forecast before committing."
        : state.width>=16 ? "Use Locate to find a fighter or objective. Choose Move to plot your approach." : "Select a fighter, then issue a unit command.";
    S.scene(
      (voyage?.key==="buu"&&state.routeIndex===8?"buu-final":voyage?.key) ||
        (cupMatch
          ? "cup"
          : state.versus
            ? "versus"
            : exhibition
              ? "exhibition"
              : m.arcIndex),
    );
    app.innerHTML =
      '<div class="crumb"><button data-go="' +
      (voyage
        ? voyage.key
        : state.simulation ? "lab"
        : cupMatch
          ? "cup"
          : state.versus
            ? "versus"
            : exhibition
              ? "draft"
              : "home") +
      '">' +
      (voyage || cupMatch || state.simulation
        ? "Adventures"
        : exhibition
          ? "Exhibition"
          : "Campaign") +
      '</button> / <button data-go="' +
      (voyage
        ? voyage.key
        : state.simulation ? "lab"
        : cupMatch
          ? "cup"
          : exhibition
            ? "draft"
            : "arc:" + m.arcIndex) +
      '">' +
      m.arc +
      '</button></div><div class="page-head battle-header"><div><div class="eyebrow">' +
      (exhibition
        ? voyage
          ? voyage.region +
            " · Battle " +
            (SagaRoutes.index(state) + 1) +
            "/" +
            voyage.stages.length
          : cupMatch
            ? "Tournament match"
            : state.versus
              ? SagaVersus.view(state).label + " · Human turn"
              : state.simulation ? "Custom operation · Seed " + state.labDesign.seed : "Free battle"
        : "Battle " + pad(state.chapter + 1) + " / " + stages.length) +
      "</div><h1>" +
      esc(m.title) +
      '</h1></div><span id="round" class="roundpill"></span></div><div class="battle-grid"><div class="battle-left"><div class="stageframe"><div class="canvaswrap"><canvas id="board" tabindex="0" aria-label="Tactical hex battlefield. Right-click a fighter or press I to inspect. Use commands and the target selector beneath the battlefield for keyboard play."></canvas><div class="mapbadge">' +
      ic("pin") +
      m.location.toUpperCase() +
      '</div><div class="camera"><button data-go="zoom:out" title="Zoom out" aria-label="Zoom out">−</button><button data-go="zoom:reset" title="Fit board">Fit</button><button data-go="zoom:in" title="Zoom in" aria-label="Zoom in">+</button></div><div class="battle-status" id="status" aria-live="polite"></div></div></div><div class="board-foot"><div id="board-call" class="board-call"></div><div class="legend"><b>◇</b> THREAT &nbsp; <i>◇</i> TARGET</div></div><div class="actionhead"><h2 id="commandtitle">Commands</h2><button class="mutebtn" data-go="command:end">' +
      ic("end") +
      ' End turn</button></div><div id="commands" class="commands"></div><p class="actionhint" id="actionhint"></p></div><aside class="side"><div id="team" class="panel hudbox"></div><div id="foe" class="panel hudbox intent"></div><div class="panel hudbox obj"><div class="subhead">Battle objective ' +
      ic("flag") +
      '</div><p id="objective"></p></div><div class="row"><button class="mutebtn" data-go="log">' +
      ic("log") +
      ' Battle log</button><button class="mutebtn" data-go="restart">Retry</button></div></aside></div>';
    if(state.width>=16)document.querySelector(".stageframe").insertAdjacentHTML("afterend",
      '<div class="large-map-tools"><span>'+state.width+' × '+state.height+'</span><label>Locate <select id="wide-target" aria-label="Locate a fighter or objective on the map"></select></label><button class="mutebtn" data-go="mapfit">Fit map</button></div>');
    const inspect = document.createElement("div");
    inspect.className = "tile-inspect";
    inspect.hidden = true;
    document.querySelector(".canvaswrap").append(inspect);
    SagaOrders.shell();
    arena = window.DBArena.mount(document.querySelector("#board"), {
      onInspect: id => !busy && SagaPilotInspect.open({state,id,face}),
      onCell: (q, r) => boardClick(q + "," + r),
      onHover: (q, r, detail) => {
        if (q == null || busy) {
          inspect.hidden = true;
          return;
        }
        const id = q + "," + r,
          forecasts = E.intent(state).threats.filter((t) =>
            t.targets.includes(id),
          ),
          move = aim ? available().find((m) => m.id === aim) : null;
        const damage =
          move?.strength && move.targets.includes(id)
            ? E.preview(state, move.id, id)
            : null;
        inspect.textContent =
          (detail || tileName(id)) +
          (damage !== null ? " · " + damage + " damage" : "") +
          (forecasts.length
            ? " · " + forecasts.map((t) => t.name).join(" + ")
            : "");
        inspect.hidden = false;
      },
    });
    draw();
    window.scrollTo(0, 0);
    if (state.reactionPending) reactionModal();
  }
  function unitCard(u, team) {
    const active = team ? u.id === state.active : u.id === watchEnemy,
      ap = u.ap,
      max = u.maxAp;
    return (
      '<div class="pilot-row"><button class="unitcard ' +
      (active ? "active" : "") +
      '" data-go="' +
      (team ? "unit:" + u.id : "enemy:" + u.id) +
      '"><img src="' +
      face(u) +
      '" alt=""><div class="unitinfo"><div class="unit-title">' +
      (u.fighterId === "goku" && u.form === "Kaio-ken"
        ? "Kaio-ken Goku"
        : esc(u.name)) +
      (team ? "<em>" + ap + "/" + max + " AP</em>" : "") +
      '</div><div class="hpmeta"><span>HP</span><span>' +
      u.hp +
      " / " +
      u.maxHp +
      '</span></div><div class="meter ' +
      (team ? "" : "enemy") +
      '"><i style="width:' +
      (100 * u.hp) / u.maxHp +
      '%"></i></div>' +
      (team
        ? '<div class="ki">' +
          esc((u.kit?.resource || "Ki").toUpperCase()) +
          " " +
          Array.from(
            { length: u.maxKi },
            (_, i) => '<i class="' + (i < u.ki ? "on" : "") + '"></i>',
          ).join("") +
          "</div>"
        : "") +
      '</div></button><button type="button" class="pi-open" data-go="inspect:' + esc(u.id) +
      '" aria-label="Inspect ' + esc(u.name) + '" title="Inspect fighter"><svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="8" cy="8" r="5.25"/><path d="m12 12 5 5"/></svg></button></div>'
    );
  }
  let targetCursor = 0,
    undoState = null,
    pendingForecast = null,
    firePlan = null;
  function plotAttack(weapon, foe) {
    if (busy || view !== "battle" || state.phase !== "player" || state.reactionPending) return;
    aim="";
    firePlan=SagaFireControl.create(state,weapon,foe || watchEnemy);
    draw();
    if (firePlan?.selected) arena.setHover?.(firePlan.selected);
  }
  function selectOrigin(cell) {
    if (!firePlan?.routes.some(r=>r.cell===cell)) return;
    firePlan.selected=cell;
    draw();
    arena.setHover?.(cell);
  }
  async function reviewAttackPlan() {
    if (!firePlan || busy) return;
    const plan=firePlan, pilot=state.active, round=state.round, token=epoch;
    const old=state.units.find(u=>u.id===pilot).cell;
    if (!plan.routes.some(r=>r.cell===plan.selected)) return;
    firePlan=null;
    if (old!==plan.selected) await perform("move",plan.selected);
    if (epoch!==token || state.active!==pilot || state.round!==round || state.phase!=="player" || state.reactionPending) return;
    const attack=E.moves(state).find(m=>m.id===plan.weapon && m.enabled && m.targets.includes(plan.foeCell));
    if (!attack) { draw(); return; }
    aim=attack.id;
    targetCursor=attack.targets.indexOf(plan.foeCell);
    draw();
    chooseTarget(attack.id,plan.foeCell);
  }
  function chooseTarget(id, cell) {
    if (!id || busy) return;
    const move = E.moves(state).find((m) => m.id === id);
    if (!move?.enabled || !move.targets.includes(cell)) {
      note(move?.reason || "Choose a highlighted target.");
      return;
    }
    if (id === "move") {
      perform(id, cell);
      return;
    }
    pendingForecast = { id, cell, active: state.active, round: state.round };
    const options = [
      ["all", "Full animation"],
      ["special", "Signature attacks"],
      ["map", "Map only"],
    ];
    modal(
      "Battle forecast",
      esc(move.name),
      SagaForecast.build(state, move, cell, face) +
        SagaSupportOrders.followup(state, move, cell) +
        '<label class="scene-setting">Battle scenes<select id="scene-mode">' +
        options
          .map(
            ([v, n]) =>
              '<option value="' +
              v +
              '" ' +
              ((profile.sceneMode || "all") === v ? "selected" : "") +
              ">" +
              n +
              "</option>",
          )
          .join("") +
        '</select></label><div class="row">' +
        btn("Execute", "execute", "primary", "swords") +
        btn("Back to targeting", "forecastback") +
        "</div>",
      "forecast",
    );
  }
  function issue() {
    const f = pendingForecast;
    if (!f || busy || state.active !== f.active || state.round !== f.round)
      return;
    const support = document.getElementById("support-follow")?.value || "";
    pendingForecast = null;
    close();
    perform(f.id, f.cell, null, support);
  }

  const available = () => E.moves(state).filter((m) => m.id !== "end");
  function draw(presentation) {
    if (view !== "battle") return;
    const shown = presentation || state,
      u = shown.units.find((u) => u.id === shown.active),
      foes = shown.units.filter((u) => u.team === "enemy"),
      intent = E.intent(shown),
      moves = available(),
      m = moves.find((x) => x.id === aim),
      targets = m?.targets || [];
    arena.setState(presentation || state, {
      targets:firePlan?firePlan.routes.map(r=>r.cell):targets,
      mode: firePlan || aim === "move" ? "move" : aim ? "attack" : null,
      threats:
        shown.phase === "player"
          ? watchEnemy && !aim
            ? (intent.threats || []).find((t) => t.actor === watchEnemy)
                ?.targets || []
            : intent.targets
          : [],
    });
    document.querySelector("#round").textContent =
      "ROUND " + pad(state.round) + " / " + pad(state.maxRounds);
    document.querySelector("#team").innerHTML =
      '<div class="subhead">Your fighters ' +
      ic("swords") +
      "</div>" +
      shown.units
        .filter((u) => u.team === "hero")
        .map((u) => unitCard(u, true))
        .join("") +
      '<div class="spirit"><div class="hpmeta"><span>SPIRIT</span><span>' +
      state.rage +
      " / " +
      state.maxRage +
      '</span></div><div class="meter"><i style="width:' +
      state.rage +
      '%"></i></div></div>';
    const foe =
      foes.find((f) => f.id === watchEnemy && f.hp > 0) ||
      foes.find((f) => f.hp > 0) ||
      foes[0];
    const threat = (intent.threats || [intent]).find((t) => t.actor === foe.id);
    document.querySelector("#foe").innerHTML =
      '<div class="subhead">Rival squad ' +
      ic("target") +
      "</div>" +
      foes.map((f) => unitCard(f, false)).join("") +
      '<div class="enemy-intent"><div class="subhead">' +
      esc(foe.name) +
      " · next action</div><h3>" +
      esc(threat?.name || "Interrupted") +
      "</h3><p>" +
      esc(threat?.description || "No attack queued.") +
      (threat?.damage ? " <b>" + threat.damage + " base damage.</b>" : "") +
      "</p></div>";
    if (shown.rolls && threat?.damage && !state.versus) {
      const odds = E.threatOdds(shown, threat, u.id),
        detail = document.createElement("p");
      detail.className = "defender-odds";
      detail.textContent = odds
        ? u.name +
          " here: " +
          odds.accuracy +
          "% hit · " +
          odds.critical +
          "% crit on hit · " +
          odds.normal +
          " normal damage."
        : u.name + " is outside this attack’s marked area.";
      document.querySelector(".enemy-intent").append(detail);
    }
    if (state.versus) {
      const v = SagaVersus.view(state);
      const plan = document.querySelector(".enemy-intent");
      if (plan)
        plan.innerHTML =
          '<div class="subhead">Human opponent</div><h3>' +
          esc(v.teams[1 - v.side].name) +
          "</h3><p>" +
          esc(foe.role) +
          " · " +
          foe.ki +
          "/" +
          foe.maxKi +
          " " +
          esc(foe.kit?.resource || "Ki") +
          "</p>";
      document.querySelector("#team .subhead").textContent =
        v.label + " · Active squad";
    }
    document.querySelector("#objective").textContent = E.objective(state);
    const locator=document.querySelector("#wide-target");
    if(locator){
      const option=(id,name)=>'<option value="'+esc(id)+'">'+esc(name)+'</option>';
      const coords=id=>{const [q,r]=id.split(",").map(Number);return String.fromCharCode(65+q)+(r+1);};
      const objectives=shown.cells.filter(c=>c.opTile||c.opSpawn);
      locator.innerHTML='<option value="">Choose a location</option>'+
        (objectives.length?'<optgroup label="Objectives and arrivals">'+objectives.map(c=>option(c.id,coords(c.id)+" · "+(c.opTile?.label||c.opSpawn?.label||"Arrival"))).join("")+'</optgroup>':"")+
        '<optgroup label="Fighters">'+shown.units.filter(v=>v.hp>0).map(v=>option(v.cell,coords(v.cell)+" · "+v.name)).join("")+'</optgroup>';
      locator.disabled=busy;
    }
    if (state.operation) {
      let tracker=document.querySelector(".chronicle-tracker");
      if (!tracker) {
        tracker=document.createElement("div");
        tracker.className="chronicle-tracker";
        document.querySelector("#objective").after(tracker);
      }
      tracker.innerHTML=SagaChronicle.live(state);
    }
    if (state.mastery) {
      const box = document.querySelector("#objective").parentElement;
      box.querySelector(".mastery-note")?.remove();
      box.insertAdjacentHTML(
        "beforeend",
        masteryPanel(
          state,
          state.mastery.earned ? "Secured · win to claim" : "Optional mastery",
        ),
      );
    }
    SagaOrders.draw({
      state: shown,
      u,
      moves: E.moves(state),
      busy,
      aim,
      ic,
      esc,
      face,
      undo: !!undoState && undoState.active === state.active,
    });
    document.querySelector("#board-call").innerHTML = firePlan ? SagaFireControl.controls(firePlan) : m
      ? '<div class="target-choices"><span>' +
        esc(m.name) +
        '</span><select id="target" aria-label="Choose target hex">' +
        targets
          .map(
            (id, i) =>
              '<option value="' +
              id +
              '" ' +
              (i === targetCursor ? "selected" : "") +
              ">" +
              esc(
                tileName(id) +
                  (m.strength
                    ? " · " + E.preview(state, m.id, id) + " DMG"
                    : ""),
              ) +
              "</option>",
          )
          .join("") +
        '</select><button class="mutebtn" data-go="confirm">Confirm</button><button class="mutebtn" data-go="cancel">Cancel</button></div>'
      : busy
        ? "Resolving action…"
        : state.phase === "player"
          ? "<b>" +
            esc(u.name) +
            "</b> · " +
            u.ap +
            " action" +
            (u.ap === 1 ? "" : "s") +
            ' left <button type="button" class="mutebtn fc-open" data-go="firecontrol">Plan attack</button>'
          : esc(state.result);
    if (!busy && state.reactionPending) {
      document.querySelector("#commandtitle").textContent = "Enemy phase";
      document.querySelector("#commands").innerHTML = btn(
        "Choose responses",
        "responses",
        "primary",
        "guard",
      );
      document.querySelector("#board-call").textContent =
        "Enemy attacks are waiting for your response.";
    }
    document.querySelector("#actionhint").textContent = m
      ? m.description
      : hint;
  }
  function tileName(id) {
    if (state.operation) return DBArena.describeCell(state,id);
    const u = state.units.find((u) => u.cell === id && u.hp > 0),
      c = state.cells.find((c) => c.id === id);
    return (
      String.fromCharCode(65 + c.q) +
      (c.r + 1) +
      " · " +
      (u?.name || (c.special && !c.spent ? c.special : c.terrain))
    );
  }
  function command(id) {
    if (busy || state.phase !== "player") return;
    firePlan=null;
    const a = E.moves(state).find((m) => m.id === id);
    if (!a) return;
    if (!a.enabled) {
      hint = a.description + " " + a.reason;
      document.querySelector("#actionhint").textContent = hint;
      note(a.reason);
      return;
    }
    if (!a.requiresTarget) {
      perform(id);
      return;
    }
    aim = aim === id ? "" : id;
    targetCursor = 0;
    draw();
    if (aim) {
      arena.setHover?.(a.targets[0]);
      document.querySelector("#board").focus({ preventScroll: true });
    }
  }
  function boardClick(cell) {
    if (busy) return;
    if (firePlan) {
      if (firePlan.routes.some(r=>r.cell===cell)) selectOrigin(cell);
      else {
        const foe=state.units.find(u=>u.hp && u.cell===cell && u.team==="enemy");
        if (foe) plotAttack(firePlan.weapon,foe.id);
        else note("Choose a highlighted firing position or an enemy.");
      }
      return;
    }
    if (aim) {
      const m = available().find((m) => m.id === aim);
      if (m?.targets.includes(cell)) {
        chooseTarget(aim, cell);
        return;
      }
      note("Choose one of the highlighted hexes.");
      return;
    }
    const u = state.units.find((u) => u.hp && u.cell === cell);
    if (u?.team === "hero") {
      switchTo(u.id);
      return;
    }
    if (u?.team === "enemy") {
      watchEnemy = u.id;
      draw();
      hint = "Choose an attack, then select " + u.name + " to confirm.";
      document.querySelector("#actionhint").textContent = hint;
      return;
    }
    const move = available().find((x) => x.id === "move");
    if (move?.targets.includes(cell)) {
      aim = "move";
      targetCursor = move.targets.indexOf(cell);
      draw();
      arena.setHover?.(cell);
      hint = "Select the tile again to move.";
    }
  }
  function switchTo(id) {
    if (busy) return;
    firePlan=null;
    const u = state.units.find((x) => x.id === id);
    if (!u?.hp || !u.ap) {
      note("This fighter has no actions left this round.");
      return;
    }
    E.select(state, id);
    aim = "";
    save();
    draw();
  }
  function award() {
    const living = state.units.filter((u) => u.team === "hero");
    const alive = living.every((u) => u.hp > 0),
      fast = state.round <= Math.ceil(state.maxRounds * 0.55);
    const rank = alive && fast ? "S" : alive || fast ? "A" : "B";
    const old = profile.records[state.chapter],
      best = "SAB";
    state.trainingAward =
      (old ? 0 : 3) + (!old?.mastered && state.mastery?.earned ? 1 : 0);
    profile.records[state.chapter] = {
      rank:
        old && best.indexOf(old.rank) < best.indexOf(rank) ? old.rank : rank,
      rounds: Math.min(state.round, old?.rounds || Infinity),
      ...(old?.mastered || state.mastery?.earned ? { mastered: true } : {}),
    };
    state.rank = rank;
  }
  async function perform(id, cell, defense = null, support = "") {
    if (busy) return;
    const presentation = JSON.parse(JSON.stringify(state));
    const result = defense
      ? E.resolveReactions(state, defense.order, { auto: defense.automatic })
      : E.act(state, id, cell, {support});
    if (result.ok && defense) {
      if (defense.automatic) {
        profile.defenseMode = "auto";
        profile.defenseDefaults ??= {};
        for (const [unit, order] of Object.entries(defense.order.choices)) {
          const f = state.units.find((u) => u.id === unit);
          if (f)
            profile.defenseDefaults[f.fighterId || unit] =
              typeof order === "string" ? order : order.type==="intercept"?"brace":order.type;
        }
      }
      if (profile.defenseMode === "off") configureDefense();
      SagaDefenseMenu.reset();
    }
    if (!result.ok) {
      note(result.message);
      return;
    }
    aim = "";
    busy = true;
    undoState =
      id === "move" &&
      state.sortie &&
      state.phase === "player" &&
      state.active === presentation.active &&
      state.round === presentation.round
        ? structuredClone(presentation)
        : null;
    SagaMastery.observe(presentation, id, cell, result, state);
    if(state.phase==="won"&&!state.friendChallenge){SagaGrowth.award(profile,state);SagaBonds.award(profile,state);}
    if (state.phase === "won" && !state.exhibition) award();
    save();
    SagaReplays.capture(
      presentation,
      id,
      cell,
      result,
      state,
      replayMeta(state),
    );
    const token = epoch;
    hint = result.message;
    draw(presentation);
    const screen = SagaPlayback.groups(
        result.events,
        profile.sceneMode || "all",
      ),
      screenHits = new Set();
    const events = result.events.filter(
      (e) => !["pass", "round", "win", "lose"].includes(e.type),
    );
    const status = document.querySelector("#status");
    for (const e of events) {
      if (token !== epoch) return;
      let cinematic = false;
      if (screen.headers.has(e) && window.SagaBattleScene?.supports(e)) {
        status.textContent = e.text;
        await SagaBattleScene.play({
          before: presentation,
          event: e,
          hits: screen.headers.get(e),
          art,
          fast: profile.fast,
          onSound: (type) => S.fx(type),
        });
        if (token !== epoch) return;
        for (const hit of screen.headers.get(e)) screenHits.add(hit);
        cinematic = true;
      }
      let actor = presentation.units.find((u) => u.id === e.actor);
      if (!actor && e.type === "reinforcement") {
        const arriving = state.units.find(u => u.id === e.actor);
        if (arriving) {
          actor = structuredClone(arriving);
          presentation.units.push(actor);
        }
      }
      if (actor) {
        const recipient =
          presentation.units.find((u) => u.hp > 0 && u.cell === e.to) || actor;
        if (e.type === "move") actor.cell = e.to;
        if (e.type === "guard") recipient.guard = true;
        if (e.type === "hit" || e.type === "strain") actor.hp = Math.max(0, actor.hp - e.amount);
        if (e.type === "heal")
          recipient.hp = Math.min(recipient.maxHp, recipient.hp + e.amount);
        if (e.type === "transform" || e.formChange) {
          presentation.form = state.form;
          presentation.giant = state.giant;
          actor.form = state.units.find((u) => u.id === e.actor)?.form;
          if(e.formChange){
            const changed=state.units.find(u=>u.id===e.actor);
            if(changed)Object.assign(actor,{form:e.formChange.form,sprite:e.formChange.sprite,name:e.formChange.name,fighterId:e.formChange.fighterId,kit:changed.kit,lore:changed.lore,hp:e.formChange.hp??actor.hp,maxHp:e.formChange.maxHp??actor.maxHp});
            if(e.formChange.partnerId){
              presentation.units=presentation.units.filter(u=>u.id!==e.formChange.partnerId);
            }
          }
          if (e.text.startsWith("Body Change!")) {
            for (const u of presentation.units.filter(u => u.id === "goku" || u.id === "ginyu")) {
              const changed=state.units.find(v=>v.id===u.id);
              if (changed) Object.assign(u,{sprite:changed.sprite,name:changed.name,lore:changed.lore,kit:changed.kit});
            }
          }
        }
        if (e.type === "objective" && state.tailCut)
          presentation.tailCut = true;
      }
      arena.setState(presentation, {
        targets: [],
        threats: E.intent(presentation).targets,
      });
      if (cinematic || screenHits.has(e)) continue;
      const d = arena.play(e, { fast: profile.fast }) || 0;
      S.fx(e.type);
      status.textContent = e.text;
      const signature =
        e.type === "transform" ||
        e.type === "beam" ||
        (id === "ultimate" && e.type === "strike");
      if (signature && actor && !profile.fast) {
        const frame = document.querySelector(".canvaswrap");
        const cut = document.createElement("div");
        cut.className = "cutin" + (actor.team === "enemy" ? " enemycut" : "");
        const name =
          e.type === "transform"
            ? actor.team === "hero"
              ? (actor.form || state.form) + "!"
              : e.text.startsWith("Body Change!") ? "Body Change!" : (actor.form || "Giant Form") + "!"
            : e.text.replace(/^.*? uses /, "").replace(/\.$/, "");
        cut.innerHTML =
          '<img src="' +
          face(actor) +
          '" alt=""><div><small>' +
          esc(actor.name) +
          "</small><b>" +
          esc(name) +
          "</b></div>";
        frame.append(cut);
        setTimeout(() => cut.remove(), 920);
      }
      const fast =
        profile.fast ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const ms = fast
        ? 85
        : e.type === "hit"
          ? 190
          : e.type === "objective"
            ? 420
            : e.type === "team"
              ? Math.max(350, d)
              : Math.min(780, Math.max(240, typeof d === "number" ? d : 400));
      await new Promise((resolve) => setTimeout(resolve, ms));
    }
    if (token !== epoch) return;
    busy = false;
    status.textContent = "";
    hint =
      result.events.filter((e) => e.type !== "round").at(-1)?.text ||
      result.message;
    draw();
    if (state.reactionPending) {
      reactionModal();
      return;
    }
    if (state.versus && state.phase !== "player") {
      if (state.phase !== "handoff") S.fx("win");
      versusScreen();
      return;
    }
    if (state.phase !== "player") {
      S.fx(state.phase === "won" ? "win" : "lose");
      resultModal();
    }
  }
  const chapterEnd = (i) =>
    i === stages.length - 1 || stages[i + 1].arcIndex !== stages[i].arcIndex;
  function chapterArt(i) {
    const ix = stages[i].arcIndex;
    return (
      '<img class="ending-art" src="' +
      art("ending" + ix + ".webp") +
      '" alt="Illustrated ending of ' +
      esc(arcs[ix][0]) +
      '">'
    );
  }
  function memory(i) {
    const list = stages.filter((s) => s.arcIndex === i),
      last = list.at(-1);
    if (!profile.records[last.index]) return;
    modal(
      "Chapter " + pad(i + 1) + " · Epilogue",
      arcs[i][0],
      chapterArt(last.index) +
        "<p>" +
        esc(window.SAGA_ENDINGS[i]) +
        "</p>" +
        btn("Chapter battles", "arc:" + i, "primary"),
    );
  }
  function resultModal() {
    if(state.friendChallenge?.front){
      const record=state.friendChallenge.front,won=state.phase==="won";
      const summary=won?SagaBranch.summary(SagaBranch.outcome(state)):state.result;
      modal("Friend challenge",won?"Front secured":"Regroup",'<p>'+esc(summary)+'</p><p>Friend’s result · '+record.rounds+' rounds'+(record.front===0?' · '+record.evacuated+'/3 boats':'')+'</p><p>Your result · '+state.round+' rounds</p><div class="row">'+
        (won?btn("Send your result","bwshare","primary"):"")+btn("Retry front","retry")+btn("Command map","breakwater")+'</div>',"result");return;
    }
    if (state.simulation) {
      const target=state.friendChallenge?.target,won=state.phase==="won";
      const score=won&&target?"<p>"+(state.round<target?"You beat the "+target+"-round challenge.":state.round===target?"You matched the "+target+"-round challenge.":"Your friend cleared this in "+target+" rounds.")+"</p>":"";
      modal("Scenario lab · Operation complete",won?"Mission accomplished":"Simulation ended","<p>"+esc(state.result)+"</p><p>"+esc(state.mission.title)+" · Seed "+state.labDesign.seed+" · Round "+state.round+'</p>'+score+'<div class="row">'+btn("Return to scenario lab","lab","primary")+btn("Challenge a friend","chshare")+btn("Replay same seed","retry")+"</div>","result");
      return;
    }
    if (state.showcase) {
      modal(
        "Practice sortie",
        state.phase === "won"
          ? "Showcase complete"
          : "Try a different approach",
        "<p>" +
          esc(state.result) +
          '</p><div class="row">' +
          btn("Choose a combo", "showcases", "primary") +
          btn("Replay", "showcase:" + state.showcase) +
          btn("Campaign", "home") +
          "</div>",
        "result",
      );
      return;
    }
    if (SagaRoutes.of(state)) {
      routeResult();
      return;
    }
    if (state.cup) {
      cupResult();
      return;
    }
    if (state.exhibition) {
      const win = state.phase === "won";
      modal(
        "Exhibition · Match complete",
        win ? "Your team wins!" : "The rivals take it.",
        "<p>" +
          esc(state.result) +
          '</p><div class="record"><div><b>' +
          state.round +
          "</b>Rounds</div><div><b>" +
          state.stats.damage +
          '</b>Damage dealt</div></div><div class="row">' +
          btn("Draft again", "draft", "primary") +
          btn("Rematch", "rematch") +
          "</div>",
        "result",
      );
      return;
    }
    const won = state.phase === "won",
      i = state.chapter,
      m = stages[i],
      final = i === stages.length - 1,
      learned = (E.lessons || []).find((l) => l.unlockAfter === i);
    const isEnding = won && chapterEnd(i),
      summary = won
        ? isEnding
          ? window.SAGA_ENDINGS[m.arcIndex]
          : m.outro
        : state.result;
    modal(
      won
        ? (final ? "Saga complete" : "Battle cleared") + " · Rank " + state.rank
        : "Battle lost",
      won
        ? final
          ? "The legend lives."
          : "Victory!"
        : "A warrior gets back up.",
      (isEnding ? chapterArt(i) : "") +
        "<p>" +
        esc(summary) +
        '</p><div class="record"><div><b>' +
        pad(state.round) +
        "</b>Rounds</div><div><b>" +
        state.stats.damage +
        "</b>Damage dealt</div><div><b>" +
        state.stats.taken +
        "</b>Damage taken</div></div>" +
        (won && learned
          ? '<div class="briefline"><b>TRAINING LESSON EARNED</b>' +
            learned.name +
            " · " +
            learned.description +
            "</div>"
          : "") +
        '<div class="row">' +
        (won && !final
          ? btn("Next battle", "episode:" + (i + 1), "primary", "play")
          : won
            ? btn("Campaign chapters", "home", "primary", "flag")
            : btn("Try again", "retry", "primary", "swords")) +
        btn(won ? "Replay battle" : "Change squad", won ? "retry" : "redraft") +
        "</div>",
      "result",
    );
  }
  function go(action) {
    const divider = action.indexOf(":"),
      cmd = divider < 0 ? action : action.slice(0, divider),
      raw = divider < 0 ? "" : action.slice(divider + 1),
      i = Number(raw);
    if (cmd !== "toggle") S.fx("menu");
    if (SagaRoutes.get(cmd)) { routeHub(cmd); return; }
    switch (cmd) {
      case "home":
        home();
        break;
      case "battlecard":
        SagaBattleCard.download(state)
          .then(() => note("Battle card exported."))
          .catch(() => note("The card could not be exported in this browser."));
        break;
      case "showcases":
        showcases();
        break;
      case "showcase":
        startShowcase(raw);
        break;
      case "showcaseresume":
        if (profile.showcaseBattle?.phase === "player")
          startShowcase(profile.showcaseBattle.showcase, true);
        break;
      case "guide":
        guide();
        break;
      case "transfer":
        transfer();
        break;
      case "exportpass":
        SagaPassport.download(profile, SagaRoutes.all());
        break;
      case "mergepass": {
        if (incomingPassport) {
          const r = SagaPassport.merge(profile, incomingPassport);
          persist();
          incomingPassport = null;
          if (view === "home") home();
          else close();
          note(
            r.added + " new clears · " + r.improved + " best results improved.",
          );
        }
        break;
      }
      case "audio":
        settings();
        break;
      case "help":
        help();
        break;
      case "close":
        if(dlg.dataset.kind==="result-share" && view==="battle" && state?.phase!=="player"){resultModal();break;}
        close();
        if (view === "battle" && state.phase !== "player" && !busy) home();
        break;
      case "begin":
        if (state?.phase === "player") battle();
        else brief(current());
        break;
      case "saga":
        cinema(i);
        break;
      case "cinemanext":
        cinemaNext();
        break;
      case "cinemaback":
        cinema(cinemaArc, Math.max(0, cinemaSlide - 1));
        break;
      case "waves":
      case "trials":
      case "voyage":
        routeHub(cmd);
        break;
      case "voyagebrief":
        routeBrief("voyage", i);
        break;
      case "voyagefight":
        startRoute("voyage", i);
        break;
      case "routebrief":
      case "routefight": {
        const [id, n] = raw.split("/");
        if (cmd === "routebrief") routeBrief(id, Number(n));
        else startRoute(id, Number(n));
        break;
      }
      case "cup":
        cupHub();
        break;
      case "lab": labHub(); break;
      case "chshare":if(state?.labDesign)shareChallenge(state.labDesign,state.phase==="won"?state.round:null);break;
      case "bwshare":
        if(state?.branch&&state.phase==="won"){
          const front=SagaChallenge.fromFront(state);
          modal("The Breakwater Line","Challenge a friend",'<p>'+esc(SagaBranch.summary(SagaBranch.outcome(state)))+' Round '+state.round+'.</p>'+SagaChallenge.share(null,null,front),"result-share");
          SagaChallenge.bindCopy(body);
        }
        break;
      case "chplay":
        if(incomingChallenge){
          const prior=profile.friendBattle;
          state=prior?.phase==="player"&&prior.friendChallenge?.code===incomingChallenge.code?prior:SagaChallenge.launch(incomingChallenge,profile);
          save();battle();
        }
        break;
      case "arc":
        arc(i);
        break;
      case "memory":
        memory(i);
        break;
      case "episode":
        brief(i);
        break;
      case "fight":
        start(i);
        break;
      case "dossier":
        dossier(i);
        break;
      case "fighter":
        fighterDossier(raw);
        break;
      case "orders":
        if (!busy) {
          firePlan=null;
          aim = "";
          SagaOrders.open(raw);
          draw();
        }
        break;
      case "orderback":
        aim = "";
        SagaOrders.back();
        draw();
        break;
      case "undo":
        if (!busy && undoState && undoState.active === state.active) {
          state = undoState;
          undoState = null;
          aim = "";
          hint = "Movement undone.";
          save();
          draw();
        }
        break;
      case "execute":
        issue();
        break;
      case "firecontrol": plotAttack(); break;
      case "fccommit": reviewAttackPlan(); break;
      case "fccancel": firePlan=null; draw(); break;
      case "forecastback":
        pendingForecast = null;
        close();
        draw();
        break;
      case "command":
        command(raw);
        break;
      case "inspect":
        if (view === "battle" && !busy) SagaPilotInspect.open({state,id:raw,face});
        break;
      case "unit":
      case "enemy": {
        const pick = state.units.find((u) => u.id === raw);
        if (!pick || busy) break;
        if (aim) boardClick(pick.cell);
        else if (cmd === "unit") switchTo(raw);
        else {
          watchEnemy = watchEnemy === raw ? "" : raw;
          hint = watchEnemy
            ? pick.name +
              "’s threat area is highlighted. Select again to show all threats."
            : "Showing all enemy threats.";
          draw();
        }
        break;
      }
      case "formation":
        chooseMember(raw);
        break;
      case "responses":
        reactionModal();
        break;
      case "defendcommit":
        resolveDefense();
        break;
      case "theater":
        theater(raw);
        break;
      case "growth":growth(raw||null);break;
      case "traininghall":trainingHall(raw===""?null:i);break;
      case "comparison":{const [left,right]=raw.split("/");comparison(left,right);break;}
      case "intermission":
        intermission(raw === "" ? null : i);
        break;
      case "deployment":
        deployment(i);
        break;
      case "dojo":
        dojo();
        break;
      case "versus":
        draft("versus");
        break;
      case "vsrestart": {
        const h = state.hotseat;
        state = SagaVersus.create({
          heroes: h.drafts[0],
          enemies: h.drafts[1],
          arena: h.arena,
          first: h.first,
        });
        E.applyLore(state);E.sortie(state);
        save();
        battle();
        break;
      }
      case "vsclaim":
        if (SagaVersus.claim(state, state.hotseat.side)) {
          save();
          battle();
        }
        break;
      case "vsrematch": {
        const next = SagaVersus.rematch(state);
        if (next) {
          state = next;
          E.applyLore(state);E.sortie(state);
          save();
          battle();
        }
        break;
      }
      case "draft":
        draft("solo");
        break;
      case "draftside":
        SagaDraft.select(raw);
        renderDraft();
        break;
      case "draftstart":
        launchMatch();
        break;
      case "draftresume": {
        const saved =
          draftMode === "versus"
            ? profile.versusBattle
            : profile.exhibitionBattle;
        if (saved && ["player", "handoff"].includes(saved.phase)) {
          state = saved;
          battle();
        }
        break;
      }
      case "rematch":
        launchMatch(state.draftConfig);
        break;
      case "zoom":
        if (raw === "reset") arena?.resetCamera?.();
        else arena?.zoomBy?.(raw === "in" ? 1 : -1);
        break;
      case "mapfit":arena?.resetCamera();{const picker=document.querySelector("#wide-target");if(picker)picker.selectedIndex=0;}break;
      case "cancel":
        aim = "";
        draw();
        break;
      case "confirm":
        if (aim) chooseTarget(aim, document.querySelector("#target")?.value);
        break;
      case "restart":
        if (busy) return;
        if (state.versus) {
          modal(
            "Local Versus",
            "Restart this match?",
            "<p>Both players return to their starting positions with the same teams.</p>" +
              btn("Restart match", "vsrestart", "primary") +
              btn("Keep playing", "close"),
          );
          break;
        }
        modal(
          "Battle options",
          "Restart this fight?",
          '<p>Restart with this lineup, or return to squad selection. Your completed battles stay saved.</p><div class="row">' +
            btn("Restart battle", "retry", "primary") +
            (state.exhibition ? "" : btn("Change squad", "redraft")) +
            btn("Keep playing", "close") +
            "</div>",
        );
        break;
      case "redraft": {
        const i = state.chapter;
        state = null;
        save();
        formationIndex = -1;
        home();
        brief(i);
        break;
      }
      case "retry": {
        if(state.friendChallenge?.front){const tag=state.friendChallenge;state=SagaChallenge.launch(tag,profile);save();battle();break;}
        if (state.simulation) {const tag=state.friendChallenge;state=SagaLab.launch(state.labDesign,profile);if(tag)state.friendChallenge=tag;save();battle();break;}
        if (state.showcase) {
          startShowcase(state.showcase);
          break;
        }
        if (SagaRoutes.of(state)) {
          startRoute(SagaRoutes.of(state).key, SagaRoutes.index(state), true);
          break;
        }
        if (state.cup) {
          const fresh = SagaCup.retry(state, { profile, save: persist });
          if (fresh) {
            state = fresh;
            E.sortie(state);
            save();
            battle();
          } else cupHub();
          break;
        }
        if (state.exhibition) {
          launchMatch(state.draftConfig);
          break;
        }
        const index = state.chapter;
        state = null;
        start(index);
        break;
      }
      case "log":
        modal(
          "Combat record",
          "Battle log",
          '<ol class="logs">' +
            state.log.map((v) => "<li>" + esc(v) + "</li>").join("") +
            "</ol>",
        );
        break;
      case "toggle":
        profile[raw] = !profile[raw];
        if (raw === "music" && profile.music) profile.sound = true;
        S.set(profile.sound, profile.music);
        nav();
        save();
        settings();
        break;
    }
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (btn) {
      S.set(profile.sound, profile.music);
      go(btn.dataset.go);
    }
  });
  document.addEventListener("change", (e) => {
    if(e.target.id==="wide-target" && !busy && e.target.value){
      arena?.setZoom(Math.max(arena.getZoom(),window.innerWidth<650?2.2:1.6));
      arena?.focusCell(e.target.value);arena?.setHover(e.target.value);
      const label=e.target.selectedOptions[0].textContent;
      document.querySelector("#actionhint").textContent="Viewing "+label+". Drag to pan, or choose Fit map to see the field.";
      return;
    }
    if (firePlan && ["fc-weapon","fc-enemy","fc-cell"].includes(e.target.id)) {
      if (e.target.id==="fc-cell") selectOrigin(e.target.value);
      else plotAttack(e.target.id==="fc-weapon"?e.target.value:firePlan.weapon,e.target.id==="fc-enemy"?e.target.value:firePlan.foe);
      document.querySelector("#"+e.target.id)?.focus({preventScroll:true});
      return;
    }
    if (e.target.id === "scene-mode") {
      profile.sceneMode = e.target.value;
      persist();
      return;
    }
    if(e.target.id==="support-follow"){SagaSupportOrders.selectFollow(e.target);return;}
    if(e.target.matches("[data-cover]") && state?.reactionPending){
      const option=e.target.selectedOptions[0];
      SagaDefenseMenu.choose(state,e.target.dataset.cover,"intercept",option.dataset.foe,option.dataset.ally,option.dataset.technique);
      reactionModal();
      document.querySelector('[data-cover="'+CSS.escape(e.target.dataset.cover)+'"]')?.focus({preventScroll:true});
      return;
    }
    if (e.target.id === "remember-orders") {
      SagaDefenseMenu.remember(e.target.checked);
      return;
    }
    if (e.target.matches("[data-reply]") && state?.reactionPending) {
      SagaDefenseMenu.choose(
        state,
        e.target.dataset.reply,
        "counter",
        e.target.value,
      );
      reactionModal();
      return;
    }
    if (e.target.id === "defense-mode") {
      profile.defenseMode = e.target.value;
      if (state?.reactionConfig) configureDefense();
      save();
      return;
    }
    if (e.target.id === "lesson") {
      profile.lesson = e.target.value;
      save();
      document.querySelector("#lesson-desc").textContent =
        lessons(briefIndex).find((l) => l.id === profile.lesson)?.description ||
        "No training lesson equipped.";
    }
    if (e.target.id === "target") {
      const m = available().find((m) => m.id === aim);
      if (m) {
        targetCursor = m.targets.indexOf(e.target.value);
        arena.setHover?.(e.target.value);
      }
    }
  });
  dlg.addEventListener("cancel", (e) => {
    if(dlg.dataset.kind==="result-share"){e.preventDefault();resultModal();return;}
    if (dlg.dataset.kind === "result") {
      e.preventDefault();
      home();
    }
  });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) {
      const r = dlg.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        go("close");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.repeat ||
      dlg.open ||
      view !== "battle" ||
      busy ||
      state.phase !== "player" ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (e.key === "Escape" && firePlan) { e.preventDefault();firePlan=null;draw();document.querySelector(".fc-open")?.focus({preventScroll:true});return; }
    if (e.target.tagName === "SELECT") return;
    if (/^[1-9]$/.test(e.key)) {
      const action = SagaOrders.shortcut(Number(e.key));
      if (action) {
        e.preventDefault();
        go(action);
      }
      return;
    }
    if (e.key === "Escape" && !aim && SagaOrders.back()) {
      draw();
      return;
    }
    if (e.key === "Escape" && aim) {
      aim = "";
      draw();
      return;
    }
    if (aim) {
      const m = available().find((m) => m.id === aim);
      if (!m) return;
      if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        targetCursor =
          (targetCursor +
            (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1) +
            m.targets.length) %
          m.targets.length;
        draw();
        arena.setHover?.(m.targets[targetCursor]);
      } else if (
        e.key === "Enter" &&
        (e.target.tagName !== "BUTTON" ||
          e.target.dataset.go === "command:" + aim)
      ) {
        e.preventDefault();
        chooseTarget(aim, m.targets[targetCursor]);
      }
    }
  });
  document.addEventListener("click", (e) => {
    if (view !== "draft") return;
    const slot = e.target.closest("[data-slot]"),
      pick = e.target.closest("[data-draft]"),
      pack = e.target.closest("[data-pack]");
    if (slot) SagaDraft.remove(slot.dataset.slot, slot.dataset.fighter);
    else if (pick) {
      const why = SagaDraft.toggle(pick.dataset.draft);
      if (why) note(why);
    } else if (pack) SagaDraft.setFilter(pack.dataset.pack);
    else return;
    saveDraft();
    renderDraft();
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "draftsearch") SagaDraft.setSearch(e.target.value);
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "draftarena") {
      SagaDraft.setArena(e.target.value);
      saveDraft();
    }
  });
  document.addEventListener("change", async (e) => {
    if (e.target.id !== "passport") return;
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 128000)
        throw Error("Choose a progress file smaller than 128 KB.");
      const parsed = SagaPassport.decode(await file.text(), SagaRoutes.all());
      if (dlg.open && dlg.dataset.kind === "transfer") transfer(parsed);
    } catch (error) {
      transfer(null, error.message);
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "mix-volume") {
      profile.volume = Number(e.target.value) / 100;
      S.mix(profile.volume);
      persist();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (dlg.open && dlg.dataset.kind === "cinema" && !e.repeat) {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        cinemaNext();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        cinema(cinemaArc, Math.max(0, cinemaSlide - 1));
      }
    }
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-response]");
    if (!b || !state?.reactionPending) return;
    if (SagaDefenseMenu.choose(state, b.dataset.defender, b.dataset.response)) {
      reactionModal();
      document
        .querySelector(
          '[data-defender="' + b.dataset.defender + '"][aria-pressed="true"]',
        )
        ?.focus({ preventScroll: true });
    }
  });
  let incomingChallenge=null;
  function shareChallenge(design,rounds) {
    modal("Scenario Lab","Challenge a friend",'<p>'+esc(design.title)+' · Seed '+design.seed+(rounds?' · Beat '+rounds+' rounds':'')+'</p>'+SagaChallenge.share(design,rounds),view==="battle"&&state?.phase!=="player"?"result-share":"");
    SagaChallenge.bindCopy(body);
  }
  function readChallenge(){
    try {incomingChallenge=SagaChallenge.parse(location.hash);}
    catch(error){note(error.message);return;}
    if(!incomingChallenge)return;
    const {scenario,target,code,front}=incomingChallenge;
    const prior=profile.friendBattle,resume=prior?.phase==="player"&&prior.friendChallenge?.code===code;
    const lineup=(front?front.team:scenario.squad.map(([id])=>id)).map(id=>E.fighters().find(f=>f.id===id)?.name||id);
    const stage=front?SagaBranch.stages[front.front]:null;
    modal("Friend challenge",esc(front?stage.title:scenario.title),'<p>'+(front?'The Breakwater Line · '+stage.width+' × '+stage.height+' hexes · Seed '+front.seed:esc(SagaLab.goalTitles[scenario.goal])+' · '+scenario.map[0].length+' × '+scenario.map.length+' hexes · Seed '+scenario.seed)+'</p><p>'+esc(lineup.join(" · "))+'</p>'+
      (front?'<p>Your pilot training applies. This front has its own checkpoint.'+(front.front===0?' Your friend evacuated '+front.evacuated+'/3 boats.':'')+'</p>':"")+
      (target?'<p><b>Score to beat: '+target+' rounds.</b></p>':"")+
      (prior?.phase==="player"&&!resume?'<p>Accepting replaces your current friend challenge. Campaign and Scenario Lab saves stay separate.</p>':"")+
      btn(resume?"Resume challenge":"Play challenge","chplay","primary")+btn("Campaign","close"));
  }
  S.mix(profile.volume ?? 0.65);
  function readLink() {
    if (location.hash === "#pilot=ali") {
      const trial = SagaRoutes.get("trials").stages.findIndex(stage => stage.id === "twin-poles");
      if (trial >= 0) { routeHub("trials"); routeBrief("trials",trial); }
    } else if (location.hash.startsWith("#challenge=")) { home(); readChallenge(); }
  }
  home(); readLink();
  window.addEventListener("hashchange",readLink);
})();
