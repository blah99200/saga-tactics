/* The command station presents legal actions supplied by the active ruleset. */
window.SagaOrders = (() => {
  const groups = [
    ["move", "Move", "move"],
    ["attack", "Attack", "strike"],
    ["solo", "Solo combo", "blast"],
    ["team", "Team combo", "swords"],
    ["spirit", "Spirit", "charge"],
    ["support", "Support", "guard"],
    ["end", "Wait", "end"],
  ];
  const titles = Object.fromEntries(groups.map(([id, name]) => [id, name]));
  const group = (m) =>
    m.orderGroup || (m.kind === "team"
      ? "team"
      : m.kind === "solo"
        ? "solo"
        : m.id === "move" || m.id === "end"
          ? m.id
          : ["support", "guard", "grapple"].includes(m.id)
            ? "support"
            : ["charge", "transform"].includes(m.id)
              ? "spirit"
              : "attack");
  let page = "",
    unitId = "",
    shortcuts = [];
  function reset() {
    page = "";
    unitId = "";
    shortcuts = [];
  }
  function shell() {
    reset();
    const grid = document.querySelector(".battle-grid"),
      aside = grid.querySelector(".side"),
      left = grid.querySelector(".battle-left");
    grid.classList.add("sortie-layout");
    const order = document.createElement("section");
    order.className = "order-panel panel";
    aside.prepend(order);
    const pilot = document.createElement("div");
    pilot.id = "order-pilot";
    order.append(pilot);
    const title = grid.querySelector(".actionhead");
    title.querySelector("button")?.remove();
    title.insertAdjacentHTML(
      "beforeend",
      '<button class="order-back" data-go="orderback" aria-label="Back to unit orders">‹ Back</button>',
    );
    order.append(
      title,
      grid.querySelector("#commands"),
      grid.querySelector("#actionhint"),
    );
    const roster = document.createElement("div");
    roster.className = "sortie-rosters";
    roster.append(grid.querySelector("#team"), grid.querySelector("#foe"));
    left.append(roster);
  }
  function open(id) {
    page = Object.hasOwn(titles, id) ? id : "";
  }
  const back = () => {
    const old = page;
    page = "";
    return !!old;
  };
  function draw({ state, u, moves, busy, aim, ic, esc, face, undo }) {
    if (!u) return;
    if (unitId !== u.id) {
      page = "";
      unitId = u.id;
    }
    const resources = u.kit?.resource || "Ki",
      sortie = !!state.sortie;
    document.querySelector("#order-pilot").innerHTML =
      '<img src="' +
      face(u) +
      '" alt=""><div><small>ACTIVE FIGHTER</small><strong>' +
      esc(u.name) +
      "</strong><em>" +
      esc(u.role || "Fighter") +
      " · " +
      u.ki +
      "/" +
      u.maxKi +
      " " +
      esc(resources) +
      '</em></div><div class="pilot-economy"><b class="' +
      (u.moved ? "spent" : "") +
      '">' +
      (sortie ? (u.moved ? "MOVED" : "MOVE") : "AP") +
      '</b><b class="' +
      (u.ap ? "" : "spent") +
      '">' +
      (sortie ? (u.ap ? "ACT" : "DONE") : u.ap + "/" + u.maxAp) +
      "</b></div>";
    document.querySelector("#commandtitle").textContent = page
      ? page === "attack"
        ? "Technique list"
        : titles[page]
      : "Unit commands";
    document.querySelector(".order-back").hidden = !page;
    const container = document.querySelector("#commands");
    container.className = page ? "order-list weapon-list" : "order-list";
    let rows;
    if (!page) {
      rows = groups.map(([id, label, icon]) => {
        const list = moves.filter((m) => group(m) === id),
          direct = id === "move" || id === "end",
          enabled = list.some((m) => m.enabled);
        const action =
          id === "move" && undo
            ? "undo"
            : direct
              ? "command:" + id
              : "orders:" + id;
        const text = id === "move" && undo ? "Undo move" : label;
        return {
          go: action,
          name: text,
          icon,
          disabled: direct && !(enabled || action === "undo"),
          status: direct
            ? id === "end"
              ? "End action"
              : undo
                ? "Return"
                : list[0]?.range + " hex"
            : enabled
              ? list.filter((m) => m.enabled).length + " ready"
              : list.length
                ? "Inspect"
                : "—",
          inspect: !direct,
          extra: "",
        };
      });
    } else {
      rows = moves
        .filter((m) => group(m) === page)
        .map((m) => {
          const phase = m.stationary
            ? "Stationary"
            : m.postMove
              ? "After move"
              : "";
          const stat =
            m.kind === "team"
              ? m.partnerName + " · " + m.spiritCost + " Spirit"
              : m.cost +
                " " +
                resources +
                (m.range ? " · " + m.range + " hex" : "");
          return {
            go: "command:" + m.id,
            name: m.name,
            icon:
              m.kind === "team" ? "swords" : m.kind === "solo" ? "blast" : m.id,
            disabled: !m.enabled,
            status: phase,
            inspect: false,
            extra: stat + (m.enabled ? "" : " · " + m.reason),
            hint: m.description,
            selected: m.id === aim,
          };
        });
    }
    shortcuts = rows.map((r) => r.go);
    container.innerHTML = rows.length
      ? rows
          .map(
            (r, i) =>
              '<button class="order-row ' +
              (r.selected ? "selected" : "") +
              '" data-go="' +
              esc(r.go) +
              '" aria-disabled="' +
              (busy || r.disabled) +
              '" title="' +
              esc(r.hint || r.name) +
              '"><span class="order-symbol">' +
              ic(r.icon) +
              '</span><span class="order-label"><b>' +
              esc(r.name) +
              "</b>" +
              (r.extra ? "<small>" + esc(r.extra) + "</small>" : "") +
              '</span><span class="order-tag">' +
              esc(r.status || "") +
              '</span><span class="order-key">' +
              (r.inspect ? "›" : i < 9 ? i + 1 : "") +
              "</span></button>",
          )
          .join("")
      : '<p class="no-orders">This fighter has no techniques in this category.</p>';
  }
  return {
    shell,
    reset,
    open,
    back,
    group,
    draw,
    shortcut: (n) => shortcuts[n - 1],
  };
})();
