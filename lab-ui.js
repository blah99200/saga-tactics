/* Scenario editor and personal scenario shelf. The engine owns every battle rule. */
window.SagaLabUI = (() => {
  const L = window.SagaLab;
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
  const selected = (value, current) => (value === current ? " selected" : "");
  const groupNames = {
    squad: "Your squad",
    opposition: "Opposing squad",
    reserves: "Reinforcements",
  };
  const abbreviations = { squad: "A", opposition: "H", reserves: "R" };
  function open({ app, profile, save, start, resume, art, home, share }) {
    const registry = new Map(DBEngine.fighters().map((f) => [f.id, f]));
    const ordered = [...registry.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    let d;
    try {
      d = L.normalize(profile.labDraft);
    } catch {
      d = L.create();
    }
    let tool = { kind: "terrain", code: "^" },
      notice = "",
      confirmReplace = false,
      focusCell = "0,0";
    const previous = [],
      future = [];
    const write = () => {
      profile.labDraft = structuredClone(d);
      save();
    };
    const message = (text) => {
      notice = text;
      const element = app.querySelector("#lab-status");
      if (element) element.textContent = text;
    };
    const button = (text, action, primary = false) =>
      '<button type="button" class="btn ' +
      (primary ? "primary" : "secondary") +
      '" data-lab="' +
      action +
      '">' +
      esc(text) +
      "</button>";
    const options = (values, active) =>
      values
        .map(
          ([value, name]) =>
            '<option value="' +
            esc(value) +
            '"' +
            selected(value, active) +
            ">" +
            esc(name) +
            "</option>",
        )
        .join("");
    function nameAt(group, index) {
      return registry.get(d[group][index][0])?.name || "Fighter";
    }
    function markers() {
      const result = new Map(),
        add = (cell, text, color, title) => {
          const list = result.get(cell) || [];
          list.push({ text, color, title });
          result.set(cell, list);
        };
      for (const group of Object.keys(groupNames))
        d[group].forEach((row, i) =>
          add(row[1], abbreviations[group] + (i + 1), group, nameAt(group, i)),
        );
      if (d.goal !== "clear")
        d.objectives.forEach((cell, i) =>
          add(
            cell,
            (d.goal === "rescue" ? ["+", "E"] : ["I", "II"])[i],
            "objective",
            (d.goal === "rescue"
              ? ["Passenger", "Extraction"]
              : ["Relay A", "Relay B"])[i],
          ),
        );
      return result;
    }
    function map() {
      const marks = markers();
      return (
        '<div class="lab-map" style="--lab-cols:'+d.map[0].length+'" role="group" aria-label="Editable '+d.map[0].length+' by '+d.map.length+' hex map">' +
        d.map
          .map(
            (row, r) =>
              '<div class="lab-map-row" style="--shift:' +
              (r % 2) +
              '">' +
              [...row]
                .map((terrain, q) => {
                  const id = q + "," + r,
                    entries = marks.get(id) || [],
                    label =
                      L.stamp(id) +
                      " · " +
                      L.terrain[terrain] +
                      (entries.length
                        ? " · " + entries.map((m) => m.title).join(" + ")
                        : "");
                  return (
                    '<button type="button" class="lab-hex ground-' +
                    { ".": "plain", "^": "ridge", "~": "water" }[terrain] +
                    '" data-hex="' +
                    id +
                    '" tabindex="' +
                    (focusCell === id ? "0" : "-1") +
                    '" aria-label="' +
                    esc(label) +
                    '" title="' +
                    esc(label) +
                    '"><span>' +
                    L.stamp(id) +
                    "</span><i>" +
                    entries
                      .map(
                        (m) =>
                          '<b class="m-' + m.color + '">' + m.text + "</b>",
                      )
                      .join("") +
                    "</i></button>"
                  );
                })
                .join("") +
              "</div>",
          )
          .join("") +
        "</div>"
      );
    }
    function goalTools() {
      if (d.goal === "clear") return "";
      return (
        d.goal === "relays"
          ? ["Relay A", "Relay B"]
          : ["Passenger", "Extraction"]
      )
        .map(
          (label, i) =>
            '<button type="button" data-lab="place-goal" data-index="' +
            i +
            '" aria-pressed="' +
            (tool.kind === "goal" && tool.index === i) +
            '">' +
            label +
            " · " +
            L.stamp(d.objectives[i]) +
            "</button>",
        )
        .join("");
    }
    function tools() {
      const tip =
        tool.kind === "terrain"
          ? "Paint " +
            L.terrain[tool.code].toLowerCase() +
            " by choosing a hex."
          : "Choose a hex for " +
            (tool.kind === "fighter"
              ? nameAt(tool.group, tool.index)
              : (d.goal === "relays"
                  ? ["Relay A", "Relay B"]
                  : ["the passenger", "extraction"])[tool.index]) +
            ".";
      return (
        '<div class="lab-tools" role="group" aria-label="Map tools">' +
        Object.entries(L.terrain)
          .map(
            ([code, label]) =>
              '<button type="button" data-lab="terrain" data-code="' +
              code +
              '" aria-pressed="' +
              (tool.kind === "terrain" && tool.code === code) +
              '">' +
              esc(label) +
              "</button>",
          )
          .join("") +
        goalTools() +
        '</div><p class="lab-map-help">' +
        esc(tip) +
        "</p>"
      );
    }
    function lineup(group) {
      const limit = group === "reserves" ? 2 : 3,
        min = group === "squad" ? 2 : group === "opposition" ? 1 : 0;
      return (
        '<section class="lab-group"><header><h3>' +
        groupNames[group] +
        "</h3>" +
        (d[group].length < limit
          ? '<button type="button" data-lab="add" data-group="' +
            group +
            '">+ Add fighter</button>'
          : "") +
        "</header>" +
        d[group]
          .map(([id, where], i) => {
            const f = registry.get(id);
            return (
              '<div class="lab-pilot"><img alt="" src="' +
              art("faces/" + (f.sprite || f.id) + ".webp") +
              '"><label><small>' +
              abbreviations[group] +
              (i + 1) +
              '</small><select data-pick="' +
              group +
              '" data-index="' +
              i +
              '" aria-label="' +
              groupNames[group] +
              " fighter " +
              (i + 1) +
              '">' +
              options(
                ordered.map((f) => [f.id, f.name]),
                id,
              ) +
              '</select></label><button type="button" data-lab="place" data-group="' +
              group +
              '" data-index="' +
              i +
              '" aria-label="Place ' +
              esc(f.name) +
              ' on map" aria-pressed="' +
              (tool.kind === "fighter" &&
                tool.group === group &&
                tool.index === i) +
              '">' +
              L.stamp(where) +
              "</button>" +
              (d[group].length > min
                ? '<button type="button" data-lab="remove" data-group="' +
                  group +
                  '" data-index="' +
                  i +
                  '" aria-label="Remove ' +
                  esc(f.name) +
                  '">×</button>'
                : "") +
              "</div>"
            );
          })
          .join("") +
        (group === "reserves" && d.reserves.length
          ? '<label class="lab-arrival">Arrive in round <input type="number" id="lab-arrival" min="2" max="' +
            d.rounds +
            '" value="' +
            d.arrival +
            '"></label>'
          : "") +
        "</section>"
      );
    }
    function library() {
      return (
        '<section class="lab-library"><h3>Saved scenarios</h3>' +
        (profile.labShelf || [])
          .map(
            (s, i) =>
              '<div><button type="button" data-lab="load" data-index="' +
              i +
              '">' +
              esc(s.title) +
              '</button><button type="button" data-lab="forget" data-index="' +
              i +
              '" aria-label="Remove saved scenario ' +
              esc(s.title) +
              '">×</button></div>',
          )
          .join("") +
        '<div class="row">' +
        button("Save scenario", "save") +
        button("Export file", "export") + button("Challenge a friend","challenge") +
        '<label class="btn secondary">Import file<input type="file" id="lab-file" accept=".json,application/json" class="lab-file"></label></div></section>'
      );
    }
    function render() {
      const ongoing = profile.labBattle?.phase === "player",
        field =
          SAGA_CHRONICLE[L.themes.find((t) => t.id === d.theme).source].field;
      app.innerHTML =
        '<div class="crumb"><button data-lab="home">Campaign</button> / Scenario lab</div><header class="lab-intro"><img alt="" src="' +
        art(field) +
        '"><div><small>FREE OPERATIONS</small><h1>Scenario lab</h1><p>Build a crossover battle. Place fighters, paint terrain and set the victory condition.</p></div></header>' +
        (ongoing
          ? '<section class="lab-resume"><span><b>' +
            esc(profile.labBattle.mission.title) +
            "</b> · Round " +
            profile.labBattle.round +
            "</span>" +
            button("Resume simulation", "resume") +
            "</section>"
          : "") +
        '<div class="lab-layout"><section class="panel lab-design"><label class="lab-title">Scenario name<input id="lab-name" required maxlength="58" value="' +
        esc(d.title) +
        '"></label><div class="lab-settings"><label>Battlefield template<select id="lab-theme">' +
        options(
          L.themes.map((t) => [t.id, t.name]),
          d.theme,
        ) +
        '</select></label><label>Board size<select id="lab-size">'+options(L.sizes.map(([w,h])=>[w+"x"+h,w+" × "+h+" hexes"]),d.map[0].length+"x"+d.map.length)+'</select></label><label>Objective<select id="lab-goal">' +
        options(Object.entries(L.goalTitles), d.goal) +
        '</select></label><label>Round limit<input id="lab-rounds" type="number" min="4" max="30" value="' +
        d.rounds +
        '"></label><label>Battle seed<input id="lab-seed" type="number" min="0" max="4294967295" value="' +
        d.seed +
        '"></label></div><div class="lab-map-head"><h2>Deployment map</h2><div><button type="button" data-lab="undo" ' +
        (previous.length ? "" : "disabled") +
        '>↶ Undo edit</button><button type="button" data-lab="redo" ' +
        (future.length ? "" : "disabled") +
        ">↷ Redo</button></div></div>" +
        tools() +
        map() +
        '<div class="lab-key"><b class="m-squad">A</b> Allies <b class="m-opposition">H</b> Hostiles <b class="m-reserves">R</b> Incoming</div></section><aside class="panel lab-sidebar">' +
        Object.keys(groupNames).map(lineup).join("") +
        '<div class="lab-launch"><p>Simulation victories are recorded in Battle Theater. Story XP comes from campaign deployments.</p>' +
        button(
          confirmReplace
            ? "Replace simulation and deploy"
            : "Deploy simulation",
          "launch",
          true,
        ) +
        (confirmReplace ? button("Keep current mission", "keep") : "") +
        '</div></aside></div><p id="lab-status" role="status">' +
        esc(notice) +
        "</p>" +
        library();
    }
    function change(next, refresh = true) {
      try {
        const valid = L.normalize(next);
        if (JSON.stringify(valid) !== JSON.stringify(d)) {
          previous.push(d);
          if (previous.length > 40) previous.shift();
          future.length = 0;
        }
        d = valid;
        confirmReplace = false;
        notice = "";
        write();
        if (refresh) render();
        else {
          app.querySelector('[data-lab="undo"]').disabled = !previous.length;
          app.querySelector('[data-lab="redo"]').disabled = !future.length;
          message("");
        }
        return true;
      } catch (error) {
        message(error.message);
        return false;
      }
    }
    function revert(from, to) {
      if (!from.length) return;
      to.push(d);
      d = from.pop();
      tool = { kind: "terrain", code: "." };
      confirmReplace = false;
      notice = "";
      write();
      render();
    }
    function place(id) {
      const n = structuredClone(d);
      if (tool.kind === "terrain") {
        const [q, r] = id.split(",").map(Number);
        n.map[r] = n.map[r].slice(0, q) + tool.code + n.map[r].slice(q + 1);
      } else if (tool.kind === "fighter") n[tool.group][tool.index][1] = id;
      else n.objectives[tool.index] = id;
      focusCell = id;
      if (change(n))
        app
          .querySelector('[data-hex="' + id + '"]')
          .focus({ preventScroll: true });
    }
    function add(group) {
      const n = structuredClone(d),
        unavailable = new Set(
          (group === "reserves"
            ? d.reserves
            : [...d.squad, ...d.opposition]
          ).map((u) => u[1]),
        );
      const preferred = L.defaults[group][d[group].length],
        used = new Set(d[group].map((u) => u[0]));
      const fighter =
        group === "squad" && used.has(preferred[0])
          ? ordered.find((f) => !used.has(f.id)).id
          : preferred[0];
      const space = [
        preferred[1],
        ...Array.from(
          { length: d.map.length*d.map[0].length },
          (_, idx) => (idx % d.map[0].length) + "," + Math.floor(idx / d.map[0].length),
        ),
      ].find((str) => !unavailable.has(str));
      n[group].push([fighter, space]);
      change(n);
    }
    app.onclick = (e) => {
      const hex = e.target.closest("[data-hex]");
      if (hex) return place(hex.dataset.hex);
      const b = e.target.closest("[data-lab]");
      if (!b) return;
      const group = b.dataset.group,
        i = Number(b.dataset.index);
      switch (b.dataset.lab) {
        case "home":
          app.onclick = null;
          app.onchange = null;
          app.onkeydown = null;
          home();
          return;
        case "resume":
          resume();
          return;
        case "terrain":
          tool = { kind: "terrain", code: b.dataset.code };
          break;
        case "place-goal":
          tool = { kind: "goal", index: i };
          focusCell = d.objectives[i];
          break;
        case "place":
          tool = { kind: "fighter", group, index: i };
          focusCell = d[group][i][1];
          break;
        case "add":
          add(group);
          return;
        case "undo":
          revert(previous, future);
          return;
        case "redo":
          revert(future, previous);
          return;
        case "remove": {
          const n = structuredClone(d);
          n[group].splice(i, 1);
          tool = { kind: "terrain", code: "." };
          change(n);
          return;
        }
        case "save": {
          const list = [...(profile.labShelf || [])],
            existing = list.findIndex((s) => s.title === d.title);
          if (existing >= 0) list[existing] = structuredClone(d);
          else if (list.length < 8) list.push(structuredClone(d));
          else
            return message(
              "The shelf contains eight scenarios. Remove one to save another.",
            );
          profile.labShelf = list;
          save();
          notice = "Saved " + d.title + ".";
          break;
        }
        case "load":
          try {
            tool = { kind: "terrain", code: "." };
            change(L.normalize(profile.labShelf[i]));
            message("Loaded " + d.title + ".");
          } catch (error) {
            message(error.message);
          }
          return;
        case "forget": {
          const chosen = profile.labShelf[i];
          if (!chosen) return;
          if (b.dataset.confirm !== "yes") {
            b.dataset.confirm = "yes";
            b.textContent = "Confirm removal";
            return;
          }
          profile.labShelf = profile.labShelf.filter((_, idx) => idx !== i);
          save();
          notice = "Removed " + chosen.title + " from the shelf.";
          break;
        }
        case "export":
          L.download(d);
          message("Scenario file exported.");
          return;
        case "challenge":share(d);return;
        case "keep":
          confirmReplace = false;
          break;
        case "launch":
          if (!app.querySelector("#lab-name").reportValidity()) return;
          if (profile.labBattle?.phase === "player" && !confirmReplace) {
            confirmReplace = true;
            notice =
              "Deploying starts a new simulation in place of the current lab battle.";
            break;
          }
          try {
            start(L.launch(d, profile));
          } catch (error) {
            message(error.message);
          }
          return;
      }
      render();
      if (["place", "place-goal", "terrain"].includes(b.dataset.lab)) {
        const cell = app.querySelector('[data-hex="'+focusCell+'"]');
        cell.focus({preventScroll:true});
        const bounds = cell.getBoundingClientRect();
        if (bounds.top < 30 || bounds.bottom > window.innerHeight - 25)
          cell.scrollIntoView({block:"center",inline:"nearest"});
      }
    };
    app.onchange = async (e) => {
      const input = e.target,
        n = structuredClone(d);
      if (input.id === "lab-file") {
        const f = input.files[0];
        if (!f) return;
        try {
          if (f.size > 20000)
            throw Error("Choose a scenario file smaller than 20 KB.");
          const incoming = L.file(await f.text());
          tool = { kind: "terrain", code: "." };
          change(incoming);
          message("Imported " + incoming.title + ".");
        } catch (error) {
          message(error.message);
        }
        return;
      }
      if (input.dataset.pick)
        n[input.dataset.pick][Number(input.dataset.index)][0] = input.value;
      else if (input.id === "lab-name") n.title = input.value;
      else if (input.id === "lab-goal") {
        n.goal = input.value;
        tool = { kind: "terrain", code: "^" };
      } else if(input.id==="lab-size"){
        const [w,h]=input.value.split("x").map(Number);
        Object.assign(n,L.resize(n,w,h));focusCell="0,0";
      } else if (input.id === "lab-theme") {
        n.theme = input.value;
        const template=SAGA_CHRONICLE[L.themes.find(t=>t.id===n.theme).source].map;
        n.map=L.resize({...L.create(),map:template},d.map[0].length,d.map.length).map;
      } else if (input.id === "lab-rounds") {
        n.rounds = Number(input.value);
        n.arrival = Math.min(n.arrival, n.rounds);
      } else if (input.id === "lab-seed") n.seed = Number(input.value);
      else if (input.id === "lab-arrival") n.arrival = Number(input.value);
      else return;
      const id = input.id,
        group = input.dataset.pick,
        index = input.dataset.index;
      if (["lab-name", "lab-seed", "lab-rounds", "lab-arrival"].includes(id)) {
        if (!change(n, false)) {
          render();
          return;
        }
        const arrival = app.querySelector("#lab-arrival");
        if (arrival) {
          arrival.max = String(d.rounds);
          arrival.value = String(d.arrival);
        }
        return;
      }
      if (!change(n)) render();
      (id
        ? app.querySelector("#" + id)
        : app.querySelector(
            '[data-pick="' + group + '"][data-index="' + index + '"]',
          )
      )?.focus({ preventScroll: true });
    };
    app.onkeydown = (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) &&
        ["z", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        if (e.key.toLowerCase() === "y" || e.shiftKey) revert(future, previous);
        else revert(previous, future);
        return;
      }
      const tile = e.target.closest("[data-hex]");
      if (
        !tile ||
        !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
      )
        return;
      e.preventDefault();
      let [q, r] = tile.dataset.hex.split(",").map(Number);
      q = Math.max(
        0,
        Math.min(
          d.map[0].length-1,
          q + Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"),
        ),
      );
      r = Math.max(
        0,
        Math.min(
          d.map.length-1,
          r + Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"),
        ),
      );
      tile.tabIndex = -1;
      focusCell = q + "," + r;
      const next = app.querySelector('[data-hex="' + focusCell + '"]');
      next.tabIndex = 0;
      next.focus({ preventScroll: true });
    };
    render();
    return () => {
      app.onclick = null;
      app.onchange = null;
      app.onkeydown = null;
    };
  }
  return { open };
})();
