/* Draft UI for free battles. All roster entries come from registered packs. */
window.SagaDraft = (() => {
  const presets = {
    heroes: ["goku", "piccolo"],
    enemies: ["naruto", "sasuke"],
    arena: 22,
  };
  let match,
    side = "heroes",
    filter = "",
    search = "";
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const html = (s) =>
    String(s).replace(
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
  const art = (k) => window.SAGA_ASSETS?.[k] || "art/" + k;
  const list = () => DBEngine.fighters();
  const get = (id) => list().find((f) => f.id === id);
  const lore=f=>SagaLore.build(f.id,{exhibition:true});
  const image = (f) => art("sprites/" + (lore(f).sprite||f.sprite||f.id) + ".webp");
  const domainKey=f=>({"dragon-ball":"dragon-ball","naruto":"hidden-leaf","one-piece":"straw-hats"})[lore(f).domain]||f.packId;
  const series = (f) =>
    lore(f).series||f.packName ||
    (f.packId === "dragon-ball"
      ? "Dragon Ball"
      : f.packId === "hidden-leaf"
        ? "Naruto"
        : f.packId);
  let mode = "solo";
  function setup(previous, selection = "solo") {
    if (match && mode === selection) return;
    mode = selection;
    side = "heroes";
    filter = "";
    search = "";
    const candidate = clone(previous || presets);
    for (const team of ["heroes", "enemies"])
      candidate[team] = (candidate[team] || [])
        .filter((id) => get(id))
        .slice(0, 3);
    match =
      candidate.heroes.length && candidate.enemies.length
        ? candidate
        : clone(presets);
  }
  function teamPanel(key) {
    const label =
        mode === "versus"
          ? key === "heroes"
            ? "Player 1"
            : "Player 2"
          : key === "heroes"
            ? "Your team"
            : "Rival team",
      active = key === side;
    let result =
      '<section class="draftteam ' +
      (key === "heroes" ? "ally" : "rival") +
      (active ? " editing" : "") +
      '"><button class="drafthead" data-go="draftside:' +
      key +
      '"><h2>' +
      label +
      "</h2><span>" +
      match[key].length +
      "/3 · " +
      (active ? "EDITING" : "EDIT TEAM") +
      '</span></button><div class="slots">';
    for (let i = 0; i < 3; i++) {
      const f = get(match[key][i]);
      if (!f) {
        result +=
          '<button class="empty-slot" data-go="draftside:' +
          key +
          '" aria-label="Add fighter to ' +
          label +
          '"><b>＋</b><small>Add fighter</small></button>';
        continue;
      }
      result +=
        '<button class="draftslot" data-slot="' +
        key +
        '" data-fighter="' +
        html(f.id) +
        '" title="Remove ' +
        html(f.name) +
        " from " +
        label +
        '"><img src="' +
        image(f) +
        '" alt=""><div><strong>' +
        html(f.name) +
        "</strong><small>" +
        html(f.role) +
        "</small></div><i>×</i></button>";
    }
    let combo = "";
    if ((key === "heroes" || mode === "versus") && match[key].length >= 2) {
      const names = new Map();
      for (let a = 0; a < match[key].length; a++)
        for (let b = a + 1; b < match[key].length; b++) {
          const pair = DBEngine.pairTechnique(match[key][a], match[key][b]);
          names.set(pair.name, pair);
        }
      combo =
        '<div class="draft-links"><small>TEAM FINISHERS</small>' +
        [...names.values()]
          .map(
            (pair) =>
              '<span title="' +
              html(pair.hint + " " + pair.benefit) +
              '">' +
              html(pair.name) +
              " <em>" +
              html(pair.formation) +
              "</em></span>",
          )
          .join("") +
        "</div>";
    }
    return result + "</div>" + combo + "</section>";
  }
  function cards() {
    const pool = list().filter(
      (f) =>
        (!filter || domainKey(f) === filter) &&
        (!search || (f.name+" "+lore(f).era+" "+f.role).toLowerCase().includes(search.toLowerCase())),
    );
    return (
      pool
        .map((f) => {
          const on = match[side].includes(f.id);
          return (
            '<button class="draftfighter ' +
            (on ? "picked " : "") +
            (f.packId === "hidden-leaf" ? "shinobi" : "") +
            '" data-draft="' +
            html(f.id) +
            '" title="' +
            html(lore(f).era+" · "+f.description) +
            '"><span class="pack-label">' +
            html(series(f)) +
            '</span><img loading="lazy" src="' +
            image(f) +
            '" alt=""><span class="fightertext"><strong>' +
            html(f.name) +
            "</strong><small>" +
            html(lore(f).era) +
            "</small></span><i>" +
            (on ? "✓" : "+") +
            "</i></button>"
          );
        })
        .join("") ||
      '<p class="empty-result">No fighters match this search.</p>'
    );
  }
  function render(el, resumable) {
    const groups = [
      ...new Map(list().map((f) => [domainKey(f), series(f)])).entries(),
    ];
    const captains=["heroes","enemies"].map(k=>match[k].map(get).filter(Boolean).sort((a,b)=>lore(b).power-lore(a).power)[0]);
    const peaks=captains.every(Boolean)?'<div class="draft-balance"><span><b>Peak raw power</b> '+html(captains.map(f=>f.name+" "+lore(f).power).join(" / "))+'</span><button class="mutebtn" data-go="comparison:'+html(captains[0].id)+'/'+html(captains[1].id)+'">Compare fighters</button></div>':"";
    el.innerHTML =
      '<div class="draft-tabs"><button data-go="draft" class="' +
      (mode === "solo" ? "on" : "") +
      '">CPU exhibition</button><button data-go="versus" class="' +
      (mode === "versus" ? "on" : "") +
      '">Local Versus</button></div><div class="page-head draftheading"><div><div class="eyebrow">Free battle</div><h1 class="page-title">' +
      (mode === "solo" ? "Exhibition" : "Local Versus") +
      "</h1><p>" +
      (mode === "solo"
        ? "Build two squads from any series and choose their battlefield."
        : "Draft one squad per player. Pass the device after each squad finishes its turn.") +
      '</p></div><div class="row">' +
      (resumable
        ? '<button class="btn" data-go="draftresume">Resume match</button>'
        : "") +
      '<button class="btn primary" data-go="draftstart">Start match</button></div></div><div class="teamgrid">' +
      teamPanel("heroes") +
      teamPanel("enemies") +
      '</div>'+peaks+'<div class="ex-arena"><label for="draftarena">Battlefield</label><select id="draftarena">' +
      SAGA_STAGES.map(
        (m) =>
          '<option value="' +
          m.index +
          '" ' +
          (m.index === match.arena ? "selected" : "") +
          ">" +
          html(m.location) +
          " · " +
          html(m.foe) +
          "</option>",
      ).join("") +
      '</select></div><div class="section-head roster-head"><div><div class="eyebrow">Drafting ' +
      (side === "heroes" ? "your" : "the rival") +
      ' team</div><h2>Fighter select</h2></div><input id="draftsearch" aria-label="Search fighters" type="search" placeholder="Search fighters" value="' +
      html(search) +
      '"></div><div class="pack-filters"><button class="' +
      (!filter ? "on" : "") +
      '" data-pack="">All fighters</button>' +
      groups
        .map(
          ([id, n]) =>
            '<button class="' +
            (filter === id ? "on" : "") +
            '" data-pack="' +
            html(id) +
            '">' +
            html(n) +
            "</button>",
        )
        .join("") +
      '</div><div class="draftpool" id="draftpool">' +
      cards() +
      "</div>";
  }
  function toggle(team, id) {
    if (!get(id)) return;
    const a = match[team];
    if (a.includes(id)) a.splice(a.indexOf(id), 1);
    else if (a.length < 3) a.push(id);
    else return "Remove a fighter to free a slot.";
    return "";
  }
  return {
    setup,
    render,
    select: (key) => {
      side = key === "enemies" ? "enemies" : "heroes";
    },
    toggle: (id) => toggle(side, id),
    remove: (key, id) => {
      side = key;
      return toggle(key, id);
    },
    setFilter: (v) => {
      filter = v;
    },
    setSearch: (v) => {
      search = v;
      document.querySelector("#draftpool").innerHTML = cards();
    },
    setArena: (v) => {
      match.arena = Number(v);
    },
    config: () => clone(match),
  };
})();
