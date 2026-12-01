/* Campaign Training Hall. Each deployment keeps its own snapshot of pilot training. */
(() => {
  "use strict";
  const root = typeof window === "undefined" ? globalThis : window;
  const reward = 3;
  const stats = [
    {
      id: "hp",
      name: "Vitality",
      unit: "HP",
      step: 4,
      max: 3,
      detail: "Starting and maximum HP",
    },
    {
      id: "ki",
      name: "Energy",
      unit: "Ki",
      step: 1,
      max: 2,
      detail: "Starting and maximum Ki",
    },
    {
      id: "accuracy",
      name: "Accuracy",
      unit: "pt",
      step: 2,
      max: 3,
      detail: "Hit chance on rolled attacks",
    },
    {
      id: "evasion",
      name: "Evasion",
      unit: "pt",
      step: 2,
      max: 3,
      detail: "Reduction to enemy hit chance",
    },
  ];
  const object = (value) =>
    value !== null && typeof value === "object" && !Array.isArray(value);
  const rankCost = (rank) => (rank * (rank + 1)) / 2;
  const blank = () => ({ hp: 0, ki: 0, accuracy: 0, evasion: 0 });

  function pilots() {
    const byId = new Map();
    for (const stage of root.SAGA_STAGES) {
      for (const f of root.DBEngine.roster(stage.index)) {
        if (!byId.has(f.id))
          byId.set(f.id, {
            id: f.id,
            name: f.name,
            sprite: f.sprite || f.id,
            role: f.role,
            debut: stage.index + 1,
            arc: stage.arcIndex,
          });
      }
    }
    return [...byId.values()];
  }

  function earnings(profile) {
    let clears = 0,
      mastered = 0;
    for (const stage of root.SAGA_STAGES) {
      const result = profile.records?.[stage.index];
      if (!object(result)) continue;
      const hasRank = ["S", "A", "B"].includes(result.rank);
      const hasRounds = Number.isInteger(result.rounds) && result.rounds > 0;
      const valid =
        (hasRank || hasRounds) &&
        (result.rank == null || hasRank) &&
        (result.rounds == null || hasRounds);
      if (valid) {
        clears++;
        if (result.mastered === true) mastered++;
      }
    }
    return {
      clears,
      mastered,
      base: clears * reward,
      bonus: mastered,
      earned: clears * reward + mastered,
    };
  }

  function points(ranks) {
    return stats.reduce((sum, s) => sum + rankCost(ranks?.[s.id] || 0), 0);
  }

  function spent(loadouts) {
    return Object.values(loadouts).reduce(
      (sum, ranks) => sum + points(ranks),
      0,
    );
  }

  function loadouts(profile, roster = pilots()) {
    const clean = {};
    let remaining = earnings(profile).earned;
    const saved = profile.training?.pilots;
    if (!object(saved)) return clean;
    for (const { id } of roster) {
      if (!Object.hasOwn(saved, id) || !object(saved[id])) continue;
      const ranks = blank();
      for (const s of stats) {
        const value = saved[id][s.id];
        let rank = Number.isInteger(value)
          ? Math.max(0, Math.min(s.max, value))
          : 0;
        while (rankCost(rank) > remaining) rank--;
        ranks[s.id] = rank;
        remaining -= rankCost(rank);
      }
      if (points(ranks)) clean[id] = ranks;
    }
    return clean;
  }

  function wallet(profile) {
    const account = earnings(profile);
    const used = spent(loadouts(profile));
    return { ...account, spent: used, available: account.earned - used };
  }

  function bonuses(ranks) {
    const result = blank();
    for (const s of stats) result[s.id] = (ranks?.[s.id] || 0) * s.step;
    return result;
  }

  function commit(profile, proposed) {
    if (!object(proposed)) return false;
    const allowed = new Set(pilots().map((f) => f.id));
    const clean = {};
    for (const [id, values] of Object.entries(proposed)) {
      if (!allowed.has(id) || !object(values)) return false;
      const ranks = blank();
      for (const s of stats) {
        const rank = values[s.id] ?? 0;
        if (!Number.isInteger(rank) || rank < 0 || rank > s.max) return false;
        ranks[s.id] = rank;
      }
      if (points(ranks)) clean[id] = ranks;
    }
    if (spent(clean) > earnings(profile).earned) return false;
    profile.training = { version: 1, pilots: clean };
    return true;
  }

  function campaign(state) {
    return (
      state?.exhibition === false &&
      !state.versus &&
      !state.cup &&
      state.voyageIndex == null &&
      !state.route &&
      !state.routeId &&
      !state.dojo
    );
  }

  function apply(state, profile) {
    if (
      !campaign(state) ||
      state.training ||
      state.round !== 1 ||
      state.stats?.actions !== 0 ||
      state.phase !== "player"
    )
      return state;
    const levels = loadouts(profile);
    const units = {};
    for (const u of state.units) {
      if (u.team !== "hero") continue;
      const selected = levels[u.fighterId || u.id];
      if (!selected) continue;
      const b = bonuses(selected);
      u.hp += b.hp;
      u.maxHp += b.hp;
      u.ki += b.ki;
      u.maxKi += b.ki;
      units[u.id] = b;
    }
    state.training = { version: 1, units };
    return state;
  }

  function modifiers(state, attacker, target) {
    const trained = campaign(state) ? state.training?.units : null;
    const accuracy =
      attacker?.team === "hero" ? trained?.[attacker.id]?.accuracy || 0 : 0;
    const evasion =
      target?.team === "hero" ? trained?.[target.id]?.evasion || 0 : 0;
    return { accuracy, evasion, net: accuracy - evasion };
  }

  function adjustAccuracy(state, attacker, target, accuracy, factors) {
    const mod = modifiers(state, attacker, target);
    if (mod.accuracy) factors?.push("Trained accuracy +" + mod.accuracy);
    if (mod.evasion) factors?.push("Trained evasion −" + mod.evasion);
    return accuracy + mod.net;
  }

  const esc = (value) =>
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
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const same = (left, right, roster) =>
    roster.every((f) =>
      stats.every(
        (s) => (left[f.id]?.[s.id] || 0) === (right[f.id]?.[s.id] || 0),
      ),
    );

  function open({ app, profile, save, art, home }) {
    const roster = pilots();
    let original = loadouts(profile, roster),
      draft = clone(original);
    let selected = roster.find((f) => original[f.id]) || roster[0];
    let filter = "",
      message = "";
    if (!selected) throw Error("The campaign roster is unavailable.");
    const earned = () => earnings(profile).earned;
    const balance = () => earned() - spent(draft);
    const changed = () => !same(original, draft, roster);
    app.innerHTML = `<section class="th-hall" aria-label="Training Hall">
      <button type="button" data-th="home" class="th-back">← Campaign</button>
      <header class="th-header"><div><h1>Training Hall</h1>
      <p>Earn ${reward} Training Points per campaign clear and 1 more for mastering it. Free respecs let you try a different build.</p></div>
      <div class="th-wallet" aria-label="Current Training Points"></div></header>
      <div class="th-layout">
        <aside class="th-roster"><div class="th-rosterhead"><h2>Fighters</h2><span class="th-count"></span></div>
        <label class="th-search"><span>Search fighters</span><input type="search" placeholder="Search fighters or roles" autocomplete="off"></label>
        <div class="th-list" aria-label="Campaign fighters"></div></aside>
        <section class="th-sheet" aria-label="Selected fighter"><div class="th-hero"></div>
        <div class="th-editor"><div class="th-edhead"><h2>Training</h2><button type="button" data-th="respec" class="th-minor">Reset fighter</button></div>
        <div class="th-stats"></div>
        <div class="th-foot"><div><strong class="th-cost"></strong><div class="th-note">Free respec · Applies next campaign sortie</div></div>
        <div class="th-actions"><button type="button" data-th="undo" class="th-secondary">Undo changes</button>
        <button type="button" data-th="save" class="th-primary">Save training</button></div></div>
        <div class="th-status" role="status" aria-live="polite"></div></div></section>
      </div></section>`;
    const hall = app.querySelector(".th-hall");
    const el = (cls) => hall.querySelector(cls);
    const search = el(".th-search input");

    function renderRoster() {
      const query = filter.trim().toLocaleLowerCase();
      const filtered = roster.filter((f) =>
        (f.name + " " + f.role).toLocaleLowerCase().includes(query),
      );
      el(".th-count").textContent = filtered.length + " / " + roster.length;
      el(".th-list").innerHTML = filtered.length
        ? filtered
            .map((f) => {
              const invested = points(draft[f.id]);
              return `<button type="button" class="th-fighter" data-th="fighter" data-id="${esc(f.id)}" aria-pressed="${f.id === selected.id}">
          <img src="${esc(art("faces/" + f.sprite + ".webp"))}" alt="">
          <span><b>${esc(f.name)}</b><small>${esc(f.role)}</small></span>
          <em>${invested ? invested + " TP" : ""}</em></button>`;
            })
            .join("")
        : '<p class="th-empty">No fighters match this search.</p>';
    }

    function renderHero() {
      const f = selected;
      el(".th-hero").innerHTML =
        `<img class="th-environment" src="${esc(art("fields/arc" + f.arc + ".webp"))}" alt="">
        <div class="th-herocopy"><span>${esc(f.role)}</span><h2>${esc(f.name)}</h2>
        <p>Campaign debut · Ep. ${String(f.debut).padStart(2, "0")}</p></div>
        <img class="th-sprite" src="${esc(art("sprites/" + f.sprite + ".webp"))}" alt="">`;
    }

    function renderEditor() {
      const ranks = draft[selected.id] || blank();
      const saved = original[selected.id] || blank();
      const free = balance(),
        pending = changed(),
        used = spent(draft);
      const account = earnings(profile);
      el(".th-wallet").innerHTML =
        `<span>${pending ? "TP after saving" : "Available TP"}</span><b>${free}</b><small>${account.base} from clears · ${account.bonus} mastery · ${used} allocated</small>`;
      el(".th-stats").innerHTML = stats
        .map((s) => {
          const rank = ranks[s.id],
            prev = saved[s.id],
            delta = rank !== prev;
          const limit = rank >= s.max;
          const less = `<button type="button" data-th="minus" data-id="${s.id}" aria-label="Decrease ${s.name}" ${rank === 0 ? "disabled" : ""}>−</button>`;
          const more = `<button type="button" data-th="plus" data-id="${s.id}" aria-label="Increase ${s.name}" ${limit || free < rank + 1 ? "disabled" : ""}>+</button>`;
          return `<div class="th-stat ${delta ? "th-dirty" : ""}">
          <div class="th-statname"><strong>${s.name}</strong><small>${s.detail}</small></div>
          <div class="th-bonus">${delta ? "<del>+" + prev * s.step + "</del> " : ""}<b>+${rank * s.step}</b> ${s.unit}</div>
          <div class="th-control"><div><small>Rank ${rank}/${s.max}</small>
            <span class="th-pips" aria-hidden="true">${Array.from({ length: s.max }, (_, i) => '<i class="' + (i < rank ? "on" : "") + '"></i>').join("")}</span></div>
          <div class="th-stepper">${less}${more}</div></div>
          <small class="th-price">${limit ? "Max rank" : "Next · " + (rank + 1) + " TP"}</small>
        </div>`;
        })
        .join("");
      const changeCost = used - spent(original);
      el(".th-cost").textContent = !pending
        ? "Current loadout"
        : changeCost > 0
          ? "Spend " + changeCost + " TP"
          : changeCost < 0
            ? "Refund " + -changeCost + " TP"
            : "Reallocate training";
      el('[data-th="respec"]').disabled = !points(ranks);
      el('[data-th="undo"]').disabled = !pending;
      el('[data-th="save"]').disabled = !pending;
      el(".th-status").textContent = message;
    }

    function redraw() {
      renderRoster();
      renderHero();
      renderEditor();
    }

    search.addEventListener("input", () => {
      filter = search.value;
      renderRoster();
    });
    hall.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-th]");
      if (!button || button.disabled || !hall.contains(button)) return;
      const action = button.dataset.th,
        id = button.dataset.id;
      if (action === "home") {
        home();
        return;
      }
      if (action === "fighter") {
        selected = roster.find((f) => f.id === id) || selected;
        message = "";
        redraw();
        el('.th-fighter[aria-pressed="true"]')?.focus({ preventScroll: true });
        return;
      }
      if (action === "plus" || action === "minus") {
        const spec = stats.find((s) => s.id === id);
        if (!spec) return;
        const ranks = draft[selected.id] || blank(),
          rank = ranks[id];
        if (action === "plus" && (rank >= spec.max || balance() < rank + 1))
          return;
        if (action === "minus" && rank === 0) return;
        ranks[id] += action === "plus" ? 1 : -1;
        if (points(ranks)) draft[selected.id] = ranks;
        else delete draft[selected.id];
        message = spec.name + " · rank " + ranks[id] + " preview";
      } else if (action === "respec") {
        delete draft[selected.id];
        message = "Reset preview for " + selected.name + ".";
      } else if (action === "undo") {
        draft = clone(original);
        message = "Unsaved changes cleared.";
      } else if (action === "save") {
        if (!commit(profile, draft)) {
          message = "Review the available points before saving.";
          renderEditor();
          return;
        }
        original = loadouts(profile, roster);
        draft = clone(original);
        save();
        message = "Training saved for the next campaign sortie.";
      }
      renderRoster();
      renderEditor();
      if (id) {
        const next = el(`[data-th="${action}"][data-id="${id}"]`);
        (next && !next.disabled
          ? next
          : el(
              `[data-th="${action === "plus" ? "minus" : "plus"}"][data-id="${id}"]`,
            )
        )?.focus({ preventScroll: true });
      }
    });
    redraw();
  }

  root.SagaTraining = {
    open,
    apply,
    modifiers,
    adjustAccuracy,
    pilots,
    wallet,
    loadouts,
    commit,
    bonus: (profile, id) => bonuses(loadouts(profile)[id]),
  };
})();
