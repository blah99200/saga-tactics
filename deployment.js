/* Opening positions are planning data. A preview never mutates a saved fight. */
window.SagaDeployment = (() => {
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const esc = (v) =>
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
  const heroes = (s) => s.units.filter((u) => u.team === "hero");
  const coords = (id) => {
    const [q, r] = id.split(",").map(Number);
    return String.fromCharCode(65 + q) + (r + 1);
  };
  let destroyCurrent = null;
  function zone(s) {
    // Anchor to the authored opening, even after a pilot has been repositioned.
    const anchors = s.openingCells || heroes(s).map((u) => u.cell);
    const reserved = new Set(
      s.units.filter((u) => u.team === "enemy").map((u) => u.cell),
    );
    return s.cells
      .filter(
        (c) =>
          !reserved.has(c.id) &&
          !c.special &&
          !c.opTile &&
          (anchors.includes(c.id) ||
            (c.q <= Math.floor((s.width - 1) * 0.34) &&
              anchors.some((v) => DBEngine.distance(c.id, v) <= 2))),
      )
      .map((c) => c.id);
  }
  function arrange(s, positions) {
    if (
      !positions ||
      typeof positions !== "object" ||
      s.stats.actions ||
      s.round !== 1
    )
      return false;
    s.openingCells ??= heroes(s).map((u) => u.cell);
    const allowed = new Set(zone(s)),
      all = s.units.map((u) =>
        u.team === "hero" ? positions[u.fighterId || u.id] || u.cell : u.cell,
      );
    if (
      heroes(s).some(
        (u) => !allowed.has(positions[u.fighterId || u.id] || u.cell),
      ) ||
      new Set(all).size !== all.length
    )
      return false;
    return DBEngine.deploy(s, all);
  }
  function open({ app, state, prior, art, done, back, launch }) {
    destroyCurrent?.();
    const s = clone(state),
      base = heroes(s).map((u) => u.cell),
      pilots = heroes(s);
    s.openingCells = base;
    arrange(s, prior);
    let selected = pilots[0].id,
      enemy = "",
      closed = false,
      feedback = "";
    const area = new Set(zone(s));
    const positions = () =>
      Object.fromEntries(pilots.map((u) => [u.fighterId || u.id, u.cell]));
    const picture = (u) =>
      art(
        "faces/" +
          (u.sprite === "goku" && s.chapter < 17
            ? s.chapter < 3
              ? "kidgoku"
              : "kidturtle"
            : ["krillin", "gohan"].includes(u.sprite) &&
                s.chapter >= 24 &&
                s.chapter < 36
              ? "namek" + u.sprite
              : u.sprite) +
          ".webp",
      );
    app.innerHTML =
      '<div class="crumb"><button data-deploy="back">Mission briefing</button> / Deployment</div><div class="page-head"><div><div class="eyebrow">SORTIE PREPARATION</div><h1 class="page-title">Deployment map</h1><p>' +
      esc(s.mission.title) +
      " · " +
      esc(s.mission.location) +
      '</p></div></div><div class="deployment-grid"><div><div class="deploy-field"><canvas aria-label="Deployment zone. Select an ally, then a highlighted hex."></canvas><span class="mapbadge">DEPLOYMENT ZONE</span></div><div class="deploy-status" aria-live="polite"></div><div class="deploy-picker"><label>Starting hex <select aria-label="Starting hex"></select></label><button data-deploy="place" class="mutebtn">Place fighter</button></div></div><aside class="panel deploy-sidebar"><h2>Squad formation</h2><div class="deploy-pilots"></div><h3>Enemy intel</h3><div class="deploy-enemies"></div><div class="deploy-intel"></div><div class="row"><button class="btn primary" data-deploy="launch">Launch sortie</button><button class="mutebtn" data-deploy="save">Save formation</button><button class="mutebtn" data-deploy="reset">Reset</button></div></aside></div>';
    const canvas = app.querySelector("canvas");
    const arena = DBArena.mount(canvas, {
      onCell: (q, r) => {
        const id = q + "," + r,
          u = s.units.find((v) => v.cell === id);
        if (u?.team === "hero") {
          selected = u.id;
          enemy = "";
          feedback = "";
          render();
        } else if (u) {
          enemy = u.id;
          render();
        } else place(id);
      },
    });
    function place(id) {
      const u = pilots.find((f) => f.id === selected),
        p = positions();
      p[u.fighterId || u.id] = id;
      if (!area.has(id) || !arrange(s, p)) {
        feedback = "Choose an empty highlighted hex in your deployment zone.";
        render();
        return;
      }
      feedback = u.name + " will start at " + coords(id) + ".";
      render();
    }
    function render() {
      if (closed) return;
      const u = pilots.find((f) => f.id === selected),
        taken = new Set(
          s.units.filter((v) => v.id !== selected).map((v) => v.cell),
        ),
        open = [...area].filter((id) => !taken.has(id));
      s.active = selected;
      const threats = DBEngine.intent(s).threats;
      const foe =
        s.units.find((v) => v.id === enemy && v.team === "enemy") ||
        s.units.find((v) => v.leader);
      const threat = threats.find((t) => t.actor === foe.id);
      arena.setState(s, {
        targets: open,
        mode: "move",
        threats: enemy ? threat?.targets || [] : DBEngine.intent(s).targets,
      });
      app.querySelector(".deploy-status").textContent =
        feedback ||
        "Select " +
          u.name +
          "’s starting hex. Red marks show incoming attacks.";
      const select = app.querySelector(".deploy-picker select");
      select.innerHTML = open
        .map(
          (id) =>
            '<option value="' +
            id +
            '" ' +
            (id === u.cell ? "selected" : "") +
            ">" +
            coords(id) +
            " · " +
            esc(s.cells.find((c) => c.id === id).terrain) +
            "</option>",
        )
        .join("");
      app.querySelector(".deploy-pilots").innerHTML = pilots
        .map(
          (f) =>
            '<button data-pilot="' +
            esc(f.id) +
            '" aria-pressed="' +
            (f.id === selected) +
            '"><img src="' +
            picture(f) +
            '" alt=""><span><b>' +
            esc(f.name) +
            "</b><small>" +
            esc(f.role) +
            " · " +
            f.maxHp +
            " HP</small></span><em>" +
            coords(f.cell) +
            "</em></button>",
        )
        .join("");
      app.querySelector(".deploy-enemies").innerHTML = s.units
        .filter((v) => v.team === "enemy")
        .map(
          (f) =>
            '<button data-enemy="' +
            esc(f.id) +
            '" aria-pressed="' +
            (foe.id === f.id) +
            '">' +
            esc(f.name) +
            "</button>",
        )
        .join("");
      const inFire = threat?.targets.includes(u.cell);
      app.querySelector(".deploy-intel").innerHTML =
        "<b>" +
        esc(threat?.name || "Recovery") +
        "</b><p>" +
        esc(threat?.description || "No damaging attack queued.") +
        "</p><small>" +
        esc(u.name) +
        (inFire
          ? " starts inside this threat."
          : " starts clear of this threat.") +
        "</small>";
    }
    function handle(e) {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.pilot) {
        selected = b.dataset.pilot;
        feedback = "";
        render();
        return;
      }
      if (b.dataset.enemy) {
        enemy = b.dataset.enemy;
        render();
        return;
      }
      switch (b.dataset.deploy) {
        case "place":
          place(app.querySelector(".deploy-picker select").value);
          break;
        case "reset":
          DBEngine.deploy(
            s,
            s.units.map((v) =>
              v.team === "hero" ? base[pilots.indexOf(v)] : v.cell,
            ),
          );
          feedback = "Authored formation restored.";
          render();
          break;
        case "back":
          destroy();
          back();
          break;
        case "save": {
          const p = positions();
          destroy();
          done(p);
          break;
        }
        case "launch": {
          const p = positions();
          destroy();
          launch(p);
          break;
        }
      }
    }
    function destroy() {
      if (closed) return;
      closed = true;
      app.removeEventListener("click", handle);
      arena.destroy();
      if (destroyCurrent === destroy) destroyCurrent = null;
    }
    app.addEventListener("click", handle);
    destroyCurrent = destroy;
    render();
    return { destroy };
  }
  return {
    zone,
    arrange,
    open,
    close() {
      destroyCurrent?.();
    },
  };
})();
