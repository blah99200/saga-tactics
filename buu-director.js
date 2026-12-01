/* The Majin saga's story orders share the operation grid, combat rolls and AP.
   Checkpoint fields include every temporary transformation and objective. */
window.SagaBuuDirector = (() => {
  const ally = (s, id) => s.units.find((u) => u.id === id && u.team === "hero");
  const leader = (s) => s.units.find((u) => u.leader && u.team === "enemy");
  const tile = (s, id) => s.cells.find((c) => c.id === id);
  const dist = (a, b) => DBEngine.distance(a, b);
  const meter = (s) =>
    Math.min(100, 62 + Math.floor((s.stats.damage + s.stats.taken) / 4));
  const mark = (s, p, type, active = false) => {
    tile(s, p.cell).opTile = {
      type,
      label: p.label,
      active,
      ...(p.sprite ? { sprite: p.sprite } : {}),
    };
  };
  function emit(events, type, u, target, text, extra = {}) {
    events.push({
      type,
      actor: u.id,
      from: u.cell,
      to: target.cell,
      amount: 0,
      text,
      ...extra,
    });
  }
  function install(s, stage, snapshot) {
    const d = (s.buu = {
      version: 1,
      kind: stage.objective,
      points: stage.points.map((p) => ({ ...p })),
      gohanHit: false,
      held: 0,
      warned: false,
      carried: false,
      safe: false,
      ascended: 0,
      sealed: false,
      fused: false,
      charges: 0,
      rallied: false,
      forms: {},
    });
    if (d.kind === "escort") return;
    d.points.forEach((p, i) =>
      mark(
        s,
        p,
        d.kind === "sacrifice" ? (i ? "extraction" : "passenger") : "relay",
        d.kind === "sacrifice" && !i,
      ),
    );
    const bodies =
      d.kind === "fusion"
        ? ["vegito"]
        : d.kind === "ascend"
          ? ["ssj3goku"]
          : d.kind === "earth"
            ? ["buubasegoku", "buufinalgoku"]
            : [];
    for (const id of bodies) {
      const f = DBEngine.fighters().find((f) => f.id === id);
      d.forms[id] = {
        id,
        name: f.name,
        role: f.role,
        sprite: f.sprite,
        kit: { ...f.kit, strain: 0 },
        lore: snapshot(s, { ...f, fighterId: id }, null),
      };
    }
    if (d.kind === "earth") {
      const goku = ally(s, "adultgoku");
      transform(goku, d.forms.buubasegoku);
      goku.form = null;
      goku.ki = Math.min(1, goku.maxKi);
      s.form = "Base";
      DBEngine.deploy(
        s,
        s.units.map((u) => u.cell),
      );
    }
    s.log.push(objective(s));
  }
  function objective(s) {
    const d = s.buu,
      b = leader(s);
    switch (d.kind) {
      case "escort":
        return null;
      case "duel":
        return (
          (d.gohanHit
            ? "Gohan has drawn blood. "
            : "Land a hit on Dabura with Gohan. ") +
          "Survive the first enemy phase and force Dabura to 70% HP so he withdraws."
        );
      case "meter":
        return (
          "Shell energy " +
          meter(s) +
          "/100 · every 4 HP dealt or taken feeds 1 energy. " +
          (d.held
            ? "Goku holds Vegeta. "
            : "Goku: Hold the Duel within 3 hexes of Vegeta. ") +
          (d.warned
            ? "The Supreme Kai is warned."
            : "Gohan: Warn the Supreme Kai at the marked shell hatch.")
        );
      case "sacrifice":
        return d.safe
          ? "Both boys are safe. Use Final Explosion within 4 hexes of Buu."
          : d.carried
            ? "Piccolo: reach the sheltered ridge and use Deliver the Boys."
            : "Piccolo: reach the boys and use Lift the Boys. Vegeta must survive until they are safe.";
      case "ascend":
        return d.ascended
          ? "Goku must hold Super Saiyan 3 through enemy phase " +
              (d.ascended + 1) +
              ". Trunks needs the radar."
          : "Goku: Show Super Saiyan 3. Keep him standing through two enemy phases.";
      case "escape":
        return d.sealed
          ? "The door is gone. Move Gotenks to the dimensional scar and use Vice Shout."
          : "Move Piccolo to the door seal and use Destroy the Door.";
      case "overpower":
        return (
          "Keep Ultimate Gohan standing and force Super Buu to 50% HP. Current HP " +
          b.hp +
          "/" +
          b.maxHp +
          "."
        );
      case "fusion":
        return d.fused
          ? "Super Vegito: weaken Buuhan to 70% HP, approach within 3 hexes, and use Enter Behind a Barrier."
          : "Bring Goku and Vegeta together. Both need an unspent activation for Potara Fusion.";
      case "earth":
        return (
          "Vegeta · Buy Time " +
          d.held +
          "/2 (within 4). Goku · Gather the Spirit Bomb " +
          d.charges +
          "/2. Mr. Satan · " +
          (d.rallied
            ? "Earth has answered."
            : "Call to Earth at the marked speaking point.") +
          " Launch within 9 hexes once all three are ready."
        );
    }
  }
  function moves(s, u, add) {
    const d = s.buu,
      b = leader(s),
      p = d.points;
    const atPoint = (i) => u.cell === p[i].cell;
    function order(
      id,
      name,
      note,
      {
        cost = 0,
        range = 0,
        target,
        why = "",
        group = "support",
        strength = 0,
      } = {},
    ) {
      const targets = target
        ? dist(u.cell, target.cell) <= range
          ? [target.cell]
          : []
        : null;
      const m = add(
        "buu-" + id,
        name,
        note,
        cost,
        range,
        strength,
        targets,
        why,
      );
      m.buuOrder = id;
      m.directorNote = note;
      m.orderGroup = group;
    }
    if (d.kind === "meter") {
      if (u.id === "adultgoku")
        order(
          "duel",
          "Hold the Duel",
          "Keep Vegeta occupied. Guard and interrupt his forecast this round.",
          {
            target: b,
            range: 3,
            why: d.held ? "Goku already holds his attention." : "",
          },
        );
      if (u.id === "adultgohan")
        order(
          "warn",
          "Warn the Supreme Kai",
          "Reach the hatch and warn the Supreme Kai before the energy meter fills.",
          {
            why: d.warned
              ? "The warning has reached the chamber."
              : atPoint(0)
                ? ""
                : "Stand on the marked shell hatch.",
          },
        );
    }
    if (d.kind === "sacrifice") {
      if (u.id === "buupiccolo" && !d.carried && !d.safe)
        order(
          "lift",
          "Lift the Boys",
          "Pick up unconscious Goten and Trunks. Carry them to the sheltered ridge.",
          { why: atPoint(0) ? "" : "Stand on the boys’ marker." },
        );
      if (u.id === "buupiccolo" && d.carried)
        order(
          "deliver",
          "Deliver the Boys",
          "Put both boys beyond the blast radius. Vegeta can now use Final Explosion.",
          { why: atPoint(1) ? "" : "Stand on the sheltered ridge." },
        );
      if (u.id === "majinvegeta")
        order(
          "atonement",
          "Final Explosion",
          "Vegeta gives his life and disperses Buu long enough for the boys to escape. This clears the episode.",
          {
            target: b,
            range: 4,
            group: "spirit",
            why: d.safe
              ? ""
              : "Piccolo must deliver both boys to safety first.",
          },
        );
    }
    if (d.kind === "ascend" && u.id === "adultgoku")
      order(
        "ascend",
        "Show Super Saiyan 3",
        "Reveal the third Super Saiyan form. Combat power and techniques change. The form drains 2 Ki per enemy phase.",
        {
          cost: 2,
          group: "spirit",
          why: d.ascended ? "Goku has already transformed." : "",
        },
      );
    if (d.kind === "escape") {
      if (u.id === "buupiccolo")
        order(
          "seal",
          "Destroy the Door",
          "Sever the ordinary exit to the chamber. Buu opens a dimensional scar.",
          {
            why: d.sealed
              ? "The door is gone."
              : atPoint(0)
                ? ""
                : "Stand on the door seal.",
          },
        );
      if (u.id === "gotenks")
        order(
          "shout",
          "Vice Shout",
          "Shout a passage through the dimensional scar and pull Piccolo back to the Lookout.",
          {
            cost: 2,
            group: "spirit",
            why: !d.sealed
              ? "Piccolo must destroy the door."
              : atPoint(1)
                ? ""
                : "Stand on the dimensional scar.",
          },
        );
    }
    if (d.kind === "fusion" && u.id === "adultgoku") {
      const v = ally(s, "ssj2vegeta");
      if (!d.fused)
        order(
          "potara",
          "Potara Fusion",
          "Spend both fighters’ activations. The Potara combine Goku and Vegeta into Super Vegito with his own power and techniques.",
          {
            range: 1,
            target: v,
            group: "spirit",
            why:
              !v?.hp || !v?.ap
                ? "Vegeta needs an unspent activation."
                : dist(u.cell, v.cell) > 1
                  ? "Stand beside Vegeta."
                  : "",
          },
        );
      else
        order(
          "enter",
          "Enter Behind a Barrier",
          "Vegito shields himself and deliberately lets Buuhan absorb him to reach the captives. This clears the episode.",
          {
            target: b,
            range: 3,
            cost: 1,
            why: b.hp > b.maxHp * 0.7 ? "Weaken Buuhan to 70% HP." : "",
          },
        );
    }
    if (d.kind === "earth") {
      if (u.id === "ssj2vegeta")
        order(
          "delay",
          "Buy Time",
          "Draw Kid Buu’s attention. Vegeta guards and interrupts the next forecast. Two such openings are needed.",
          {
            range: 4,
            target: b,
            why: d.held >= 2 ? "Vegeta has bought enough time." : "",
          },
        );
      if (u.id === "mrsatan")
        order(
          "earth",
          "Call to Earth",
          "Use the Kais’ voice link to reach the people of Earth. The crowd will answer its champion.",
          {
            why: d.rallied
              ? "The people have raised their hands."
              : !atPoint(0)
                ? "Stand on the Earth speaking point."
                : !d.held || !d.charges
                  ? "First buy time with Vegeta and gather energy with Goku."
                  : "",
          },
        );
      if (u.id === "adultgoku") {
        order(
          "gather",
          "Gather the Spirit Bomb",
          "Raise Goku’s hands and gather life energy. Two activations build the sphere.",
          {
            group: "spirit",
            why: d.charges >= 2 ? "The sphere has been gathered." : "",
          },
        );
        order(
          "spiritbomb",
          "Super Spirit Bomb",
          "Earth supplies the sphere. Porunga restores Goku’s energy, and Goku turns Super Saiyan for the final push. Guaranteed contact once the squad is ready.",
          {
            range: 9,
            target: b,
            strength: 1,
            group: "attack",
            why:
              d.charges < 2 || d.held < 2 || !d.rallied
                ? "Requires 2 gathers, 2 delays and Mr. Satan’s call."
                : "",
          },
        );
      }
    }
  }
  function transform(u, form) {
    const hp = u.hp / u.maxHp,
      ki = u.ki / u.maxKi;
    Object.assign(u, {
      fighterId: form.id,
      name: form.name,
      role: form.role,
      sprite: form.sprite,
      kit: { ...form.kit },
      lore: { ...form.lore },
      form: form.name,
    });
    u.maxHp = u.lore.vitalityHP + (u.growth?.hp || 0);
    u.hp = Math.max(1, Math.round(u.maxHp * hp));
    u.maxKi = u.lore.energyMax + (u.growth?.energy || 0);
    u.ki = Math.round(u.maxKi * ki);
  }
  function act(s, u, m, v, events, finish) {
    const d = s.buu,
      b = leader(s),
      show = (type, to, text, extras = {}) =>
        emit(events, type, u, to, text, {
          technique: m.name,
          targetId: to.id,
          ...extras,
        });
    switch (m.buuOrder) {
      case "duel":
      case "delay":
        d.held++;
        u.guard = true;
        b.blindRound = s.round;
        show(
          "guard",
          b,
          u.name + " draws " + b.name + " away and interrupts his attack.",
        );
        break;
      case "warn":
        d.warned = true;
        tile(s, d.points[0].cell).opTile.active = true;
        show(
          "objective",
          u,
          "Gohan reaches the Supreme Kai at the shell hatch.",
        );
        break;
      case "lift":
        d.carried = true;
        u.carrying = "Goten and Trunks";
        delete tile(s, d.points[0].cell).opTile;
        tile(s, d.points[1].cell).opTile.active = true;
        show("guard", u, "Piccolo lifts Goten and Trunks clear of the crater.");
        break;
      case "deliver":
        d.carried = false;
        d.safe = true;
        delete u.carrying;
        show("objective", u, "The boys are safely beyond the blast radius.");
        break;
      case "atonement": {
        show("blast", b, "Vegeta envelops Buu in the Final Explosion.", {
          buuEffect: "final-explosion",
        });
        const amount = b.hp - 1;
        b.hp = 1;
        s.stats.damage += amount;
        emit(events, "hit", b, b, "Buu is blown into fragments.", {
          amount,
          from: u.cell,
        });
        const paid = u.hp;
        u.hp = 0;
        s.stats.taken += paid;
        emit(events, "hit", u, u, "Vegeta spends his remaining life.", {
          amount: paid,
        });
        emit(events, "ko", u, u, "Vegeta falls.");
        finish(s, "won", events, "Vegeta gives his life. The boys escape.");
        break;
      }
      case "ascend":
        d.ascended = s.round;
        transform(u, d.forms.ssj3goku);
        s.form = "Super Saiyan 3";
        show("transform", u, "Goku reveals Super Saiyan 3.", {
          technique: "Super Saiyan 3",
          formChange: {
            fighterId: u.fighterId,
            sprite: u.sprite,
            name: u.name,
            form: "Super Saiyan 3",
            hp: u.hp,
            maxHp: u.maxHp,
          },
        });
        break;
      case "seal":
        d.sealed = true;
        tile(s, d.points[0].cell).opTile.active = true;
        tile(s, d.points[1].cell).opTile.active = true;
        show(
          "blast",
          u,
          "Piccolo destroys the door. Buu tears a hole through the chamber.",
        );
        break;
      case "shout":
        show("beam", u, "Gotenks tears open the dimensional boundary.");
        finish(
          s,
          "won",
          events,
          "Gotenks and Piccolo escape the Time Chamber.",
        );
        break;
      case "potara": {
        const partner = ally(s, "ssj2vegeta");
        show("objective", partner, "Goku and Vegeta fit the matching Potara.");
        partner.ap = 0;
        d.partner = {
          id: partner.id,
          name: partner.name,
          hp: partner.hp,
          maxHp: partner.maxHp,
        };
        s.units = s.units.filter((f) => f !== partner);
        d.fused = true;
        transform(u, d.forms.vegito);
        s.form = "Super Vegito";
        show("transform", u, "Super Vegito takes the field.", {
          technique: "Potara Fusion",
          formChange: {
            fighterId: u.fighterId,
            sprite: u.sprite,
            name: u.name,
            form: "Super Vegito",
            hp: u.hp,
            maxHp: u.maxHp,
            partnerId: partner.id,
          },
        });
        break;
      }
      case "enter":
        show("guard", b, "Vegito enters Buuhan behind an energy barrier.");
        finish(
          s,
          "won",
          events,
          "The barrier holds. The rescue begins inside Buu.",
        );
        break;
      case "earth":
        d.rallied = true;
        tile(s, d.points[0].cell).opTile.active = true;
        show(
          "objective",
          u,
          "Mr. Satan calls. Across Earth, people raise their hands.",
        );
        break;
      case "gather":
        d.charges++;
        show(
          "charge",
          u,
          "The Spirit Bomb gathers energy (" + d.charges + "/2).",
        );
        break;
      case "spiritbomb": {
        const amount = b.hp,
          meta = { buuEffect: "earth-spirit" };
        // Older checkpoints retain the incarnation saved when that battle began.
        if (d.forms?.buufinalgoku) {
          const baseSprite = u.sprite;
          transform(u, d.forms.buufinalgoku);
          u.ki = u.maxKi;
          u.form = s.form = "Super Saiyan";
          emit(
            events,
            "objective",
            u,
            u,
            "Porunga restores Goku’s energy. The sphere is still being pushed back.",
          );
          meta.finalPush = true;
          meta.chargeSprite = baseSprite;
          meta.formChange = {
            fighterId: u.fighterId,
            sprite: u.sprite,
            name: u.name,
            form: "Super Saiyan",
            hp: u.hp,
            maxHp: u.maxHp,
          };
        }
        show(
          "beam",
          b,
          meta.finalPush
            ? "Goku turns Super Saiyan and pushes the Super Spirit Bomb through."
            : "Goku launches the Super Spirit Bomb.",
          meta,
        );
        b.hp = 0;
        s.stats.damage += amount;
        emit(events, "hit", b, b, "The energy from Earth overwhelms Kid Buu.", {
          amount,
          from: u.cell,
        });
        emit(events, "ko", b, b, "Kid Buu vanishes.");
        finish(s, "won", events, "The Super Spirit Bomb destroys Kid Buu.");
        break;
      }
    }
  }
  const required = {
    duel: ["adultgohan"],
    meter: ["adultgoku", "adultgohan"],
    sacrifice: ["majinvegeta", "buupiccolo"],
    ascend: ["adultgoku"],
    escape: ["gotenks", "buupiccolo"],
    overpower: ["ultimategohan"],
    fusion: ["adultgoku", "ssj2vegeta"],
    earth: ["ssj2vegeta", "adultgoku", "mrsatan"],
  };
  function observe(s, events, finish, phaseEnd = false) {
    const d = s.buu,
      b = leader(s);
    if (s.phase !== "player" || d.kind === "escort") return;
    if (d.kind === "duel") {
      let fromGohan = false;
      for (const e of events) {
        if (["beam", "blast", "strike", "team", "solo"].includes(e.type))
          fromGohan = e.actor === "adultgohan" || e.partner === "adultgohan";
        if (fromGohan && e.type === "hit" && e.actor === b.id && e.amount > 0)
          d.gohanHit = true;
      }
    }
    const missing = required[d.kind]?.find(
      (id) => !(d.fused && id === "ssj2vegeta") && !ally(s, id)?.hp,
    );
    if (missing) {
      finish(s, "lost", events, "A fighter needed for the mission fell.");
      return;
    }
    if (d.kind === "meter" && meter(s) >= 100) {
      finish(
        s,
        "lost",
        events,
        "The shell opens before the warning reaches the chamber.",
      );
      return;
    }
    let result = "";
    if (
      d.kind === "duel" &&
      d.gohanHit &&
      b.hp <= b.maxHp * 0.7 &&
      (phaseEnd || s.round > 1)
    )
      result = "Dabura stops fighting. He has recognized Vegeta’s anger.";
    if (d.kind === "meter" && d.held && d.warned)
      result = "The Supreme Kai is warned before the shell opens.";
    if (d.kind === "overpower" && b.hp <= b.maxHp * 0.5)
      result = "Gohan forces Super Buu to abandon the direct fight.";
    if (d.kind === "ascend" && d.ascended && phaseEnd) {
      const goku = ally(s, "adultgoku"),
        cost = Math.min(2, goku.ki);
      goku.ki -= cost;
      if (cost)
        emit(
          events,
          "objective",
          goku,
          goku,
          "Holding Super Saiyan 3 drains " + cost + " Ki.",
        );
      if (s.round >= d.ascended + 1)
        result = "Trunks has the radar. Goku can withdraw.";
    }
    if (result) {
      finish(s, "won", events, result);
      return;
    }
    if (phaseEnd && b.lore?.traits.includes("regenerate") && b.hp < b.maxHp) {
      const amount = Math.min(b.maxHp - b.hp, Math.ceil(b.maxHp * 0.045));
      b.hp += amount;
      emit(events, "heal", b, b, b.name + " regenerates " + amount + " HP.", {
        amount,
      });
    }
  }
  return { install, moves, act, observe, objective, meter };
})();
