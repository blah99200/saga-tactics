/* Prepare enemy-phase orders without changing the battle or advancing its dice. */
window.SagaDefenseMenu = (() => {
  const names = { brace: "Brace", evade: "Evade", counter: "Counter", intercept:"Support Defend" };
  let token = "",
    choices = {},
    remember = false;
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
  function initialize(s) {
    const rows = DBEngine.reactionOptions(s);
    if (token !== s.reactionToken) {
      token = s.reactionToken;
      choices = {};
      remember = false;
      for (const row of rows) {
        const t = row.threats
          .filter((x) => x.counter.enabled)
          .sort((a, b) => a.range - b.range)[0];
        choices[row.id] =
          row.preferred === "counter" && t
            ? { type: "counter", against: t.actor }
            : { type: row.preferred === "evade" ? "evade" : "brace" };
      }
    }
    return rows;
  }
  function coverOptions(row) {
    const used=new Set(Object.entries(choices).filter(([id,c])=>id!==row.id&&c.type==="intercept").map(([,c])=>c.ally));
    return row.threats.flatMap(t=>(t.covers||[]).filter(p=>!used.has(p.id)).map(ally=>({actor:t.actor,attack:t.name,ally})));
  }
  function choose(s, id, type, against, ally, technique) {
    const row = initialize(s).find((x) => x.id === id);
    if (!row || !Object.hasOwn(names, type)) return false;
    if(type==="intercept"){
      const available=coverOptions(row);
      const picked=against&&ally?available.find(c=>c.actor===against&&c.ally.id===ally&&(!technique||c.attack===technique)):available[0];
      if(!picked)return false;
      choices[id]={type:"intercept",against:picked.actor,technique:picked.attack,ally:picked.ally.id};
    } else if (type === "counter") {
      const candidates = row.threats.filter((t) => t.counter.enabled),
        t = candidates.find((t) => t.actor === against) || candidates[0];
      if (!t) return false;
      choices[id] = { type, against: t.actor };
    } else {
      choices[id] = { type };
    }
    return true;
  }
  function markup(s, face) {
    const rows = initialize(s);
    return (
      '<p>Enemy attacks are committed. Choose how each threatened fighter responds.</p><div class="defense-rows">' +
      rows
        .map((row) => {
          const unit = s.units.find((u) => u.id === row.id),
            choice = choices[row.id],
            candidates = row.threats.filter((t) => t.counter.enabled),
            current = candidates.find((t) => t.actor === choice.against),
            covers=coverOptions(row);
          const selector = Object.entries(names)
            .map(
              ([key, label]) =>
                '<button type="button" data-response="' +
                key +
                '" data-defender="' +
                esc(row.id) +
                '" aria-pressed="' +
                (choice.type === key) +
                '" ' +
                (key==="intercept" && !covers.length
                  ? 'disabled title="Requires a ready adjacent ally outside this attack’s area."'
                  : key === "counter" && !candidates.length
                  ? 'disabled title="' +
                    esc(row.threats[0].counter.reason) +
                    '"'
                  : "") +
                ">" +
                label +
                "</button>",
            )
            .join("");
          const info = row.threats
            .map((t) => {
              const blocked=choice.type==="intercept"&&choice.against===t.actor&&choice.technique===t.name;
              const odds = blocked?t.covers.find(p=>p.id===choice.ally):t[choice.type==="intercept"?"brace":choice.type];
              return (
                "<li><span>" +
                esc(t.attackerName) +
                " · " +
                esc(t.name) + (blocked?" → "+esc(odds.name):"") +
                "</span><b>" +
                odds.accuracy +
                "% hit · " +
                odds.normal +
                " dmg · " +
                odds.critical +
                "% crit</b></li>"
              );
            })
            .join("");
          const reply =
            choice.type === "counter" && current
              ? '<div class="return-fire"><label>Return fire at <select data-reply="' +
                esc(row.id) +
                '">' +
                candidates
                  .map(
                    (t) =>
                      '<option value="' +
                      esc(t.actor) +
                      '" ' +
                      (current === t ? "selected" : "") +
                      ">" +
                      esc(t.attackerName) +
                      "</option>",
                  )
                  .join("") +
                "</select></label><p>" +
                esc(current.counter.returnFire.name) +
                " · " +
                current.counter.returnFire.accuracy +
                "% hit · " +
                current.counter.returnFire.normal +
                " damage · 1 " +
                esc(unit.kit?.resource || "Ki") +
                (current.counter.returnFire.absorption
                  ? " · enemy absorbs energy"
                  : "") +
                "</p></div>"
              : "";
          return (
            '<section class="defense-row"><header><img src="' +
            face(unit) +
            '" alt=""><div><h3>' +
            esc(row.name) +
            "</h3><small>" +
            row.hp +
            " HP · " +
            row.ki +
            " " +
            esc(unit.kit?.resource || "Ki") +
            '</small></div></header><div class="defense-picks">' +
            selector +
            '</div><p class="defense-explain">' +
            {
              brace: "Reduce incoming damage and prevent critical hits.",
              evade: "Lower the enemy’s hit chance by 25 percentage points.",
              counter:
                "Take the attack at normal odds. Return fire once if you survive.",
              intercept:"Commit an adjacent ally’s reserve to intercept one named attack.",
            }[choice.type] +
            "</p><ul>" +
            info +
            "</ul>" +
            reply +
            SagaSupportOrders.defense(row,choice,covers) +
            "</section>"
          );
        })
        .join("") +
      '</div><label class="remember-orders"><input type="checkbox" id="remember-orders" ' +
      (remember ? "checked" : "") +
      '>Use these responses automatically in future enemy phases</label><div class="row"><button class="btn primary" data-go="defendcommit">Resolve enemy phase</button><button class="btn" data-go="close">Inspect map</button></div>'
    );
  }
  return {
    markup,
    choose,
    remember: (on) => {
      remember = on;
    },
    order: () => ({ token, choices: structuredClone(choices) }),
    automatic: () => remember,
    reset: () => {
      token = "";
      choices = {};
      remember = false;
    },
  };
})();
