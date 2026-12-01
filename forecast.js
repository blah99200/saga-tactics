window.SagaForecast = (() => {
  const clean = (v) =>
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
  function build(state, move, cell, face) {
    const attacker = state.units.find((u) => u.id === state.active),
      target = state.units.find((u) => u.hp > 0 && u.cell === cell);
    const primary = DBEngine.preview(state, move.id, cell);
    const motion = DBEngine.poleStep(state,attacker,target,move.id);
    const hex = id => { const [q,r] = id.split(",").map(Number); return String.fromCharCode(65+q)+(r+1); };
    const movement = !motion ? "" : motion.kind === "vault"
      ? motion.to ? "Ali lands on "+hex(motion.to)+" even if the opponent evades." : "No open landing behind this rival. Ali strikes from his hex."
      : motion.to ? "On a damaging hit, a surviving target moves to "+hex(motion.to)+" toward "+motion.partner+"." : "The target holds this hex. An ally and an open approach are needed for the sweep.";
    const regained = DBEngine.absorption?.(state, move.id, cell) || 0;
    const odds = state.rolls && DBEngine.combatOdds(state, move.id, cell);
    const steps =
      move.kind === "solo" ? DBEngine.soloImpact(state, move.id, cell) : [];
    const blast =
      move.kind === "team"
        ? DBEngine.linkImpact(state, move.id, cell).filter(
            (x) => x.id !== target?.id,
          )
        : [];
    const mana = attacker.kit.resource || "Ki";
    function fighter(u, cls, damage = 0) {
      if (!u) return "";
      const hp = Math.max(0, u.hp - damage);
      return (
        '<div class="forecast-fighter ' +
        cls +
        '"><img src="' +
        face(u) +
        '" alt=""><div><small>' +
        clean(
          cls === "attacking"
            ? "ATTACKER"
            : u.team === "hero"
              ? "ALLY"
              : "TARGET",
        ) +
        "</small><h3>" +
        clean(u.name) +
        "</h3><span>HP " +
        u.hp +
        (damage && !odds ? " → " + hp : "") +
        " / " +
        u.maxHp +
        '</span><div class="forecast-meter"><i style="width:' +
        Math.max(0, ((odds ? u.hp : hp) / u.maxHp) * 100) +
        '%"></i></div></div></div>'
      );
    }
    const chain = steps.length
      ? '<ol class="combo-chain">' +
        steps
          .map(
            (x) =>
              "<li><b>" +
              clean(x.name) +
              "</b><span>" +
              x.damage +
              " DMG" +
              (x.odds ? " · " + x.odds.accuracy + "% hit" : "") +
              "</span></li>",
          )
          .join("") +
        "</ol>"
      : "";
    const partner = move.partner
      ? state.units.find((u) => u.id === move.partner)
      : null;
    const fallout = blast.length
      ? '<p class="forecast-splash">Also hits ' +
        blast
          .map(
            (x) =>
              clean(state.units.find((u) => u.id === x.id)?.name) +
              " for " +
              x.damage,
          )
          .join(", ") +
        ".</p>"
      : "";
    const use = move.spiritCost
      ? move.spiritCost + " shared Spirit"
      : move.cost
        ? move.cost + " " + mana
        : move.id === "ultimate"
          ? "Full Spirit"
          : "No energy cost";
    const act = state.sortie
      ? move.apCost
        ? "Ends " + attacker.name + "’s activation"
        : "Free command"
      : move.apCost + " AP";
    const retaliation =
      DBEngine.intent(state)
        .threats?.filter((t) => t.targets.includes(attacker.cell))
        .map((t) => t.name) || [];
    return (
      '<div class="forecast-duel">' +
      fighter(attacker, "attacking") +
      '<b class="forecast-versus">' +
      (target?.team === "hero" ? "＋" : "VS") +
      "</b>" +
      fighter(target, "defending", primary) +
      "</div>" +
      (state.lore&&attacker.lore&&target?.lore?'<details class="forecast-profile"><summary>Incarnations and combat stats</summary><p><b>'+clean(attacker.name)+'</b> · '+clean(attacker.lore.era)+' · '+attacker.lore.power+' power · '+attacker.lore.speed+' speed</p><p><b>'+clean(target.name)+'</b> · '+clean(target.lore.era)+' · '+target.lore.durability+' durability · '+target.lore.speed+' speed</p></details>':"")+
      chain +
      (movement ? '<div class="briefline"><b>POLE FOOTWORK</b>'+clean(movement)+'</div>' : "") +
      (regained
        ? '<div class="briefline"><b>ENERGY ABSORPTION</b>' +
          clean(target.name) +
          " can recover " +
          regained +
          " HP from this technique. A close physical strike opens the palms for the rest of this round.</div>"
        : "") +
      (odds
        ? '<div class="forecast-odds"><div><small>' +
          (move.kind === "solo" ? "HIT PER STRIKE" : "HIT CHANCE") +
          "</small><b>" +
          odds.accuracy +
          "%</b></div><div><small>CRIT ON HIT</small><b>" +
          odds.critical +
          "%</b></div><p>" +
          clean(odds.factors.join(" · ") || "Standard range") +
          (odds.critical ? " · Critical ×" + odds.factor : "") +
          "</p></div>"
        : "") +
      '<div class="forecast-cost"><div><small>' +
      (move.strength
        ? odds
          ? move.kind === "solo"
            ? "ALL NORMAL HITS"
            : "NORMAL HIT"
          : "PROJECTED DAMAGE"
        : "COMMAND") +
      "</small><b>" +
      (move.strength ? primary : clean(move.name)) +
      "</b></div><div><small>COST</small><b>" +
      clean(use) + (move.healthCost ? " + " + move.healthCost + " HP" : "") +
      "</b></div></div>" +
      (partner
        ? '<div class="forecast-partner"><img src="' +
          face(partner) +
          '" alt=""><span><b>' +
          clean(partner.name) +
          "</b> joins the attack · " +
          clean(move.formation) +
          " · 1 action from each fighter</span></div>"
        : '<p class="forecast-note">' + clean(act) + "</p>") +
      fallout +
      (move.directorNote ? '<p class="forecast-note">'+clean(move.directorNote)+'</p>' :
        state.wavesDirector&&target?.leader&&move.strength?'<p class="forecast-note">'+clean(DBEngine.objective(state))+'</p>':"") +
      (retaliation.length && !state.versus
        ? '<p class="forecast-threat">Current tile targeted by ' +
          retaliation.map(clean).join(", ") +
          ".</p>"
        : "")
    );
  }
  return { build };
})();
