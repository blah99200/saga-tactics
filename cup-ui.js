/* The host owns navigation. This screen owns only cup draft and tournament state. */
(() => {
  "use strict";
  const C = window.SagaCup,
    E = window.DBEngine;
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );
  const pill = (text, on = false) =>
    '<span class="cup-pill' +
    (on ? " live" : "") +
    '">' +
    escape(text) +
    "</span>";
  const button = (label, action, primary = false) =>
    '<button type="button" class="btn ' +
    (primary ? "primary" : "secondary") +
    '" data-cup="' +
    action +
    '">' +
    label +
    "</button>";
  C.open = function open({ app, profile, save, startBattle, art, home }) {
    const callbacks = { profile, save },
      library = E.fighters(),
      fighters = new Map(library.map((f) => [f.id, f]));
    if (
      profile.cupRun?.phase === "battle" &&
      ["won", "lost"].includes(profile.cupBattle?.phase)
    )
      C.finish(profile.cupBattle, callbacks);
    let drafting = !profile.cupRun,
      retiring = false,
      filter = "",
      search = "";
    let selection = (profile.cupDraft || ["goku", "krillin"])
      .filter((id) => fighters.has(id))
      .slice(0, 3);
    const media = (src) => escape(art ? art(src) : "art/" + src);
    const img = (id, full = false) => {
      const f = fighters.get(id);
      return f
        ? '<img alt="" loading="lazy" src="' +
            media(
              (full ? "sprites/" : "faces/") + (f.sprite || f.id) + ".webp",
            ) +
            '">'
        : "";
    };
    const label = (id) => escape(fighters.get(id)?.name || id);
    const seed = (run) => run.seed.toString(16).toUpperCase().padStart(8, "0");
    const strip = (ids) =>
      '<div class="cup-faces">' +
      ids
        .map((id) => '<span title="' + label(id) + '">' + img(id) + "</span>")
        .join("") +
      "</div>";

    function hero(title, line, badge) {
      return (
        '<div class="cup-hero" style="--cup-art:url(&quot;' +
        media("arc1.webp") +
        '&quot;)"><div>' +
        pill(badge, true) +
        "<h1>" +
        title +
        "</h1><p>" +
        line +
        "</p></div></div>"
      );
    }
    function cards() {
      const list = library.filter(
        (f) =>
          (!filter || filter === f.packId) &&
          f.name.toLowerCase().includes(search.toLowerCase()),
      );
      return (
        list
          .map(
            (f) =>
              '<button type="button" class="cup-fighter ' +
              (selection.includes(f.id) ? "selected" : "") +
              '" data-pick="' +
              escape(f.id) +
              '" aria-pressed="' +
              selection.includes(f.id) +
              '">' +
              img(f.id, true) +
              "<span><b>" +
              escape(f.name) +
              "</b><small>" +
              escape(f.role) +
              "</small></span></button>",
          )
          .join("") || '<p class="cup-empty">No fighters match this search.</p>'
      );
    }
    function draft() {
      const groups = new Map(
        library.map((f) => [f.packId, f.packName || f.packId]),
      );
      return (
        hero(
          "Capsule Cup",
          "Draft your squad for an eight-team knockout. Win three matches to take the cup.",
          "Tournament",
        ) +
        '<div class="cup-draft"><aside class="cup-locker"><div class="eyebrow">Team entry</div><h2>Your squad</h2>' +
        '<div class="cup-slots">' +
        Array.from({ length: 3 }, (_, i) => {
          const f = fighters.get(selection[i]);
          return f
            ? '<button class="cup-slot" data-pick="' +
                escape(f.id) +
                '" aria-label="Remove ' +
                escape(f.name) +
                '">' +
                img(f.id) +
                "<span><b>" +
                escape(f.name) +
                "</b><small>" +
                escape(f.role) +
                "</small></span><i>×</i></button>"
            : '<div class="cup-slot blank"><b>＋</b><span>' +
                (i === 2 ? "Optional third fighter" : "Choose a fighter") +
                "</span></div>";
        }).join("") +
        "</div>" +
        '<p class="cup-note">Bring two or three fighters. Rivals field the same team size. HP and energy carry between matches.</p>' +
        '<button class="btn primary" data-cup="enter-draw" ' +
        (selection.length < 2 ? "disabled" : "") +
        ">Draw bracket</button>" +
        '<p class="cup-feedback" aria-live="polite"></p></aside><section class="cup-pool"><div class="cup-pool-head"><h2>Fighter select</h2><input aria-label="Search cup fighters" placeholder="Find a fighter" value="' +
        escape(search) +
        '"></div>' +
        '<div class="cup-filters"><button class="' +
        (!filter ? "on" : "") +
        '" data-filter="">All</button>' +
        [...groups]
          .map(
            ([id, name]) =>
              '<button data-filter="' +
              escape(id) +
              '" class="' +
              (filter === id ? "on" : "") +
              '">' +
              escape(name) +
              "</button>",
          )
          .join("") +
        '</div><div class="cup-grid">' +
        cards() +
        "</div></section></div>"
      );
    }
    function fixture(run, match, index, level) {
      const current =
        level === run.round &&
        index === 0 &&
        !["champion", "eliminated"].includes(run.phase);
      return (
        '<div class="cup-fixture ' +
        (current ? "now" : "") +
        '">' +
        match.sides
          .map((id) => {
            const team = run.teams[id];
            if (!team)
              return '<div class="cup-side vacant"><span class="cup-seed">—</span><span>Winner advances</span></div>';
            const winner = match.winner === id,
              lost = match.winner !== null && !winner;
            return (
              '<div class="cup-side ' +
              (winner ? "winner " : lost ? "fallen " : "") +
              (id === 0 ? "player" : "") +
              '" title="' +
              team.fighters.map(label).join(", ") +
              '">' +
              '<span class="cup-seed">' +
              String(id + 1).padStart(2, "0") +
              "</span><span>" +
              escape(team.name) +
              "</span><b>" +
              (winner ? "✓" : id === 0 ? "◆" : "") +
              "</b></div>"
            );
          })
          .join("") +
        "</div>"
      );
    }
    function bracket(run) {
      return (
        '<section class="cup-bracketpanel"><div class="cup-headline"><div><div class="eyebrow">Knockout tournament</div><h2>The bracket</h2></div><small>DRAW ' +
        seed(run) +
        "</small></div>" +
        '<div class="cup-tree">' +
        run.bracket
          .map(
            (level, r) =>
              '<div class="cup-round"><h3>' +
              ["Quarterfinals", "Semifinals", "Final"][r] +
              '</h3><div class="cup-fixtures">' +
              level.map((m, i) => fixture(run, m, i, r)).join("") +
              "</div></div>",
          )
          .join("") +
        "</div>" +
        '<p class="cup-note">Other fixtures resolve automatically after your match.</p></section>'
      );
    }
    function locker(run) {
      const roster = run.teams[0].fighters;
      return (
        '<div class="cup-lineup">' +
        roster
          .map((id) => {
            const current = run.locker?.fighters[id];
            return (
              '<div class="cup-member">' +
              img(id) +
              "<span><b>" +
              label(id) +
              "</b><small>" +
              (current
                ? current.hp +
                  "/" +
                  current.maxHp +
                  " HP · " +
                  current.ki +
                  "/" +
                  current.maxKi +
                  " " +
                  escape(fighters.get(id).kit.resource || "Ki")
                : escape(fighters.get(id).role)) +
              "</small></span></div>"
            );
          })
          .join("") +
        "</div>"
      );
    }
    function recoveryRoom(run) {
      return (
        '<section class="cup-recovery"><div class="cup-headline"><div><div class="eyebrow">Between rounds</div><h2>Recovery room</h2></div>' +
        pill("Choose one") +
        "</div>" +
        locker(run) +
        '<p class="cup-note">Take one capsule for the ' +
        C.rounds[run.round].toLowerCase() +
        ". Half your remaining Spirit carries over. Each capsule gets downed fighters back on their feet.</p>" +
        '<div class="cup-choices">' +
        C.recovery
          .map(
            (c, i) =>
              '<button data-recovery="' +
              c.id +
              '"><span class="capsule-icon ' +
              c.id +
              '"><i></i></span><b>' +
              escape(c.name) +
              "</b><small>" +
              escape(c.description) +
              "</small><strong>Select capsule →</strong></button>",
          )
          .join("") +
        "</div></section>"
      );
    }
    function lobby(run) {
      const done = ["eliminated", "champion"].includes(run.phase),
        champ = run.teams[run.champion],
        win = run.phase === "champion";
      const lead = win
        ? "Capsule Cup champions"
        : done
          ? run.retired
            ? "Run retired"
            : "Eliminated in the " + C.rounds[run.round].toLowerCase()
          : "Capsule Cup";
      const line = win
        ? "Three rounds. Three wins. Your squad takes the title."
        : done
          ? "The cup goes to " + escape(champ?.name || "the winner") + "."
          : "Your squad is " +
            (run.phase === "recovery"
              ? "through to"
              : run.phase === "battle"
                ? "fighting in"
                : "set for") +
            " the " +
            C.rounds[run.round].toLowerCase() +
            ".";
      const rival = run.teams[run.bracket[run.round][0].sides[1]];
      let main;
      if (done) {
        main =
          '<section class="cup-champion"><div>' +
          strip(champ.fighters) +
          '<div class="eyebrow">Tournament winner</div><h2>' +
          escape(champ.name) +
          "</h2><p>" +
          champ.fighters.map(label).join(" · ") +
          "</p></div>" +
          button("New cup", "new", true) +
          "</section>";
      } else if (run.phase === "recovery") main = recoveryRoom(run);
      else {
        const item = C.recovery.find((c) => c.id === run.choice);
        main =
          '<section class="cup-match"><div class="cup-headline"><div><div class="eyebrow">' +
          C.rounds[run.round] +
          " · " +
          escape(E.chapters[run.arenas[run.round]].location) +
          "</div><h2>" +
          escape(rival.name) +
          "</h2></div>" +
          pill(run.phase === "battle" ? "In progress" : "Next opponent", true) +
          "</div>" +
          '<div class="cup-opponents">' +
          rival.fighters
            .map(
              (id) =>
                "<div>" + img(id, true) + "<b>" + label(id) + "</b></div>",
            )
            .join("") +
          "</div>" +
          '<div class="cup-launch">' +
          (item
            ? "<small>Equipped · " + escape(item.name) + "</small>"
            : strip(run.teams[0].fighters)) +
          button(
            run.phase === "battle"
              ? "Resume match"
              : "Enter " + C.rounds[run.round].toLowerCase(),
            "fight",
            true,
          ) +
          "</div></section>";
      }
      const abandon = done
        ? ""
        : retiring
          ? '<div class="cup-retire"><span>Retire this squad from the cup?</span>' +
            button("Keep playing", "keep") +
            button("Retire squad", "retire") +
            "</div>"
          : '<button class="cup-quiet" data-cup="confirm-retire">Retire from tournament</button>';
      return (
        hero(
          lead,
          line,
          win ? "Champion" : done ? "Final standings" : "Tournament",
        ) +
        main +
        bracket(run) +
        abandon
      );
    }
    function render() {
      app.innerHTML =
        '<div class="cup-shell"><div class="crumb"><button data-cup="home">Campaign</button> / Capsule Cup</div>' +
        (drafting ? draft() : lobby(profile.cupRun)) +
        "</div>";
      const screen = app.firstElementChild;
      screen.addEventListener("input", (e) => {
        if (e.target.matches("input")) {
          search = e.target.value;
          screen.querySelector(".cup-grid").innerHTML = cards();
        }
      });
      screen.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.hasAttribute("data-filter")) {
          filter = b.dataset.filter;
          render();
          return;
        }
        if (b.dataset.pick) {
          const id = b.dataset.pick;
          if (selection.includes(id))
            selection = selection.filter((v) => v !== id);
          else if (selection.length < 3) selection.push(id);
          else {
            screen.querySelector(".cup-feedback").textContent =
              "Remove a fighter to open a slot.";
            return;
          }
          profile.cupDraft = selection.slice();
          save();
          render();
          return;
        }
        if (b.dataset.recovery) {
          if (C.pick(profile.cupRun, b.dataset.recovery)) save();
          render();
          return;
        }
        switch (b.dataset.cup) {
          case "home":
            home();
            return;
          case "enter-draw":
            if (C.begin(selection, callbacks)) {
              drafting = false;
              render();
            }
            return;
          case "new":
            drafting = true;
            retiring = false;
            render();
            return;
          case "fight": {
            const s = C.enter(callbacks);
            if (s) startBattle(s);
            return;
          }
          case "confirm-retire":
            retiring = true;
            render();
            return;
          case "keep":
            retiring = false;
            render();
            return;
          case "retire":
            C.retire(callbacks);
            retiring = false;
            render();
            return;
        }
      });
    }
    render();
  };
})();
