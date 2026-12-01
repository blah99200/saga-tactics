/* Local spectator replays. Each record has one opening position, recorded combat
   events and sparse end-of-action changes. Playback never executes commands. */
(() => {
  "use strict";
  const LIBRARY = "saga.battle-theater.library.v1";
  const DRAFT = "saga.battle-theater.draft.v1.";
  const MAX_RECENT = 5,
    MAX_PINS = 3,
    MAX_FRAMES = 190,
    MAX_CHARS = 155000;
  const DRAFTS = "saga.battle-theater.open-slots.v1";
  const memory = new Map(),
    dirty = new Set();
  const terminal = (phase) => ["won", "lost", "draw"].includes(phase);
  const copy = (v) => JSON.parse(JSON.stringify(v));
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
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
  const select = (obj, keys) =>
    Object.fromEntries(keys.map((k) => [k, obj?.[k] ?? null]));
  const slug = (s) =>
    String(s || "custom")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 35) || "custom";
  const number = (n, fallback = 0) => (Number.isFinite(n) ? n : fallback);
  const getUnit = (s, id) => s.units.find((u) => u.id === id);
  const modeOf = (s, meta = {}) => {
    const route = window.SagaRoutes?.of?.(s),
      key = s.routeKey || (s.voyageIndex != null ? "voyage" : "");
    const slot =
      meta.slot ||
      (s.versus
        ? "versus"
        : s.cup
          ? "cup"
          : key || (!s.exhibition ? "campaign" : "exhibition"));
    const name =
      meta.mode ||
      (s.versus
        ? "Local Versus"
        : s.cup
          ? "Capsule Cup"
          : route?.title ||
            (key === "voyage"
              ? "Straw Hat Voyage"
              : key === "waves"
                ? "Land of Waves"
                : s.exhibition
                  ? "Exhibition"
                  : "Campaign"));
    return { slot: slug(slot), mode: String(name).slice(0, 65) };
  };
  function read(key, fallback = null) {
    let raw = memory.get(key);
    if (!dirty.has(key)) {
      try {
        raw = localStorage.getItem(key);
        if (raw) memory.set(key, raw);
        else memory.delete(key);
      } catch {
        /* A storage-disabled tab retains its own in-memory recording. */
      }
    }
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function write(key, value) {
    const raw = value == null ? null : JSON.stringify(value);
    if (raw === null) memory.delete(key);
    else memory.set(key, raw);
    try {
      if (raw === null) localStorage.removeItem(key);
      else localStorage.setItem(key, raw);
      dirty.delete(key);
      return true;
    } catch {
      dirty.add(key);
      return false;
    }
  }
  function snap(s) {
    const out = select(s, [
      "version",
      "chapter",
      "base",
      "width",
      "height",
      "exhibition",
      "versus",
      "round",
      "maxRounds",
      "phase",
      "active",
      "form",
      "rage",
      "maxRage",
      "tailCut",
      "giant",
      "held",
      "broken",
      "result",
      "rule",
    ]);
    out.mission = select(s.mission, [
      "title",
      "location",
      "enemy",
      "foe",
      "arcIndex",
      "field",
    ]);
    out.units = s.units.map((u) => ({
      ...select(u, [
        "id",
        "fighterId",
        "sprite",
        "name",
        "team",
        "leader",
        "side",
        "cell",
        "hp",
        "maxHp",
        "ki",
        "maxKi",
        "ap",
        "maxAp",
        "guard",
        "form",
        "blindRound",
        "supportRound",
        "markedBy",
        "markBonus",
        "shortName",
      ]),
      carrying: u.carrying || "",
      kit: select(u.kit, ["transform", "transformSprite", "resource"]),
    }));
    out.cells = s.cells.map((c) =>
      ({...select(c, ["id", "q", "r", "terrain", "special", "spent"]), ...(s.operation ? {opTile:c.opTile ? copy(c.opTile) : null,opSpawn:c.opSpawn ? copy(c.opSpawn) : null} : {})}),
    );
    out.threats = (s.threats || []).map((t) => ({
      ...select(t, [
        "actor",
        "name",
        "center",
        "damage",
        "heal",
        "recipient",
        "pattern",
        "interruptible",
      ]),
      targets: [...(t.targets || [])],
    }));
    out.hotseat = s.hotseat
      ? {
          ...select(s.hotseat, ["side", "winner", "turn", "first"]),
          teams: s.hotseat.teams.map((t) => select(t, ["name", "spirit"])),
        }
      : null;
    out.rolls = s.rolls ? select(s.rolls, ["seed", "cursor", "count"]) : null;
    out.reactionPending = !!s.reactionPending;
    return out;
  }
  function signature(s) {
    // Selecting an ally and claiming a hot-seat handoff consume no action.
    const text = JSON.stringify({
      ...s,
      active: null,
      phase: s.phase === "handoff" ? "player" : s.phase,
    });
    let h = 2166136261,
      k = 5381;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h = Math.imul(h ^ c, 16777619);
      k = (Math.imul(k, 33) ^ c) >>> 0;
    }
    return (h >>> 0).toString(36) + "-" + k.toString(36);
  }
  function delta(a, b) {
    const d = {},
      values = {};
    for (const key of Object.keys(b)) {
      if (key === "units" || key === "cells") continue;
      if (!same(a[key], b[key])) values[key] = b[key];
    }
    for (const [kind, token] of [
      ["units", "u"],
      ["cells", "c"],
    ]) {
      if (
        a[kind].length !== b[kind].length ||
        a[kind].some((u, i) => u.id !== b[kind][i].id)
      ) {
        values[kind] = b[kind];
        continue;
      }
      const rows = [];
      b[kind].forEach((next, i) => {
        const changed = {};
        for (const key of Object.keys(next))
          if (!same(a[kind][i][key], next[key])) changed[key] = next[key];
        if (Object.keys(changed).length) rows.push([i, changed]);
      });
      if (rows.length) d[token] = rows;
    }
    if (Object.keys(values).length) d.v = values;
    return d;
  }
  function apply(s, frame) {
    s.active = frame.actor;
    s.phase = frame.phase || "player";
    const d = frame.d;
    if (d.v) Object.assign(s, copy(d.v));
    for (const [kind, rows] of [
      ["units", d.u],
      ["cells", d.c],
    ])
      for (const [idx, props] of rows || [])
        Object.assign(s[kind][idx], copy(props));
    return s;
  }
  function stateAt(record, index) {
    const s = copy(record.start);
    for (let i = 0; i < index; i++) apply(s, record.frames[i]);
    return s;
  }
  const eventKeys = [
    "type",
    "actor",
    "partner",
    "targetId",
    "from",
    "partnerFrom",
    "to",
    "amount",
    "technique",
    "formation",
    "supportOrder",
    "protected",
    "against",
    "lead",
    "cost",
    "effect",
    "critical",
    "evaded",
    "landed",
    "comboIndex",
    "comboLength",
    "text",
    "form",
    "wavesEffect",
    "buuEffect",
    "finalPush",
    "chargeSprite",
  ];
  function eventData(e) {
    const out = {};
    if(e.formChange)out.formChange=select(e.formChange,["fighterId","sprite","name","form","partnerId","hp","maxHp"]);
    for (const key of eventKeys)
      if (e[key] != null)
        out[key] = typeof e[key] === "string" ? e[key].slice(0, 320) : e[key];
    if (Array.isArray(e.steps))
      out.steps = e.steps
        .slice(0, 16)
        .map((s) =>
          select(s, ["name", "style", "damage", "landed", "critical"]),
        );
    return out;
  }
  function valid(record) {
    return (
      !!record &&
      record.version === 1 &&
      typeof record.id === "string" &&
      Array.isArray(record.frames) &&
      record.frames.every((f) => f?.d && Array.isArray(f.events)) &&
      record.start?.units?.length &&
      record.start?.cells?.length
    );
  }
  let checkedPending = false,
    sequence = 0;
  function library() {
    const list = read(LIBRARY, []);
    let entries = Array.isArray(list) ? list.filter(valid) : [];
    if (!checkedPending) {
      checkedPending = true;
      const slots = read(DRAFTS, []),
        recovered = [];
      for (const slot of Array.isArray(slots) ? slots : []) {
        const key = DRAFT + slug(slot),
          r = read(key);
        if (valid(r) && r.ended && terminal(r.outcome)) {
          if (!entries.some((entry) => entry.id === r.id)) entries.push(r);
          recovered.push(key);
        }
      }
      if (recovered.length) {
        entries = compactArchive(entries);
        if (write(LIBRARY, entries))
          recovered.forEach((key) => write(key, null));
      }
    }
    return entries;
  }
  function newId() {
    return (
      globalThis.crypto?.randomUUID?.() ||
      Date.now().toString(36) + "-" + (++sequence).toString(36)
    );
  }
  function trim(record) {
    while (
      record.frames.length > 1 &&
      (record.frames.length > MAX_FRAMES ||
        JSON.stringify(record).length > MAX_CHARS)
    ) {
      const drop = record.frames.shift();
      apply(record.start, drop);
      record.headSig = drop.toSig;
      record.skipped++;
    }
  }
  function compactArchive(records) {
    const ordered = records.sort((a, b) => b.ended - a.ended);
    return [
      ...ordered.filter((r) => r.pinned).slice(0, MAX_PINS),
      ...ordered.filter((r) => !r.pinned).slice(0, MAX_RECENT),
    ];
  }
  function rememberSlot(slot) {
    const prior = read(DRAFTS, []);
    const slots = [
      slot,
      ...(Array.isArray(prior) ? prior : []).filter((v) => v !== slot),
    ];
    for (const old of slots.slice(6))
      if (typeof old === "string") write(DRAFT + slug(old), null);
    write(DRAFTS, slots.slice(0, 6));
  }
  function fresh(before, a, meta) {
    const { slot, mode } = modeOf(before, meta),
      t = Date.now(),
      sig = signature(a);
    return {
      version: 1,
      id: newId(),
      slot,
      mode,
      title: String(meta.title || a.mission.title || mode).slice(0, 100),
      started: t,
      ended: 0,
      pinned: false,
      start: a,
      headSig: sig,
      tailSig: sig,
      skipped: 0,
      partial: before.round > 1 || number(before.stats?.actions) > 0,
      frames: [],
    };
  }
  function capture(before, action, target, result, after, meta = {}) {
    if (
      !result?.ok ||
      !Array.isArray(result.events) ||
      !before?.units?.length ||
      !after?.cells?.length
    )
      return null;
    const mode = modeOf(before, meta),
      key = DRAFT + mode.slot;
    const a = snap(before),
      b = snap(after),
      from = signature(a),
      to = signature(b),
      arg = target ?? null;
    let record = read(key);
    if (!valid(record)) record = null;
    const isDuplicate = (r) => {
      const last = r?.frames?.at(-1);
      return (
        last?.fromSig === from &&
        last.toSig === to &&
        last.action === action &&
        last.target === arg
      );
    };
    if (isDuplicate(record))
      return { id: record.id, complete: false, saved: !dirty.has(key) };
    if (!record && terminal(b.phase)) {
      const found = library().find(
        (r) => r.slot === mode.slot && isDuplicate(r),
      );
      if (found)
        return { id: found.id, complete: true, saved: !dirty.has(LIBRARY) };
    }
    if (record && record.tailSig !== from) {
      // Undo can restore an earlier checkpoint. Remove the abandoned branch.
      const index =
        record.headSig === from
          ? 0
          : record.frames.findLastIndex((f) => f.toSig === from) + 1;
      if (index > 0 || record.headSig === from) {
        record.frames.length = index;
        record.tailSig = from;
      } else record = null;
    }
    if (!record) {
      record = fresh(before, a, meta);
      rememberSlot(mode.slot);
    }
    const frame = {
      actor: a.active,
      action: String(action),
      target: arg,
      round: a.round,
      side: a.hotseat?.side ?? null,
      phase: a.phase,
      fromSig: from,
      toSig: to,
      events: result.events.map(eventData),
      d: delta(a, b),
    };
    record.frames.push(frame);
    record.tailSig = to;
    trim(record);
    if (!terminal(b.phase))
      return { id: record.id, complete: false, saved: write(key, record) };
    record.ended = Date.now();
    record.outcome = b.phase;
    record.rounds = b.round;
    const winningSide =
      b.hotseat && b.phase !== "draw"
        ? (b.hotseat.winner ??
          (b.phase === "won" ? b.hotseat.side : 1 - b.hotseat.side))
        : null;
    record.winner =
      winningSide == null ? null : b.hotseat.teams[winningSide]?.name;
    const archive = compactArchive([
      record,
      ...library().filter((r) => r.id !== record.id),
    ]);
    const saved = write(LIBRARY, archive);
    if (saved) write(key, null);
    else write(key, record);
    return { id: record.id, complete: true, saved };
  }
  function completedFor(state, meta = {}) {
    if (!terminal(state?.phase) || !state?.cells) return null;
    const slot = modeOf(state, meta).slot,
      sig = signature(snap(state));
    return (
      library().find((r) => r.slot === slot && r.tailSig === sig)?.id || null
    );
  }
  function pin(id, wanted = true) {
    const records = library(),
      r = records.find((r) => r.id === id);
    if (!r)
      return {
        ok: false,
        reason: "This recording is no longer in the library.",
      };
    if (
      wanted &&
      !r.pinned &&
      records.filter((x) => x.pinned).length >= MAX_PINS
    )
      return {
        ok: false,
        reason: "Three replays are pinned. Unpin one to keep another.",
      };
    r.pinned = !!wanted;
    return { ok: true, saved: write(LIBRARY, compactArchive(records)) };
  }
  function moments(frame) {
    const set = new Set(),
      events = frame.events;
    if (events.some((e) => e.type === "team")) set.add("Team finisher");
    if (events.some((e) => e.type === "solo")) set.add("Solo combo");
    if (events.some((e) => e.supportOrder==="attack")) set.add("Support Attack");
    if (events.some((e) => e.supportOrder==="defend")) set.add("Support Defend");
    if (events.some((e) => e.type === "transform")) set.add("Transformation");
    if (events.some((e) => e.type === "ko")) set.add("Knockout");
    if (events.some((e) => e.critical)) set.add("Critical");
    if (events.some((e) => e.type === "miss" && (e.evaded || e.targetId)))
      set.add("Evade");
    return [...set];
  }
  function frameTitle(f) {
    const e =
      f.events.find((e) => ["team", "solo", "transform"].includes(e.type)) ||
      f.events.find(
        (e) => !["round", "pass", "hit", "objective"].includes(e.type),
      ) ||
      f.events[0];
    return e?.technique || e?.text?.replace(/[.!]$/, "") || f.action;
  }
  function list() {
    return library().map(
      ({
        id,
        title,
        mode,
        outcome,
        pinned,
        ended,
        rounds,
        frames,
        skipped,
      }) => ({
        id,
        title,
        mode,
        outcome,
        pinned,
        ended,
        rounds,
        actions: frames.length + skipped,
      }),
    );
  }
  function clock() {
    let value = 100,
      anchor = performance.now(),
      rate = 1,
      running = false;
    const now = () =>
      value + (running ? (performance.now() - anchor) * rate : 0);
    function change(fn) {
      const n = now();
      anchor = performance.now();
      value = n;
      fn();
    }
    return {
      now,
      play() {
        change(() => (running = true));
      },
      pause() {
        change(() => (running = false));
      },
      setRate(v) {
        change(() => (rate = v));
      },
      get rate() {
        return rate;
      },
    };
  }
  function displayEvent(s, e, end) {
    let actor = getUnit(s, e.actor);
    if(!actor && e.type==="reinforcement" && getUnit(end,e.actor)){
      actor=copy(getUnit(end,e.actor));s.units.push(actor);
    }
    if (!actor) return;
    const recipient = s.units.find((u) => u.hp > 0 && u.cell === e.to) || actor;
    if (e.type === "move") actor.cell = e.to;
    if (e.type === "hit" || e.type==="strain") actor.hp = Math.max(0, actor.hp - number(e.amount));
    if (e.type === "ko") actor.hp = 0;
    if (e.type === "heal")
      recipient.hp = Math.min(recipient.maxHp, recipient.hp + number(e.amount));
    if (e.type === "guard") recipient.guard = true;
    if(e.formChange){
      const form=e.formChange;
      Object.assign(actor,{name:form.name,sprite:form.sprite,fighterId:form.fighterId,form:form.form,hp:form.hp??actor.hp,maxHp:form.maxHp??actor.maxHp});
      if(form.partnerId)s.units=s.units.filter(u=>u.id!==form.partnerId);
    }
    if (e.type === "transform" || e.formChange) {
      actor.form = getUnit(end, actor.id)?.form;
      s.form = end.form;
      s.giant = end.giant;
    }
    if (e.type === "objective" && end.tailCut) s.tailCut = true;
  }
  function field(r) {
    if (/^fields\/[a-z0-9_-]+\.webp$/i.test(r.start.mission.field || ""))
      return r.start.mission.field;
    const arc =
      r.start.mission.arcIndex >= 6
        ? r.start.mission.arcIndex
        : [0, 1, 2, 3, 4, 5, 5, 5][r.start.base] || 0;
    return "fields/arc" + arc + ".webp";
  }
  let closeActive = null;
  function open({ app, id, art = (k) => "art/" + k, home = () => {} }) {
    closeActive?.();
    let record = null,
      cursor = 0,
      state = null,
      stage = null,
      action = null,
      arena = null;
    let alive = true,
      playing = false,
      speed = 1,
      limit = 0,
      deadline = 0,
      ticker = 0,
      epoch = 0,
      screenOwned = false,
      filter = "All",
      notice = "";
    const mediaClock = clock(),
      $ = (q) => app.querySelector(q);
    const button = (go, label, cls = "", attrs = "") =>
      '<button type="button" data-rp="' +
      go +
      '" class="' +
      cls +
      '" ' +
      attrs +
      ">" +
      label +
      "</button>";
    const pic = (key, cls = "") =>
      '<img class="' + cls + '" src="' + esc(art(key)) + '" alt="">';
    const blank = () =>
      '<span class="rp-placeholder" aria-hidden="true">✦</span>';
    function headshots(units) {
      return units
        .slice(0, 3)
        .map((u) => pic("faces/" + (u.fighterId || u.sprite || u.id) + ".webp"))
        .join("");
    }
    const date = (ts) =>
      new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(ts));
    function stop() {
      playing = false;
      mediaClock.pause();
      if (ticker) cancelAnimationFrame(ticker);
      ticker = 0;
    }
    function clearStage() {
      stop();
      epoch++;
      if (screenOwned) {
        screenOwned = false;
        window.SagaBattleScene?.cancel();
      }
      arena?.destroy();
      arena = null;
      action = null;
    }
    function destroy() {
      if (!alive) return;
      alive = false;
      clearStage();
      app.classList.remove("rp-host");
      app.removeEventListener("click", click);
      app.removeEventListener("change", change);
      app.removeEventListener("input", input);
      app.removeEventListener("keydown", key);
      if (closeActive === destroy) closeActive = null;
    }
    function card(r) {
      const a = r.start.units.filter(
          (u) => u.side === 0 || (u.side == null && u.team === "hero"),
        ),
        b = r.start.units.filter(
          (u) => u.side === 1 || (u.side == null && u.team === "enemy"),
        );
      const tag = r.winner
        ? r.winner + " won"
        : r.outcome === "won"
          ? "Victory"
          : r.outcome === "draw"
            ? "Draw"
            : "Defeat";
      return (
        '<article class="rp-card"><div class="rp-art" style="--rp-art:url(&quot;' +
        esc(art(field(r))) +
        '&quot;)"><span>' +
        esc(r.mode) +
        '</span></div><div class="rp-cardbody"><div class="rp-kicker">' +
        esc(tag) +
        " · ROUND " +
        r.rounds +
        "</div>" +
        "<h3>" +
        esc(r.title) +
        '</h3><div class="rp-faces">' +
        headshots(a) +
        "<b>VS</b>" +
        headshots(b) +
        "</div>" +
        "<p>" +
        esc(date(r.ended)) +
        " · " +
        (r.frames.length + r.skipped) +
        ' actions</p><div class="rp-cardactions">' +
        button(
          "watch",
          "Watch replay ▸",
          "rp-gold",
          'data-id="' + esc(r.id) + '"',
        ) +
        button(
          "pin",
          r.pinned ? "★ Unpin" : "☆ Pin",
          "rp-quiet",
          'data-id="' + esc(r.id) + '" aria-pressed="' + !!r.pinned + '"',
        ) +
        "</div></div></article>"
      );
    }
    function hub() {
      clearStage();
      record = null;
      const items = library(),
        pinned = items.filter((r) => r.pinned),
        recent = items.filter((r) => !r.pinned);
      const section = (title, rows) =>
        rows.length
          ? '<section class="rp-collection"><div class="rp-row"><h2>' +
            title +
            "</h2><span>" +
            rows.length +
            '</span></div><div class="rp-cards">' +
            rows.map(card).join("") +
            "</div></section>"
          : "";
      const cover = items.toSorted((a, b) => b.ended - a.ended)[0];
      app.innerHTML =
        '<section class="rp-shell"><div class="rp-top">' +
        button("home", "← Campaign", "rp-back") +
        '</div><header class="rp-libraryhead" style="--rp-cover:url(&quot;' +
        esc(art(cover ? field(cover) : "fields/arc1.webp")) +
        '&quot;)"><div><p class="rp-kicker">CAPSULE CORP ARCHIVES</p><h1>Battle Theater</h1><p>Watch your finished fights. Jump to a finisher, stop at an impact, or follow a turn one action at a time.</p></div><div class="rp-library-count"><b>' +
        items.length +
        "</b> recordings</div></header>" +
        '<p role="status" class="rp-notice">' +
        esc(
          notice ||
            (dirty.size
              ? "Browser storage is unavailable. New recordings remain in this tab."
              : ""),
        ) +
        "</p>" +
        section("Pinned fights", pinned) +
        section("Recent fights", recent) +
        (!items.length
          ? '<div class="rp-empty">' +
            blank() +
            "<h2>Your first replay starts in battle.</h2><p>Finish a campaign fight, exhibition, or local match. Its recording will appear here.</p>" +
            button("home", "Return to campaign →", "rp-gold") +
            "</div>"
          : '<p class="rp-cap">Your five most recent unpinned fights and up to three pinned fights are kept on this device.</p>') +
        "</section>";
      window.scrollTo(0, 0);
    }
    function viewer(r) {
      clearStage();
      record = r;
      filter = "All";
      cursor = 0;
      state = copy(r.start);
      notice = "";
      speed = 1;
      mediaClock.setRate(1);
      app.innerHTML =
        '<section class="rp-shell"><div class="rp-top">' +
        button("hub", "← All recordings", "rp-back") +
        "<span>BATTLE THEATER</span></div>" +
        '<header class="rp-head"><div><p class="rp-kicker">' +
        esc(r.mode) +
        " · " +
        esc(r.start.mission.location || "Battlefield") +
        "</p><h1>" +
        esc(r.title) +
        "</h1></div>" +
        button(
          "pin",
          r.pinned ? "★ Unpin" : "☆ Pin replay",
          "rp-quiet",
          'data-id="' + esc(r.id) + '" aria-pressed="' + !!r.pinned + '"',
        ) +
        "</header>" +
        '<div class="rp-view"><div class="rp-left"><div class="rp-stage"><canvas tabindex="0" aria-label="Recorded battle. Use Space to play or pause, and left or right arrows to step."></canvas><span class="rp-stage-label">◉ REPLAY</span><div class="rp-zoom">' +
        button("out", "−", "", 'aria-label="Zoom out"') +
        button("in", "+", "", 'aria-label="Zoom in"') +
        '</div><div class="rp-caption" id="rp-caption"></div></div>' +
        '<section class="rp-controls"><div class="rp-timeline"><span id="rp-number"></span><input id="rp-range" type="range" min="0" max="' +
        r.frames.length +
        '" value="0" step="1" aria-label="Scrub recorded actions"><span>' +
        r.frames.length +
        "</span></div>" +
        '<div class="rp-transport">' +
        button(
          "start",
          "|◀",
          "rp-icon",
          'aria-label="Opening position" title="Opening position"',
        ) +
        button(
          "prev",
          "◀",
          "rp-icon",
          'aria-label="Previous action" title="Previous action"',
        ) +
        button("play", "Play ▸", "rp-play") +
        button(
          "next",
          "▶",
          "rp-icon",
          'aria-label="Next action" title="Next action"',
        ) +
        button(
          "end",
          "▶|",
          "rp-icon",
          'aria-label="Final position" title="Final position"',
        ) +
        button(
          "speed",
          "1×",
          "rp-rate",
          'aria-label="Playback speed, 1×" title="Change playback speed"',
        ) +
        "</div></section>" +
        '<section class="rp-inspect"><div class="rp-row"><h2>Action inspector</h2>' +
        button("cut", "Watch cutaway", "rp-quiet") +
        '</div><label>Recorded action <select id="rp-action"></select></label><div id="rp-log"></div></section></div>' +
        '<aside class="rp-right"><section class="rp-squad"><div class="rp-row"><h2>Battle state</h2><span id="rp-round"></span></div><div id="rp-units"></div></section>' +
        '<section class="rp-highlights"><div class="rp-row"><h2>Highlights</h2><select id="rp-filter" aria-label="Filter highlights"></select></div><div id="rp-moments"></div></section></aside></div>' +
        '<p id="rp-message" class="rp-notice" role="status"></p></section>';
      $("#rp-action").innerHTML =
        '<option value="0">Opening position</option>' +
        r.frames
          .map(
            (f, i) =>
              '<option value="' +
              (i + 1) +
              '">' +
              (i + 1 + r.skipped) +
              ". Round " +
              f.round +
              " · " +
              esc(frameTitle(f)) +
              "</option>",
          )
          .join("");
      $("#rp-filter").innerHTML = [
        "All",
        "Team finisher",
        "Solo combo",
        "Transformation",
        "Knockout",
        "Critical",
        "Evade",
      ]
        .map((x) => "<option>" + x + "</option>")
        .join("");
      stage = $(".rp-stage canvas");
      mount();
      renderMoments();
      settled();
      window.scrollTo(0, 0);
    }
    function mount() {
      arena?.destroy();
      arena = window.DBArena.mount(stage, { clock: mediaClock });
      window.DBArena.preload?.(state);
    }
    function paint(s) {
      const danger = window.DBEngine?.intent(s)?.targets || [];
      arena?.setState(s, {
        targets: [],
        threats: terminal(s.phase) ? [] : danger,
      });
    }
    function showUnits(s) {
      const v = s.versus && s.hotseat,
        side = v ? Number(v.side) : null;
      $("#rp-round").textContent =
        "ROUND " +
        s.round +
        (v ? " · TURN " + v.turn : s.reactionPending ? " · REACTION" : "");
      const title = (n) =>
        v ? s.hotseat.teams[n].name : n === 0 ? "Your squad" : "Opposing squad";
      const rows = [0, 1].map((n) => {
        const team = s.units.filter((u) =>
          v ? u.side === n : u.team === (n === 0 ? "hero" : "enemy"),
        );
        return (
          '<section class="rp-team"><h3>' +
          esc(title(n)) +
          (side === n ? " · on turn" : "") +
          "</h3>" +
          team
            .map((u) => {
              const sprite = u.form
                ? u.kit?.transformSprite ||
                  (u.form === "Super Saiyan"
                    ? "ssjgoku"
                    : u.form === "Kaio-ken"
                      ? "kaioken"
                      : u.sprite)
                : u.sprite;
              const face =
                window.SAGA_ASSETS?.["faces/" + sprite + ".webp"] ||
                window.SAGA_ASSET_INDEX?.has?.("faces/" + sprite + ".webp")
                  ? sprite
                  : u.fighterId || u.sprite || u.id;
              return (
                '<div class="rp-unit' +
                (u.id === s.active && u.hp > 0 ? " active" : "") +
                (u.hp <= 0 ? " down" : "") +
                '" data-unit="' +
                esc(u.id) +
                '">' +
                pic("faces/" + face + ".webp") +
                "<div><strong>" +
                esc(u.name) +
                "</strong><small>" +
                u.hp +
                " / " +
                u.maxHp +
                " HP · " +
                u.ki +
                " " +
                esc(u.kit?.resource || "Ki") +
                "</small>" +
                '<i><em style="width:' +
                Math.max(0, Math.min(100, (100 * u.hp) / u.maxHp)) +
                '%"></em></i></div></div>'
              );
            })
            .join("") +
          "</section>"
        );
      });
      $("#rp-units").innerHTML = rows.join("");
    }
    function selectedIndex() {
      return action ? action.index : Math.max(0, cursor - 1);
    }
    function updateButtons() {
      const n = record.frames.length;
      $("#rp-range").value = cursor;
      $("#rp-action").value = action ? cursor + 1 : cursor;
      $("#rp-number").textContent = action ? cursor + 1 + " ▸" : String(cursor);
      const play = $('[data-rp="play"]');
      play.textContent = playing
        ? "Ⅱ Pause"
        : cursor === n
          ? "↻ Replay"
          : "Play ▸";
      play.setAttribute("aria-label", playing ? "Pause replay" : "Play replay");
      const rate = $('[data-rp="speed"]');
      rate.textContent = speed + "×";
      rate.setAttribute("aria-label", "Playback speed, " + speed + "×");
      $('[data-rp="prev"]').disabled = !cursor && !action;
      $('[data-rp="start"]').disabled = !cursor && !action;
      $('[data-rp="next"]').disabled = cursor >= n;
      $('[data-rp="end"]').disabled = cursor >= n && !action;
      const selected = record.frames[selectedIndex()];
      const groups =
        selected && window.SagaPlayback?.groups(selected.events, "all");
      $('[data-rp="cut"]').hidden =
        !window.SagaBattleScene || !groups?.headers.size;
    }
    function renderLog(frame, currentEvent = -1) {
      $("#rp-log").innerHTML = frame
        ? '<p class="rp-stepname">' +
          esc(frameTitle(frame)) +
          "</p><ol>" +
          frame.events
            .map(
              (e, i) =>
                '<li class="' +
                (i === currentEvent ? "current" : "") +
                '">' +
                esc(e.text || e.technique || e.type) +
                "</li>",
            )
            .join("") +
          "</ol>"
        : "<p>Choose Play or step forward to inspect the first action.</p>";
    }
    function renderMoments() {
      const entries = record.frames
        .map((f, i) => ({ f, i, tags: moments(f) }))
        .filter(
          (x) => x.tags.length && (filter === "All" || x.tags.includes(filter)),
        );
      $("#rp-moments").innerHTML = entries.length
        ? entries
            .map(({ f, i, tags }) =>
              button(
                "highlight",
                "<span>" +
                  esc(tags.join(" · ")) +
                  "</span><strong>" +
                  esc(frameTitle(f)) +
                  "</strong><small>Round " +
                  f.round +
                  " · action " +
                  (i + 1 + record.skipped) +
                  "</small>",
                "rp-mark",
                'data-index="' + i + '"',
              ),
            )
            .join("")
        : "<p>No " +
          (filter === "All"
            ? "highlighted moments"
            : esc(filter.toLowerCase()) + " moments") +
          " in this recording.</p>";
    }
    function settled() {
      paint(state);
      showUnits(state);
      updateButtons();
      renderLog(cursor ? record.frames[cursor - 1] : null);
      $("#rp-caption").textContent =
        cursor === 0
          ? "Opening position"
          : cursor === record.frames.length
            ? record.winner
              ? record.winner + " wins."
              : state.result || "Battle finished."
            : frameTitle(record.frames[cursor - 1]);
      $("#rp-message").textContent =
        notice ||
        (record.skipped
          ? "The first " +
            record.skipped +
            " actions exceeded the recording limit. Playback starts at the next complete checkpoint."
          : record.partial
            ? "Recording began after this battle was already under way."
            : "");
    }
    function seek(n) {
      if (!record) return;
      const interrupted = playing || !!action;
      stop();
      epoch++;
      if (screenOwned) {
        window.SagaBattleScene?.cancel();
        screenOwned = false;
      }
      cursor = Math.max(
        0,
        Math.min(record.frames.length, Math.trunc(Number(n) || 0)),
      );
      action = null;
      state = stateAt(record, cursor);
      if (interrupted || !arena) mount();
      settled();
    }
    function beginAction() {
      const f = record.frames[cursor],
        s = copy(state);
      s.active = f.actor;
      s.phase = f.phase || "player";
      action = {
        index: cursor,
        frame: f,
        step: 0,
        presentation: s,
        end: apply(copy(s), f),
      };
      paint(s);
      showUnits(s);
      updateButtons();
      renderLog(f);
    }
    function pump() {
      ticker = 0;
      if (!playing || !alive || !record) return;
      const now = mediaClock.now();
      if (now >= deadline) {
        if (!action) {
          if (cursor >= limit) {
            stop();
            updateButtons();
            return;
          }
          beginAction();
        }
        if (action.step >= action.frame.events.length) {
          state = action.end;
          cursor++;
          action = null;
          settled();
          if (cursor >= limit) {
            stop();
            updateButtons();
            return;
          }
          deadline = now + 100;
        } else {
          const n = action.step++,
            e = action.frame.events[n];
          displayEvent(action.presentation, e, action.end);
          paint(action.presentation);
          showUnits(action.presentation);
          $("#rp-caption").textContent = e.text || e.technique || e.type;
          renderLog(action.frame, n);
          const duration = arena.play(e) || 0;
          deadline =
            now +
            (duration ||
              (["round", "win", "lose"].includes(e.type) ? 330 : 180));
        }
      }
      if (playing) ticker = requestAnimationFrame(pump);
    }
    function play(to = record.frames.length) {
      if (cursor >= record.frames.length) seek(0);
      limit = Math.max(cursor + 1, Math.min(record.frames.length, to));
      playing = true;
      mediaClock.play();
      updateButtons();
      if (!action) deadline = mediaClock.now();
      if (!ticker) ticker = requestAnimationFrame(pump);
    }
    function toggle() {
      if (playing) {
        stop();
        updateButtons();
      } else play(action ? limit : record.frames.length);
    }
    async function cutaway() {
      if (screenOwned || !record) return;
      const index = selectedIndex(),
        f = record.frames[index],
        groups = f && window.SagaPlayback?.groups(f.events, "all");
      if (!groups?.headers.size) return;
      seek(index);
      const token = epoch,
        before = copy(state),
        end = apply(copy(before), f);
      before.active = f.actor;
      before.phase = f.phase || "player";
      screenOwned = true;
      try {
        for (const e of f.events) {
          if (token !== epoch || !alive) return;
          if (groups.headers.has(e) && window.SagaBattleScene.supports(e)) {
            const result = await window.SagaBattleScene.play({
              before: copy(before),
              event: e,
              hits: groups.headers.get(e),
              art,
              fast: false,
            });
            if (result.skipped) break;
          }
          displayEvent(before, e, end);
        }
      } finally {
        if (token === epoch && alive) {
          screenOwned = false;
          seek(index + 1);
        }
      }
    }
    function togglePin(id) {
      const r = library().find((r) => r.id === id);
      if (!r) return;
      const result = pin(id, !r.pinned);
      notice = result.ok
        ? r.pinned
          ? "Replay unpinned."
          : "Replay pinned."
        : result.reason || "Could not pin this replay.";
      if (record) {
        record.pinned = result.ok ? !r.pinned : r.pinned;
        const b = $('[data-rp="pin"]');
        b.textContent = record.pinned ? "★ Unpin" : "☆ Pin replay";
        b.setAttribute("aria-pressed", String(record.pinned));
        $("#rp-message").textContent = notice;
      } else hub();
    }
    function click(event) {
      const b = event.target.closest("[data-rp]");
      if (!b || !app.contains(b) || b.disabled) return;
      const k = b.dataset.rp;
      if (k === "home") {
        destroy();
        home();
        return;
      }
      if (k === "hub") {
        hub();
        return;
      }
      if (k === "watch") {
        const r = library().find((r) => r.id === b.dataset.id);
        if (r) viewer(r);
        else hub();
        return;
      }
      if (k === "pin") {
        togglePin(b.dataset.id);
        return;
      }
      if (!record) return;
      if (k === "play") toggle();
      if (k === "prev") seek(cursor - (action ? 0 : 1));
      if (k === "next") seek(cursor + 1);
      if (k === "start") seek(0);
      if (k === "end") seek(record.frames.length);
      if (k === "speed") {
        speed = speed === 1 ? 2 : 1;
        mediaClock.setRate(speed);
        updateButtons();
      }
      if (k === "highlight") {
        const i = Number(b.dataset.index);
        seek(i);
        play(i + 1);
      }
      if (k === "cut") cutaway();
      if (k === "in" || k === "out") arena.zoomBy(k === "in" ? 1 : -1);
    }
    function input(e) {
      if (e.target.id === "rp-range") seek(e.target.value);
    }
    function change(e) {
      if (e.target.id === "rp-action") seek(e.target.value);
      if (e.target.id === "rp-filter") {
        filter = e.target.value;
        renderMoments();
      }
    }
    function key(e) {
      if (
        !record ||
        screenOwned ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target.closest("input,select,button")
      )
        return;
      const map = {
        " ": toggle,
        ArrowLeft: () => seek(cursor - (action ? 0 : 1)),
        ArrowRight: () => seek(cursor + 1),
        Home: () => seek(0),
        End: () => seek(record.frames.length),
      };
      if (map[e.key]) {
        e.preventDefault();
        e.stopPropagation();
        map[e.key]();
      }
    }
    app.addEventListener("click", click);
    app.addEventListener("change", change);
    app.addEventListener("input", input);
    app.addEventListener("keydown", key);
    app.classList.add("rp-host");
    closeActive = destroy;
    const match = id && library().find((r) => r.id === id);
    if (match) viewer(match);
    else {
      if (id) notice = "That recording is no longer in the library.";
      hub();
    }
    return { destroy };
  }
  window.SagaReplays = {
    capture,
    completedFor,
    pin,
    list,
    open,
    close() {
      closeActive?.();
    },
  };
})();
