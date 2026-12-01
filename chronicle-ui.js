/* The chronicle's original dialogue, deployment map, and campaign route. */
window.SagaChronicle = (() => {
  const clean = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  const stages = window.SAGA_CHRONICLE.map((operation) => ({
    ...operation,
    operation,
    heroes: operation.heroes.map((pilot) => pilot.fighter),
  }));
  SagaRoutes.register({
    ...window.SAGA_CHRONICLE_INFO,
    stages,
    create(stage, index, profile) {
      const defaults = Object.fromEntries(
        stage.heroes
          .filter((id) => profile.defenseDefaults?.[id])
          .map((id) => [id, profile.defenseDefaults[id]]),
      );
      return DBEngine.createOperation(stage.operation, {
        routeKey: "chronicle",
        routeIndex: index,
        profile,
        reactions: profile.defenseMode || "ask",
        defaults,
      });
    },
  });
  function objectiveText(stage) {
    const goal = stage.goal;
    if(stage.objective)return ({
      escort:"Extract Videl from the tournament grounds.",duel:"Make Dabura withdraw.",meter:"Warn the Supreme Kai before the shell fills.",
      sacrifice:"Evacuate the boys before Vegeta makes his stand.",ascend:"Reveal Super Saiyan 3 and keep Buu occupied.",
      escape:"Open a way out of the Time Chamber.",overpower:"Force Super Buu back with Ultimate Gohan.",fusion:"Use the Potara to get inside Buu.",
      earth:"Give Goku enough time and energy to release the Super Spirit Bomb."
    })[stage.objective]||stage.tactic;
    if (goal.type === "rescue")
      return (
        "Pick up " +
        goal.passenger.label +
        " and reach " +
        goal.extraction.label +
        "."
      );
    if (goal.type === "relays")
      return (
        "Keep a different ally on each relay through one enemy phase." +
        (goal.opensRound
          ? " The relays come online in round " + goal.opensRound + "."
          : "")
      );
    return "Defeat every incoming squad.";
  }
  function gridMarkup(stage) {
    const colors = { ".": "#244144", "~": "#1c5261", "^": "#50584a" };
    const marks = new Map(
      stage.operation.heroes.map((h) => [h.cell, ["●", "#94f1cf"]]),
    );
    stage.waves[0].enemies.forEach((e) => marks.set(e.cell, ["◆", "#ff9873"]));
    const goal = stage.goal;
    if (goal.type === "relays")
      goal.relays.forEach((r, i) =>
        marks.set(r.cell, [String.fromCharCode(65 + i), "#ffdd7e"]),
      );
    if (goal.type === "rescue") {
      marks.set(goal.passenger.cell, ["+", "#ffdd7e"]);
      marks.set(goal.extraction.cell, ["E", "#ffdd7e"]);
    }
    (stage.points||[]).forEach((item,i)=>marks.set(item.cell,[String(i+1),"#ffdd7e"]));
    const cells = stage.map
      .flatMap((row, r) =>
        [...row].map((terrain, q) => {
          const x = 15 + q * 20 + (r % 2) * 10,
            y = 16 + r * 16,
            mark = marks.get(q + "," + r);
          return (
            '<g><path d="M ' +
            x +
            " " +
            (y - 9) +
            ' l 10 4.5 v 9 l -10 4.5 -10 -4.5 v -9 Z" fill="' +
            colors[terrain] +
            '" stroke="#192c30"/>' +
            (mark
              ? '<text x="' +
                x +
                '" y="' +
                (y + 4) +
                '" fill="' +
                mark[1] +
                '" text-anchor="middle" font-size="12" font-weight="bold">' +
                mark[0] +
                "</text>"
              : "") +
            "</g>"
          );
        }),
      )
      .join("");
    return (
      '<svg class="chronicle-map" viewBox="0 0 '+(stage.map[0].length*20+20)+' '+(stage.map.length*16+17)+'" role="img" aria-label="Deployment map, '+stage.map[0].length+' columns by '+stage.map.length+' rows">' +
      cells +
      "</svg>"
    );
  }
  function briefing({ stage, index, art, launch, close, series="The Second Whistle", chapter="Operation" }) {
    const entries = stage.dialogue || [],
      resume = !!launch.resume;
    const speakerPanel = entries.length
      ? '<section class="chronicle-scene" aria-label="Operation dialogue"><div class="signal-stage"><img class="signal-landscape" src="' +
        art(stage.field) +
        '" alt=""><img class="signal-speaker" alt=""></div><div class="signal-words" aria-live="polite"><b></b><p></p></div><div class="signal-nav"><button type="button" data-signal="prev" aria-label="Previous line">←</button><span></span><button type="button" data-signal="next" aria-label="Next line">→</button></div></section>'
      : "";
    const lineup = stage.operation.heroes
      .map((p) => {
        const incarnation=p.displayFighter||p.fighter;
        const fighter = DBEngine.fighters().find((f) => f.id === incarnation),
          data = SagaLore.build(incarnation, { exhibition: true });
        return (
          '<li><img src="' +
          art("faces/" + (fighter?.sprite || p.fighter) + ".webp") +
          '" alt=""><span><b>' +
          clean(fighter?.name || p.fighter) +
          "</b><small>" +
          clean(data.era) +
          "</small></span></li>"
        );
      })
      .join("");
    const message =
      '<article class="chronicle-brief"><header><small>'+clean(series.toUpperCase())+' · '+clean(chapter.toUpperCase())+' ' +
      String(index + 1).padStart(2, "0") +
      "</small><h2>" +
      clean(stage.title) +
      "</h2><p>" +
      clean(stage.location) +
      "</p></header>" +
      speakerPanel +
      '<p class="chronicle-intro">' +
      clean(stage.intro) +
      '</p><div class="chronicle-plan"><section><h3>Deployment</h3>' +
      gridMarkup(stage) +
      '<div class="chronicle-key"><span>● Squad</span><span>◆ Hostile</span><span>Gold · Objective</span></div></section><section><h3>Mission orders</h3><b>' +
      clean(objectiveText(stage)) +
      "</b><p>" +
      clean(stage.tactic) +
      "</p><small>" +
      stage.limit +
      " rounds · " +
      stage.waves.length +
      (stage.waves.length === 1 ? " wave" : " waves") +
      '</small></section></div><ul class="chronicle-team">' +
      lineup +
      '</ul><div class="row"><button class="btn primary" data-signal="launch">' +
      (resume ? "Resume operation" : "Deploy squad") +
      '</button><button class="btn" data-signal="close">Return to journal</button></div></article>';
    return {
      html: message,
      bind(root) {
        let page = 0;
        function show() {
          const line = entries[page],
            panel = root.querySelector(".chronicle-scene");
          if (!panel || !line) return;
          const image = panel.querySelector(".signal-speaker");
          image.src = art("sprites/" + line.sprite + ".webp");
          image.alt = line.who;
          panel.querySelector(".signal-words b").textContent = line.who;
          panel.querySelector(".signal-words p").textContent = line.line;
          panel.querySelector(".signal-nav span").textContent =
            page + 1 + " / " + entries.length;
          panel.querySelector('[data-signal="prev"]').disabled = page === 0;
          panel.querySelector('[data-signal="next"]').disabled =
            page === entries.length - 1;
          panel
            .querySelector(".signal-stage")
            .animate?.([{ opacity: 0.6 }, { opacity: 1 }], {
              duration: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? 0
                : 190,
            });
        }
        root.querySelectorAll("[data-signal]").forEach(
          (button) =>
            (button.onclick = () => {
              if (button.dataset.signal === "launch") return launch.start();
              if (button.dataset.signal === "close") return close();
              page = Math.max(
                0,
                Math.min(
                  entries.length - 1,
                  page + (button.dataset.signal === "next" ? 1 : -1),
                ),
              );
              show();
            }),
        );
        show();
      },
    };
  }
  function live(state) {
    const op = state.operation;
    if (!op) return "";
    const wave = op.waves[op.deployed - 1],
      next = op.incoming,
      carrier = state.units.find((u) => u.hp > 0 && u.id === op.carrier);
    const details =
      op.goal.type === "relays"
        ? op.goal.relays
            .map(
              (r) =>
                r.label +
                " · " +
                (state.cells.find((c) => c.id === r.cell)?.opTile?.active
                  ? "held"
                  : "open"),
            )
            .join(" / ")
        : op.goal.type === "rescue"
          ? carrier
            ? carrier.name + " is escorting " + op.goal.passenger.label
            : op.goal.passenger.label + " awaits pickup"
          : "";
    return (
      '<div class="chronicle-wave"><b>Wave ' +
      op.deployed +
      " / " +
      op.waves.length +
      "</b> " +
      clean(wave?.name) +
      "</div>" +
      (next
        ? '<p class="chronicle-arrival">Incoming in round ' +
          next.round +
          " · " +
          clean(next.name) +
          "</p>"
        : "") +
      (details ? "<p>" + clean(details) + "</p>" : "")
    );
  }
  function artwork(art) {
    return (
      '<span class="signal-art" aria-hidden="true">' +
      [
        ["fields/cell1.webp", "bulma"],
        ["fields/voyage0.webp", "nami"],
        ["fields/waves2.webp", "sakura"],
      ]
        .map(
          ([field, pilot]) =>
            '<span><img class="signal-art-field" alt="" src="' +
            art(field) +
            '"><img class="signal-art-pilot" alt="" src="' +
            art("sprites/" + pilot + ".webp") +
            '"></span>',
        )
        .join("") +
      "</span>"
    );
  }
  return { briefing, live, artwork };
})();
