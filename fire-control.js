/* Explore a move and attack on disposable copies of the current state. */
window.SagaFireControl = (() => {
  const E = window.DBEngine,
    esc = (v) =>
      String(v ?? "").replace(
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
  const square = (id) => {
    const [q, r] = id.split(",").map(Number);
    return String.fromCharCode(65 + q) + (r + 1);
  };
  function catalog(s) {
    return E.moves(s).filter((m) => m.strength > 0);
  }
  function calculate(s, weapon, foe) {
    const pilot = s.units.find((u) => u.id === s.active),
      target = s.units.find(
        (u) => u.id === foe && u.hp > 0 && u.team === "enemy",
      );
    if (!pilot || !target || s.phase !== "player" || s.reactionPending)
      return [];
    const commands = E.moves(s),
      move = commands.find((m) => m.id === "move"),
      attack = commands.find((m) => m.id === weapon);
    if (!attack) return [];
    const origins = [
        pilot.cell,
        ...(s.sortie && move?.enabled && !attack.stationary
          ? move.targets
          : []),
      ],
      threats = E.intent(s).threats || [],
      out = [];
    for (const origin of origins) {
      let preview = s;
      if (origin !== pilot.cell) {
        preview = structuredClone(s);
        const r = E.act(preview, "move", origin);
        if (
          !r.ok ||
          preview.phase !== "player" ||
          preview.active !== pilot.id ||
          preview.round !== s.round ||
          preview.reactionPending
        )
          continue;
      }
      const m = E.moves(preview).find((a) => a.id === weapon);
      if (!m?.enabled || !m.targets.includes(target.cell)) continue;
      const danger = threats.filter((t) => t.targets.includes(origin));
      const incoming = danger
        .map((t) => E.threatOdds(preview, t, pilot.id))
        .filter(Boolean);
      const odds = E.combatOdds(preview, weapon, target.cell);
      out.push({
        cell: origin,
        current: origin === pilot.cell,
        terrain: preview.cells.find((c) => c.id === origin).terrain,
        distance: E.distance(pilot.cell, origin),
        damage: E.preview(preview, weapon, target.cell),
        hit: odds?.accuracy ?? 100,
        crit: odds?.critical ?? 0,
        danger: danger.length,
        exposure: incoming.reduce(
          (n, v) => n + (v.normal * v.accuracy) / 100,
          0,
        ),
        threats: danger.map((t) => t.name),
      });
    }
    return out.sort(
      (a, b) =>
        a.danger - b.danger ||
        a.exposure - b.exposure ||
        b.hit - a.hit ||
        b.damage - a.damage ||
        Number(b.current) - Number(a.current) ||
        a.distance - b.distance ||
        a.cell.localeCompare(b.cell),
    );
  }
  function create(s, weapon, enemy) {
    const weapons = catalog(s);
    const enemies = s.units.filter((u) => u.hp > 0 && u.team === "enemy");
    if (!weapons.length || !enemies.length) return null;
    const target =
      enemies.find((f) => f.id === enemy) ||
      enemies.find((f) => f.leader) ||
      enemies[0];
    const choice =
      weapons.find((m) => m.id === weapon) ||
      weapons.find((m) => m.id === "strike") ||
      weapons[0];
    const routes = calculate(s, choice.id, target.id);
    return {
      weapon: choice.id,
      foe: target.id,
      foeCell: target.cell,
      technique: choice,
      target,
      weapons,
      enemies,
      routes,
      selected: routes[0]?.cell || "",
    };
  }
  function controls(p) {
    const row = p.routes.find((r) => r.cell === p.selected);
    const weapons = p.weapons
      .map(
        (m) =>
          '<option value="' +
          esc(m.id) +
          '" ' +
          (m.id === p.weapon ? "selected" : "") +
          ">" +
          esc(m.name) +
          (m.stationary ? " · stationary" : "") +
          "</option>",
      )
      .join("");
    const enemies = p.enemies
      .map(
        (f) =>
          '<option value="' +
          esc(f.id) +
          '" ' +
          (f.id === p.foe ? "selected" : "") +
          ">" +
          esc(f.name) +
          "</option>",
      )
      .join("");
    const squares = p.routes
      .map(
        (r) =>
          '<option value="' +
          r.cell +
          '" ' +
          (r.cell === p.selected ? "selected" : "") +
          ">" +
          square(r.cell) +
          (r.current ? " · current" : "") +
          " · " +
          esc(r.terrain) +
          (r.danger ? " · threatened" : " · clear") +
          "</option>",
      )
      .join("");
    return (
      '<div class="fc-panel"><label>Technique<select id="fc-weapon">' +
      weapons +
      '</select></label><label>Target<select id="fc-enemy">' +
      enemies +
      "</select></label>" +
      (row
        ? '<label>Firing position<select id="fc-cell">' +
          squares +
          '</select></label><div class="fc-readout"><strong>' +
          row.hit +
          "% hit</strong><strong>" +
          row.damage +
          " normal DMG</strong></div><p>" +
          esc(
            row.danger
              ? "Threatened by " + row.threats.join(" and ") + "."
              : "Clear of every currently announced enemy attack.",
          ) +
          "</p>"
        : '<p class="fc-empty">' +
          esc(
            p.technique.reason ||
              "No legal position for this technique and target.",
          ) +
          "</p>") +
      '<div class="row">' +
      (row
        ? '<button class="btn primary" data-go="fccommit">' +
          (row.current ? "Review attack" : "Move & review") +
          "</button>"
        : "") +
      '<button class="mutebtn" data-go="fccancel">Close planner</button></div></div>'
    );
  }
  return { create, calculate, controls, square };
})();
