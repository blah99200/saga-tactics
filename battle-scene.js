/* Side-view combat presentation. The tactical engine owns targets, damage and
   turn order. A cutaway consumes its event batch and never edits the match. */
(() => {
  "use strict";
  const attacks = new Set(["strike", "beam", "blast"]);
  const kinds = new Set([...attacks, "team", "solo", "transform", "guard"]);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
  const span = (t, a, b) => clamp((t - a) / (b - a));
  const TAU = 2 * Math.PI;
  const cache = new Map();
  const marks = {
    goku: [0.94, 0.36],
    kidgoku: [0.97, 0.4],
    kidturtle: [0.94, 0.43],
    kaioken: [0.91, 0.37],
    ssjgoku: [0.83, 0.42],
    piccolo: [0.97, 0.13],
    gohan: [0.93, 0.39],
    krillin: [0.48, 0.055],
    bulma: [0.92, 0.32],
    naruto: [0.27, 0.28],
    sasuke: [0.84, 0.3],
    zoro: [0.85, 0.59],
    luffy: [0.96, 0.27],
    nami: [0.92, 0.27],
    greatape: [0.76, 0.34],
  };
  let active = null;
  function known(key) {
    return Boolean(
      window.SAGA_ASSETS?.[key] || window.SAGA_ASSET_INDEX?.has?.(key),
    );
  }
  function load(key, art, optional = false) {
    if (!key || (optional && !known(key))) return Promise.resolve(null);
    const src = art(key);
    if (!src) return Promise.resolve(null);
    if (!cache.has(src)) {
      const image = new Image();
      const ready = new Promise((resolve) => {
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
      });
      cache.set(src, ready);
      image.src = src;
    }
    return cache.get(src);
  }
  function make(tag, cls, text) {
    const e = document.createElement(tag);
    e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function unitArt(u, s, form = u.form) {
    if(window.SagaSignatureCinema?.castArt)return window.SagaSignatureCinema.castArt(s,u,form);
    const id = u.sprite || u.fighterId || u.id;
    if (form && u.kit?.transformSprite) return u.kit.transformSprite;
    if (id === "greatape" && s.tailCut) return "vegeta";
    if (id === "goku") {
      if (form === "Super Saiyan") return "ssjgoku";
      if (form === "Kaio-ken") return "kaioken";
      if (!s.exhibition && s.base < 4)
        return s.base === 0 ? "kidgoku" : "kidturtle";
    }
    if (
      !s.exhibition &&
      s.mission?.arcIndex >= 6 &&
      s.mission.arcIndex <= 8 &&
      ["gohan", "krillin"].includes(id)
    )
      return "namek" + id;
    return id;
  }
  function locationArt(s) {
    if (s.mission?.field) return s.mission.field;
    const story = s.mission?.arcIndex;
    if (
      story === 8 &&
      !/dying|collapsing|burning/i.test(s.mission?.location || "")
    )
      return "fields/arc6.webp";
    const arc =
      story >= 6
        ? story
        : ([0, 1, 2, 3, 4, 5, 5, 5][s.base || 0] ?? story ?? 0);
    return "fields/arc" + arc + ".webp";
  }
  function title(e) {
    if (e.technique) return e.technique;
    const text = String(e.text || "").replace(/[!.]+$/, "");
    return (
      text.match(/\b(?:uses|unleashes) (.+)/i)?.[1] ||
      text ||
      {
        strike: "Close attack",
        blast: "Ranged attack",
        beam: "Finishing technique",
        transform: "Transformation",
        guard: "Guard",
        solo: "Attack chain",
        team: "Team finisher",
      }[e.type]
    );
  }
  function motif(e, u, teamName = "") {
    const name = (teamName + " " + title(e)).toLowerCase(),
      id = u.fighterId || u.sprite || u.id;
    if(e.type==="team" && window.SagaSignatureCinema?.teamPart){
      const part=window.SagaSignatureCinema.teamPart(teamName||title(e),u,e.formation);
      return part.style || motif({type:part.weapon,technique:part.technique},u);
    }
    const registered=window.SagaSignatureCinema?.resolve(id,teamName||title(e));
    if(registered)return registered;
    if ((id === "geninnaruto" || id === "naruto") && /shadow clone/.test(name))
      return "clones";
    if (teamName) {
      if (/capsule slingshot/i.test(teamName))
        return id === "bulma" ? "capsule" : "pole";
      if (/turtle school rush/i.test(teamName))
        return id === "krillin" ? "kick" : "rush";
      if (/diversion cannon/i.test(teamName))
        return id === "piccolo" ? "spiral" : "rush";
      if (/demon crossfire/i.test(teamName))
        return id === "piccolo" ? "spiral" : "gold";
      if (/hidden leaf|shadow clone relay/i.test(teamName))
        return id === "naruto"
          ? "rasengan"
          : id === "sasuke"
            ? "lightning"
            : "rush";
      if (/gum-gum crosscut/i.test(teamName))
        return id === "luffy" ? "rubber" : "swords";
    }
    if (/spirit bomb/.test(name)) return "spirit";
    if (/kamehameha/.test(name)) return "kame";
    if (/special beam|demon cannon/.test(name)) return "spiral";
    if (/destructo|death saucer|kienzan/.test(name)) return "disc";
    if (/galick|death beam|death ball/.test(name)) return "galick";
    if (/lightning|chidori|raikiri/.test(name)) return "lightning";
    if (/rasengan/.test(name) && id !== "geninnaruto") return "rasengan";
    if (/gum.gum|gomu|pistol stretch/.test(name)) return "rubber";
    if (/wolf fang|claw|wolf rush/.test(name)) return "claw";
    if (/power pole|staff|pole vault/.test(name)) return "pole";
    if (/blade|slash|sword|crosscut|onigiri|burning slash/.test(name))
      return "swords";
    if (/masenko/.test(name))return "masenko";
    if (/cannon|tri.beam|burning attack|final flash|mouth/.test(name))
      return "gold";
    if (/fireball|fire style|diable|flame/.test(name)) return "flame";
    if (/kick|concass|mouton/.test(name)) return "kick";
    if (/capsule|rocket|missile/.test(name)) return "capsule";
    return e.type === "strike" ? "rush" : e.type === "beam" ? "beam" : "shot";
  }
  const colors = {
    kame: "#3ecfff",
    beam: "#8fdcfb",
    spiral: "#d591ff",
    disc: "#ffdc55",
    galick: "#d475ff",
    gold: "#ffce59",
    masenko:"#ffc94c",
    lightning: "#a3bcff",
    rasengan: "#4cd9fa",
    clones: "#edac71",
    spirit: "#76dfff",
    rubber: "#f1a875",
    swords: "#7bf1b0",
    flame: "#ff7055",
    claw: "#ffbd72",
    capsule: "#87e0cb",
    rush: "#ffb257",
    kick: "#82cfff",
    pole: "#ed7466",
    shot: "#b6dfff",
  };
  const closeStyles = new Set([
    "rush",
    "kick",
    "pole",
    "swords",
    "claw",
    "rasengan",
    "lightning",
  ]);
  const closeMotion=id=>closeStyles.has(id)||window.SagaSignatureCinema?.style(id)?.close;
  const getUnit = (s, id) => s.units.find((u) => u.id === id);
  function splitBeats(event, all) {
    if (event.type !== "solo") return [{ e: event, following: all }];
    const beats = [];
    for (const next of all) {
      if (attacks.has(next.type) && next.actor === event.actor) {
        beats.push({ e: next, following: [] });
        continue;
      }
      if (beats.length) beats.at(-1).following.push(next);
    }
    if (beats.length) return beats;
    // A compact replay may provide only the engine's resolved step records.
    return (event.steps || []).map((step, i) => ({
      e: {
        ...event,
        type: step.style || "strike",
        technique: step.name,
        comboIndex: i,
      },
      following: [],
      recordedStep: step,
    }));
  }
  function prepare(before, event, hits, art) {
    const actor = getUnit(before, event.actor);
    if (!actor) return null;
    const partner = event.type==="team" ? getUnit(before,event.partner)
      : event.type==="transform"&&event.formChange?.partnerId ? getUnit(before,event.formChange.partnerId) : null;
    const beats = splitBeats(event, Array.isArray(hits) ? hits : []);
    if (!beats.length) return null;
    const defenders = [],
      fighters = [actor, ...(partner ? [partner] : [])];
    let elapsed = 0;
    for (const beat of beats) {
      beat.name = title(beat.e);
      beat.style = motif(
        beat.e,
        actor,
        event.type === "team" ? title(event) : "",
      );
      beat.partnerStyle = partner ? motif(beat.e, partner, title(event)) : null;
      if(event.type==="team"){
        beat.parts=Object.fromEntries(fighters.map(unit=>[unit.id,
          window.SagaSignatureCinema?.teamPart(title(event),unit,event.formation)||{}]));
      }
      beat.hits = beat.following.filter(
        (e) =>
          e.type === "hit" &&
          Number.isFinite(e.amount) &&
          getUnit(before, e.actor),
      );
      beat.kos = beat.following
        .filter((e) => e.type === "ko")
        .map((e) => e.actor);
      const misses = beat.following.filter((e) => e.type === "miss");
      beat.evadedIds = new Set(
        misses
          .map((e) => e.targetId || e.actor)
          .filter((id) => getUnit(before, id)?.team !== actor.team),
      );
      beat.groundMiss = misses.length > 0 && beat.evadedIds.size === 0;
      const aimed =
        getUnit(before, beat.e.targetId || event.targetId) ||
        before.units.find(
          (u) => u.hp > 0 && u.cell === beat.e.to && u.team !== actor.team,
        );
      const covers=beat.following.filter(e=>e.supportOrder==="defend");
      const substitution=covers.find(e=>e.protected===aimed?.id);
      const target=substitution?getUnit(before,substitution.actor):aimed;
      beat.coverCall=covers.map(e=>getUnit(before,e.actor)?.name+" covers "+getUnit(before,e.protected)?.name).join(" · ");
      if (target && beat.recordedStep) {
        if (beat.recordedStep.landed === false) beat.evadedIds.add(target.id);
        else if (Number.isFinite(beat.recordedStep.damage))
          beat.hits = [
            {
              actor: target.id,
              amount: beat.recordedStep.damage,
              critical: !!beat.recordedStep.critical,
            },
          ];
      }
      const impacted = beat.hits.map((h) => getUnit(before, h.actor));
      for (const id of beat.evadedIds) {
        const u = getUnit(before, id);
        if (u && !impacted.includes(u)) impacted.push(u);
      }
      if (target && !impacted.includes(target)) impacted.unshift(target);
      if (event.type === "guard") {
        const ally = before.units.find((u) => u.cell === event.to);
        if (ally && !impacted.includes(ally)) impacted.push(ally);
      }
      beat.target = impacted[0] || null;
      for (const u of impacted)
        if (!fighters.includes(u) && !defenders.includes(u)) defenders.push(u);
      beat.start = elapsed;
      const first = beat === beats[0],
        multi = event.type === "solo";
      beat.duration =
        event.type === "transform"
          ? 1450
          : event.type === "guard"
            ? 830
            : event.type === "team"
              ? 1820
              : multi
                ? first
                  ? 1030
                  : 840
                : 1300;
      elapsed += beat.duration;
    }
    const titleText = title(event),
      transform = event.type === "transform";
    // Replays from before formChange existed still carry the exact deployment
    // values used by the engine when this actor paid for the transformation.
    let formChange=event.formChange;
    if(!formChange && transform && actor.kit?.transform===titleText){
      const giant=actor.fighterId==="zarbon" && titleText==="Monster Form";
      const sprite=giant?"monsterzarbon":actor.kit.transformSprite||actor.loreForm?.sprite||
        (actor.fighterId==="goku"&&titleText==="Kaio-ken"?"kaioken":actor.fighterId==="goku"&&titleText==="Super Saiyan"?"ssjgoku":actor.sprite);
      const maxHp=actor.maxHp+(actor.loreForm&&actor.lore?actor.loreForm.vitalityHP-actor.lore.vitalityHP:0);
      formChange={fighterId:actor.fighterId,sprite,name:actor.name,form:titleText,hp:Math.min(actor.hp,maxHp),maxHp};
    }
    const storyArt = /father.son kamehameha/i.test(titleText)
      ? "cinematics/fatherson.webp"
      : /burning attack/i.test(titleText)
        ? "cinematics/burningattack.webp"
        : null;
    const models = new Map();
    for (const unit of [...fighters, ...defenders]) {
      const id = event.finalPush&&unit===actor&&event.chargeSprite?event.chargeSprite:unitArt(unit, before),
        baseId =
          transform && unit === actor
            ? unitArt(
                { ...unit, form: null },
                { ...before, form: "Base" },
                null,
              )
            : id;
      let powered = id;
      if ((transform || event.finalPush) && unit === actor)
        powered =
          formChange?.sprite || id;
      const growing=unit.leader && unit.fighterId==="piccolojr" && before.rule==="giant" && transform && unit===actor && /giant form/i.test(titleText);
      const giant=unit.leader && unit.fighterId==="piccolojr" && !!before.giant;
      const model = { unit, id: baseId, powered, images: {}, growing,giant };
      models.set(unit.id, model);
    }
    const shot = {
      before,
      event,
      actor,
      partner,
      defenders,
      beats,
      models,
      title: titleText,
      formChange,
      storyArt,
      total: elapsed + 390,
      impactTime: 0,
      art,
    };
    return shot;
  }
  async function loadArt(shot) {
    const pending = [];
    function assign(dest, id, key, optional) {
      pending.push(
        load(key, shot.art, optional).then((image) => {
          dest[id] = image;
        }),
      );
    }
    assign(shot, "backdrop", locationArt(shot.before), false);
    assign(shot, "special", shot.storyArt, true);
    if(shot.event.wavesEffect==="shuriken"&&shot.event.type==="team"&&shot.before.wavesDirector?.kind==="prison")
      assign(shot,"captiveImage","sprites/kakashi.webp",false);
    for (const m of shot.models.values()) {
      const id = m.id;
      for (const mode of ["idle", "attack", "guard", "charge"]) {
        const suffix = mode === "idle" ? "" : "-" + mode;
        assign(
          m.images,
          mode,
          "sprites/" + id + suffix + ".webp",
          mode !== "idle" && !(mode==="charge" && m.unit===shot.actor && (shot.event.finalPush||shot.event.buuEffect==="final-explosion")),
        );
      }
      const signatures=window.SagaSignatureCinema;
      if(signatures && (m.unit===shot.actor || m.unit===shot.partner)){
        const poses=new Set();
        for(const beat of shot.beats){
          const style=m.unit===shot.actor?beat.style:beat.partnerStyle;
          poses.add(signatures.attackPose(id,style,beat.name,beat.parts?.[m.unit.id]));
          poses.add(signatures.windupPose(id,style));
        }
        for(const pose of poses)if(!["idle","attack","charge","guard"].includes(pose))
          assign(m.images,pose,"sprites/"+id+"-"+pose+".webp",true);
      }
      if (m.powered !== id)
        assign(m.images, "powered", "sprites/" + m.powered + ".webp", false);
      if(m.unit===shot.actor && shot.event.finalPush)
        assign(m.images,"poweredStrike","sprites/"+m.powered+"-attack.webp",false);
      if(m.unit===shot.actor && shot.event.formChange?.fighterId==="ssj3goku")
        assign(m.images,"poweredCharge","sprites/"+m.powered+"-charge.webp",false);
      if(shot.event.type==="transform"&&m.unit===shot.actor&&["futuretrunks","teengohan"].includes(m.unit.fighterId)){
        assign(m.images,"beforeAwakening","sprites/"+m.id+"-awaken.webp",true);
        assign(m.images,"afterAwakening","sprites/"+m.powered+"-awaken.webp",true);
      }
      assign(m.images, "face", "faces/" + id + ".webp", true);
      for (const cel of ["windup", "launch", "follow"])
        assign(m.images, cel, "cels/" + id + "-" + cel + ".webp", true);
    }
    await Promise.all(pending);
  }
  function buildDialog(scene) {
    const dialog = make("dialog", "srw-screen");
    dialog.setAttribute("aria-label", "Battle animation · " + scene.title);
    const canvas = make("canvas", "srw-canvas");
    canvas.setAttribute("aria-hidden", "true");
    const header = make("div", "srw-header"),
      location = make(
        "span",
        "srw-location",
        scene.before.mission?.location || "Battlefield",
      );
    const skip = make("button", "srw-skip", "Skip animation  ›");
    skip.type = "button";
    header.append(location, skip);
    const strip = make(
      "div",
      "srw-portrait" + (scene.actor.team === "enemy" ? " right" : ""),
    );
    const face = make("img", "srw-face");
    face.alt = "";
    const faceArt =
      scene.models.get(scene.actor.id).images.face ||
      scene.models.get(scene.actor.id).images.attack;
    if (faceArt) face.src = faceArt.src;
    strip.append(face, make("b", "srw-pilot", scene.actor.name));
    const bottom = make("div", "srw-bottom"),
      center = make("div", "srw-titlebox");
    const over = make("span", "srw-overline"),
      move = make("strong", "srw-move", scene.title);
    center.append(over, move);
    const bars = new Map();
    function hud(unit) {
      const box = make(
        "div",
        "srw-hud" + (unit?.team === "enemy" ? " foe" : ""),
      );
      if (!unit) {
        box.style.visibility = "hidden";
        return box;
      }
      const hp = make("small", ""),
        meter = make("i", ""),
        fill = make("em", "");
      meter.append(fill);
      const label=make("b","",unit.name);
      box.append(label, hp, meter);
      bars.set(unit.id, { box, hp, fill, label, unit, last: -1, lastMax:-1 });
      return box;
    }
    const other = scene.defenders[0] || scene.partner;
    const own = hud(scene.actor),
      opp = hud(other);
    if (scene.actor.team === "enemy") bottom.append(opp, center, own);
    else bottom.append(own, center, opp);
    const accessible = make(
      "span",
      "srw-accessible",
      scene.event.text || scene.title,
    );
    accessible.setAttribute("role", "status");
    dialog.append(canvas, header, strip, bottom, accessible);
    return { dialog, canvas, strip, skip, bars, over, move, accessible };
  }
  function cover(c, img, w, h, zoom = 1, drift = 0) {
    if (!img) {
      c.fillStyle = "#24384b";
      c.fillRect(0, 0, w, h);
      return;
    }
    const z = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom,
      iw = img.naturalWidth * z,
      ih = img.naturalHeight * z;
    c.drawImage(img, (w - iw) * (0.5 + drift * 0.25), (h - ih) * 0.47, iw, ih);
  }
  function ellipse(c, x, y, rx, ry, color) {
    if (rx <= 0 || ry <= 0) return;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }
  function stroke(c, points, color, width) {
    if (points.length < 2) return;
    c.beginPath();
    c.moveTo(points[0].x, points[0].y);
    for (const pt of points.slice(1)) c.lineTo(pt.x, pt.y);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke();
  }
  function polygon(c, pts, col) {
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) c.lineTo(p.x, p.y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  function orb(c, p, r, col) {
    if (r <= 0) return;
    const grad = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.65);
    grad.addColorStop(0, col + "e8");
    grad.addColorStop(0.36, col + "9a");
    grad.addColorStop(1, col + "00");
    c.fillStyle = grad;
    c.fillRect(p.x - r * 2.7, p.y - r * 2.7, r * 5.4, r * 5.4);
    ellipse(c, p.x, p.y, r, r, col);
    ellipse(c, p.x - r * 0.09, p.y - r * 0.1, r * 0.69, r * 0.69, "#fffbeb");
  }
  function point(a, b, t, arc = 0) {
    return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) - 4 * t * (1 - t) * arc };
  }
  function ribbon(c, a, b, lo, hi, arc, col, width) {
    if (hi <= lo) return;
    const pts = [];
    for (let i = 0; i <= 16; i++)
      pts.push(point(a, b, mix(lo, hi, i / 16), arc));
    stroke(c, pts, col, width);
  }
  function impact(c, p, r, k, color, knockout) {
    if (k <= 0 || k >= 1) return;
    c.save();
    const rise = Math.sin(Math.PI * k);
    c.globalAlpha = rise;
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24 - 0.2,
        v =
          r *
          (i % 2 ? 0.3 : 1) *
          (0.49 + 0.56 * rise) *
          (1 + 0.19 * Math.sin(i * 4.3));
      pts.push({ x: p.x + Math.cos(a) * v, y: p.y + Math.sin(a) * v });
    }
    polygon(c, pts, "#fff0bd");
    orb(c, p, r * 0.22 * rise, color);
    for (let i = 0; i < 18; i++) {
      const a = (i * TAU) / 18 + 0.1,
        rr = r * (0.44 + k * 1.3) * (1 + 0.2 * Math.cos(i * 13)),
        dx = Math.cos(a),
        dy = Math.sin(a);
      stroke(
        c,
        [
          { x: p.x + rr * 0.67 * dx, y: p.y + rr * 0.67 * dy },
          { x: p.x + rr * dx, y: p.y + rr * dy },
        ],
        i % 2 ? color : "#fff5cf",
        Math.max(1, r * 0.038),
      );
    }
    if (knockout) {
      c.strokeStyle = "#fff6d9";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(p.x, p.y, r * (0.6 + k), r * (0.42 + k * 0.64), -0.18, 0, TAU);
      c.stroke();
    }
    c.restore();
  }
  function speedLines(c, w, h, focus, strength, phase, col = "#fff0d8") {
    if (strength <= 0) return;
    c.save();
    for (let i = 0; i < 48; i++) {
      const a = (i * TAU) / 48 + 0.036 * Math.sin(i * 37),
        dx = Math.cos(a),
        dy = Math.sin(a);
      const edge = Math.abs(dx) * w + Math.abs(dy) * h,
        rad = edge * (0.5 + ((i * 0.317 + phase * 0.75) % 1) * 0.4),
        length = edge * (0.07 + 0.12 * ((i * 0.651) % 1));
      c.globalAlpha = (i % 5 ? 0.25 : 0.54) * strength;
      stroke(
        c,
        [
          { x: focus.x + dx * rad, y: focus.y + dy * rad },
          {
            x: focus.x + dx * (rad + length),
            y: focus.y + dy * (rad + length),
          },
        ],
        col,
        i % 5 ? 1.1 : 2.3,
      );
    }
    c.restore();
  }
  function dimensions(cnv) {
    const rect = cnv.getBoundingClientRect(),
      w = Math.max(1, rect.width),
      h = Math.max(1, rect.height),
      dpr = Math.min(1.6, devicePixelRatio || 1);
    const pw = Math.round(w * dpr),
      ph = Math.round(h * dpr);
    if (cnv.width !== pw || cnv.height !== ph) {
      cnv.width = pw;
      cnv.height = ph;
    }
    const c = cnv.getContext("2d", { alpha: false });
    c.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    return {
      c,
      w,
      h,
      size: Math.min(h * 0.51, w * (w / h < 1 ? 0.46 : 0.32)),
      floor: h * (w / h < 1 ? 0.67 : 0.77),
    };
  }
  function viewAt(scene, time, still) {
    const timeIn = Math.max(0, time - 260),
      last = scene.beats.at(-1);
    let idx = scene.beats.findIndex((b) => timeIn < b.start + b.duration);
    if (idx < 0) idx = scene.beats.length - 1;
    if (still) idx = scene.beats.length - 1;
    const beat = scene.beats[idx],
      p = still ? (scene.event.finalPush&&time<220?.23:.71) : clamp((timeIn - beat.start) / beat.duration);
    return {
      beat,
      idx,
      p,
      entrance: still ? 1 : smooth(time / 310),
      out: still
        ? 0
        : span(time, 260 + last.start + last.duration, scene.total),
    };
  }
  function sizeOf(model, base, phase=1) {
    const id = model.id;
    if(model.giant||model.growing)return base*(1+.45*(model.giant?1:smooth(span(phase,.22,.74))));
    return (
      base *
      ({
        greatape: 1.42,
        pilaf: 1.12,
        fullfrieza: 1.06,
        puar: 0.62,
        gohan: 0.85,
        namekgohan: 0.85,
        kidgoku: 0.86,
        kidturtle: 0.87,
        krillin: 0.85,
        namekkrillin: 0.85,
      }[id] || 1)
    );
  }
  function artBox(body) {
    const image = body.image;
    if (!image) return { w: body.height * 0.65, h: body.height };
    const aspect = image.naturalWidth / image.naturalHeight,
      hh = Math.min(body.height, body.widthCap / aspect);
    return { w: hh * aspect, h: hh };
  }
  function hand(body) {
    const a = body.anchor || marks[body.art] || marks[body.unit.fighterId] || [0.82, 0.4],
      box = artBox(body);
    const xx = (a[0] - 0.5) * box.w * body.face,
      yy = (a[1] - 1) * box.h;
    return {
      x: body.x + xx * Math.cos(body.angle) - yy * Math.sin(body.angle),
      y: body.y + xx * Math.sin(body.angle) + yy * Math.cos(body.angle),
    };
  }
  function bodies(scene, v, layout, still) {
    const { beat, p, idx, entrance } = v,
      { size, w, floor } = layout,
      enemyTurn = scene.actor.team === "enemy",
      dir = enemyTurn ? -1 : 1;
    const X = (n) => w * (enemyTurn ? 1 - n : n),
      team = !!scene.partner;
    const opposedFlanks=scene.event.type==="team"&&["crossfire","pincer"].includes(scene.event.formation);
    const targetLane=opposedFlanks?.55:.76;
    const defenders = scene.defenders.map((unit, i) => {
      const model = scene.models.get(unit.id);
      const start = X(i === 0 ? targetLane : targetLane + (i % 2 ? .07 : -.075)),
        y = floor - size * (i === 0 ? 0.01 : i * 0.11);
      const hit = beat.hits.find((h) => h.actor === unit.id),
        ko = beat.kos.includes(unit.id);
      const gone = scene.beats
        .slice(0, idx)
        .some((b) => b.kos.includes(unit.id));
      const power =
        hit && hit.amount > 0 && !still
          ? Math.sin(Math.PI * span(p, 0.6, 0.93)) * (hit.critical ? 1.28 : 1)
          : 0;
      const evaded = beat.evadedIds.has(unit.id);
      const dodge = evaded ? (still ? .62 : Math.sin(Math.PI * span(p, 0.42, 0.9))) : 0;
      const guard =
        !!unit.guard || hit?.amount === 0 || scene.event.type === "guard";
      const fall = ko && !still ? smooth(span(p, 0.67, 0.98)) : 0;
      const x =
          start +
          dir *
            (power * size * 0.13 + dodge * size * 0.31 + fall * size * 0.18),
        yy = y - dodge * size * 0.34 - power * size * 0.06;
      return {
        unit,
        model,
        x,
        y: yy,
        homeX: start,
        homeY: y,
        face: -dir,
        angle: dir * (power * 0.2 + fall * 0.7),
        height: sizeOf(model, size, p) * (i ? 0.88 : 1),
        widthCap: w * 0.43,
        image: (guard ? model.images.guard : null) || model.images.idle,
        art: model.id,
        alpha: gone ? 0 : 1 - fall * 0.88,
        guard,
        hit,
        ko,
        evaded,
        glow: power > 0.8,
      };
    });
    const target =
      defenders.find((d) => d.unit.id === beat.target?.id) || defenders[0];
    const targetX = target?.homeX ?? X(targetLane),
      targetY = target?.homeY ?? floor;
    const actors = [scene.actor, ...(scene.partner ? [scene.partner] : [])].map(
      (unit, i) => {
        const model = scene.models.get(unit.id),
          style = i ? beat.partnerStyle : beat.style;
        const signatures=window.SagaSignatureCinema,part=beat.parts?.[unit.id];
        const fallbackSlot=team&&scene.actor.fighterId>scene.partner.fighterId?1-i:i;
        const slot=part?.slot??fallbackSlot,isLink=scene.event.type==="team";
        const transform = scene.event.type === "transform",
          guard = scene.event.type === "guard";
        const homeX = X(isLink ? (slot ? opposedFlanks?.875:.405 : .165) : i ? .19 : .235),
          homeY = floor - size * (isLink ? (slot ? .075 : .01) : i ? .21 : 0);
        const height = sizeOf(model,size,p)*(isLink?.90:i?.86:1);
        const pincer = slot===1 && opposedFlanks;
        const targetFace = pincer ? -dir : dir,
          reach =
            targetX - targetFace * size * (style==="chain"?.89:style==="pole"?.63:.43);
        const join = isLink && slot ? .085 : 0,
          fly = closeMotion(style) && !guard && !transform;
        const previousClose =
            scene.event.type === "solo" &&
            idx > 0 &&
            closeMotion(scene.beats[idx - 1].style),
          nextClose =
            scene.event.type === "solo" &&
            closeMotion(scene.beats[idx + 1]?.style);
        const inbound = mix(
          previousClose ? 0.73 : 0,
          1,
          smooth(span(p, 0.3 + join, 0.58 + join)),
        );
        const advance = fly
          ? (still ? (isLink ? .94 : .86) : mix(inbound, nextClose ? 0.73 : 0, smooth(span(p, 0.75, 0.98))))
          : 0;
        const arc =
          size *
          (style==="chain"?.085:pincer
            ? 0.35
            : /jump|vault|kick|dive|leap/i.test(beat.name)
              ? 0.45
              : isLink && slot
                ? 0.21
                : idx % 2
                  ? 0.28
                  : 0.17);
        const route = (k) => ({
          x: mix(homeX, reach, k),
          y:
            mix(homeY, targetY + (isLink && slot ? -size * 0.08 : 0), k) -
            Math.sin(k * Math.PI) * arc,
        });
        const pos = route(advance),
          face = Math.sign(targetX - pos.x) || targetFace;
        const ant = still
          ? 0
          : Math.sin(Math.PI * span(p, 0.1, 0.35)) * (1 - advance);
        const x =
          pos.x -
          dir * (1 - entrance) * w * (i ? 0.26 : 0.17) -
          dir * ant * size * 0.065;
        const y = pos.y - (1 - entrance) * size * 0.12 + ant * size * 0.015;
        const finalPush=scene.event.finalPush&&unit===scene.actor;
        const powered = finalPush ? p>=.58 : transform && unit===scene.actor && (still || p >= 0.51);
        const actionPose=signatures?.attackPose(model.id,style,beat.name,part)||"attack";
        const preparePose=signatures?.windupPose(model.id,style)||"charge";
        const pose = guard
          ? "guard"
          : transform
            ? "charge"
            : p < 0.3
              ? preparePose
              : p < 0.87
                ? actionPose
                : "idle";
        const cel =
          guard || transform || !["idle","charge","attack"].includes(pose)
            ? null
            : p < 0.11
              ? null
              : p < 0.39
                ? "windup"
                : p < 0.73
                  ? "launch"
                  : p < 0.94
                    ? "follow"
                    : null;
        const image = scene.event.buuEffect==="final-explosion"&&unit===scene.actor ? model.images.charge||model.images.idle
          : finalPush ? (powered ? model.images.poweredStrike||model.images.powered : model.images.charge||model.images.idle) : powered
          ? (p<.86&&(model.images.afterAwakening||model.images.poweredCharge)) || model.images.powered || model.images.charge || model.images.idle
          : transform&&p>.08&&model.images.beforeAwakening ? model.images.beforeAwakening
          : (cel && model.images[cel]) ||
            model.images[pose] ||
            model.images.idle;
        return {
          unit,
          model,
          homeX,
          homeY,
          x,
          y,
          face,
          style,
          slot,part,
          pose,
          anchor: model.images[pose]===image ?
            (pose===actionPose?(part?.anchor||signatures?.style(style)?.anchor):null) || signatures?.anchor?.(model.id,pose)
            : undefined,
          advance,
          route,
          height,
          widthCap: w * (isLink ? .32 : .45),
          image,
          art: powered ? model.powered : model.id,
          alpha: 1,
          guard,
          angle: still ? 0 : dir * (advance * 0.075 - ant * 0.045),
          powered,
        };
      },
    );
    return {
      actors,
      defenders,
      target,
      dir,
      aim: {
        x: target?.evaded ? targetX : (target?.x ?? targetX),
        y:
          (target?.evaded ? targetY : (target?.y ?? targetY)) -
          (target?.height ?? size) * 0.47,
      },
    };
  }
  function sprite(c, body, x = body.x, y = body.y, alpha = body.alpha) {
    if (!body.image || alpha <= 0) return;
    const box = artBox(body);
    c.save();
    c.translate(x, y);
    c.rotate(body.angle);
    c.scale(body.face, 1);
    c.globalAlpha = alpha;
    if (body.glow) c.filter = "brightness(1.65)";
    c.drawImage(body.image, -box.w / 2, -box.h, box.w, box.h);
    c.restore();
  }
  function dust(c, x, y, size, force, time, color) {
    if (force <= 0) return;
    c.save();
    for (let i = 0; i < 11; i++) {
      const seed = (i * 0.381) % 1,
        k = (seed + time * 0.85) % 1;
      c.globalAlpha = (1 - k) * force * 0.41;
      ellipse(
        c,
        x + (i % 2 ? 1 : -1) * size * k * (0.2 + seed * 0.38),
        y - size * k * (0.04 + 0.11 * seed),
        size * (0.018 + 0.045 * k),
        size * (0.012 + 0.027 * k),
        color,
      );
    }
    c.restore();
  }
  function aura(c, body, time, col, power) {
    const hh = artBox(body).h,
      r = hh * 0.34,
      x = body.x,
      y = body.y;
    c.save();
    c.globalAlpha = 0.18 * power;
    orb(c, { x, y: y - hh * 0.45 }, r * 1.1, col);
    c.globalAlpha = 0.24 * power;
    const spikes = [];
    for (let i = 0; i <= 24; i++) {
      const v = i / 24,
        a = Math.PI + v * Math.PI,
        stretch = (i % 2 ? 0.83 : 1.12) + 0.05 * Math.sin(time * 12 + i);
      spikes.push({
        x: x + Math.cos(a) * r * 1.39 * stretch,
        y: y + Math.sin(a) * hh * 1.13 * stretch,
      });
    }
    spikes.push({ x, y: y + 2 });
    polygon(c, spikes, col);
    c.globalAlpha = 0.88 * power;
    for (let i = 0; i < 16; i++) {
      const k = (i * 0.151 + time * 1.45) % 1,
        side = i % 2 ? 1 : -1;
      const px = x + side * (0.16 + 0.13 * k) * hh,
        py = y - k * hh;
      stroke(
        c,
        [
          { x: px, y: py + hh * 0.032 },
          { x: px + side * 2, y: py },
        ],
        col,
        Math.max(1, hh * 0.006),
      );
    }
    c.restore();
  }
  function slash(c, start, end, phase, size, col, count = 3) {
    const hi = smooth(span(phase, 0.39, 0.66)),
      lo = smooth(span(phase, 0.72, 0.89));
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * size * 0.055,
        a = { x: start.x, y: start.y + off },
        b = { x: end.x, y: end.y + off };
      ribbon(c, a, b, lo, hi, size * (i % 2 ? 0.1 : -0.13), col, size * 0.034);
      ribbon(
        c,
        a,
        b,
        lo,
        hi,
        size * (i % 2 ? 0.1 : -0.13),
        "#fff7d7",
        size * 0.01,
      );
    }
  }
  function weapon(c, actor, aim, p, time, size, still) {
    const style = actor.style,
      col = colors[style] || colors.shot,
      start = hand(actor),
      dir = actor.face;
    const k = still ? 0.66 : p,
      charge = Math.sin(Math.PI * span(k, 0.04, 0.38));
    if (style === "clones") {
      const lanes = /swarm/i.test(actor.unit.kit?.ultimate || "") ? 4 : 3;
      for (let i = 0; i < lanes; i++) {
        const phase = still ? .56 + i * .035 : span(p, .14 + i * .055, .83 + i * .04);
        if (!phase || phase >= 1) continue;
        const lane = i / (lanes - 1) - .5;
        const travel = smooth(span(phase, .14, .68));
        const x = mix(actor.homeX + actor.face * size * (.15 + Math.abs(lane) * .18), aim.x - actor.face * size * (.09 + .12 * (i % 2)), travel);
        const y = mix(actor.homeY + lane * size * .34, aim.y + size * (.44 + lane * .14), travel) - Math.sin(travel * Math.PI) * size * (.1 + .27 * (i % 2));
        const copy = {...actor, height: actor.height * (.65 + .09 * (i % 3)), angle: actor.face * (.07 + .12 * travel), image: actor.model.images.neutral || actor.model.images.attack || actor.image};
        sprite(c, copy, x, y, (.72 + .07 * (i % 3)) * (1 - span(phase, .72, 1)));
      }
      return;
    }
    if (charge > 0 && !closeStyles.has(style))
      orb(c, start, size * (0.012 + charge * 0.052), col);
    if (k < 0.25 || k > 0.9) return;
    const head = smooth(span(k, 0.28, 0.62)),
      tail = smooth(span(k, 0.72, 0.89));
    if (style === "spirit") {
      const top = { x: actor.homeX, y: actor.homeY - size * 1.17 },
        v = smooth(span(k, 0.44, 0.67)),
        orbAt = point(top, aim, v, size * 0.21);
      orb(
        c,
        orbAt,
        size * (0.13 + 0.16 * Math.sin(k * Math.PI)) * (1 - tail),
        col,
      );
      for (let i = 0; i < 11; i++) {
        const a = (i * TAU) / 11 + time * 0.6,
          r = size * (0.32 + ((i * 0.253 + k * 0.9) % 1) * 0.2);
        const dx = Math.cos(a),
          dy = Math.sin(a);
        stroke(
          c,
          [
            { x: orbAt.x + dx * r, y: orbAt.y + dy * r },
            { x: orbAt.x + dx * (r + 4), y: orbAt.y + dy * (r + 4) },
          ],
          "#d8faff",
          size * 0.006,
        );
      }
      return;
    }
    if (style === "rasengan" || style === "lightning") {
      const rr = size * (style === "rasengan" ? 0.068 : 0.049);
      orb(c, start, rr, col);
      if (style === "rasengan") {
        c.save();
        c.translate(start.x, start.y);
        c.rotate(time * 9);
        c.strokeStyle = "#dbffff";
        c.lineWidth = size * 0.008;
        for (let i = 0; i < 4; i++) {
          c.rotate(TAU / 8);
          c.beginPath();
          c.ellipse(0, 0, rr * 1.22, rr * 0.34, 0, 0, TAU);
          c.stroke();
        }
        c.restore();
      } else {
        for (let i = 0; i < 9; i++) {
          const a = (i * TAU) / 9 + time * 6,
            dx = Math.cos(a) * rr,
            dy = Math.sin(a) * rr;
          stroke(
            c,
            [
              start,
              { x: start.x + dx * 1.3, y: start.y + dy * 1.3 },
              {
                x: start.x + dx * 1.65 - dy * 0.4,
                y: start.y + dy * 1.65 + dx * 0.4,
              },
              { x: start.x + dx * 2.7, y: start.y + dy * 2.7 },
            ],
            i % 2 ? "#d7faff" : "#9298ff",
            size * 0.009,
          );
        }
      }
      return;
    }
    if (
      style === "swords" ||
      style === "claw" ||
      style === "kick" ||
      style === "rush"
    ) {
      const end = {
        x: aim.x + dir * size * 0.25,
        y: aim.y - (style === "kick" ? size * 0.23 : 0),
      };
      const from = { x: start.x - dir * size * 0.1, y: start.y + size * 0.15 };
      slash(
        c,
        from,
        end,
        k,
        size,
        col,
        style === "swords" || style === "claw" ? 3 : 1,
      );
      return;
    }
    if(style==="rubber"){
      const reach=still?.92:smooth(span(k,.26,.61))*(1-smooth(span(k,.71,.90)));
      if(reach<=0)return;
      const curve=size*.115,width=size*.057;
      const end=point(start,aim,reach,curve);
      ribbon(c,start,aim,0,reach,curve,"#985c4c",width*1.35);
      ribbon(c,start,aim,0,reach,curve,"#e9a780",width);
      ellipse(c,end.x,end.y,width*.85,width*.60,"#915546");
      ellipse(c,end.x-dir*1.1,end.y-.5,width*.72,width*.5,"#f1bf99");
      return;
    }
    const arc =
      style === "capsule"
        ? size * 0.56
        : style === "disc"
          ? size * 0.19
          : style === "flame"
            ? size * 0.15
            : 0;
    const front = point(start, aim, head, arc);
    if (style === "pole") {
      const width = size * .022;
      ribbon(
        c,
        start,
        aim,
        tail,
        head,
        0,
        "#883e42",
        width * 1.4,
      );
      ribbon(
        c,
        start,
        aim,
        tail,
        head,
        0,
        "#f29465",
        width,
      );
      return;
    }
    if (style === "disc") {
      const disk = point(start, aim, smooth(span(k, 0.3, 0.66)), arc);
      c.save();
      c.translate(disk.x, disk.y);
      c.rotate(-0.17 * dir + Math.sin(time * 22) * 0.06);
      ellipse(c, 0, 0, size * 0.13, size * 0.033, "#fada59");
      ellipse(c, 0, 0, size * 0.105, size * 0.017, "#fffbd0");
      c.restore();
      return;
    }
    if (style === "capsule" || style === "shot" || style === "flame") {
      ribbon(
        c,
        start,
        aim,
        Math.max(tail, head - 0.24),
        head,
        arc,
        col,
        size * 0.041,
      );
      if (style === "capsule") {
        c.save();
        c.translate(front.x, front.y);
        c.rotate(time * 12);
        c.fillStyle = "#f9efd6";
        c.fillRect(-size * 0.048, -size * 0.022, size * 0.096, size * 0.044);
        c.fillStyle = "#378f93";
        c.fillRect(-size * 0.006, -size * 0.022, size * 0.03, size * 0.044);
        c.restore();
      } else
        orb(
          c,
          front,
          size * (style === "flame" ? 0.115 : 0.075) * (1 - tail),
          col,
        );
      return;
    }
    const power = Math.sin(Math.PI * span(k, 0.23, 0.9)),
      wide = size * (style === "spiral" ? 0.033 : 0.116) * power;
    const dx = aim.x - start.x,
      dy = aim.y - start.y,
      len = Math.hypot(dx, dy) || 1,
      nx = -dy / len,
      ny = dx / len;
    c.save();
    const center = point(start, aim, (tail + head) * 0.5),
      glow = c.createLinearGradient(
        center.x - nx * wide * 1.7,
        center.y - ny * wide * 1.7,
        center.x + nx * wide * 1.7,
        center.y + ny * wide * 1.7,
      );
    glow.addColorStop(0, col + "00");
    glow.addColorStop(0.31, col + "40");
    glow.addColorStop(0.5, col + "ad");
    glow.addColorStop(0.69, col + "40");
    glow.addColorStop(1, col + "00");
    ribbon(c, start, aim, tail, head, 0, glow, wide * 3.4);
    // The plasma envelope widens away from the caster. Traveling edge
    // filaments break the silhouette without obscuring the bright core.
    function envelope(width, tone, ripple) {
      const a = [],
        b = [];
      for (let i = 0; i <= 30; i++) {
        const q = i / 30,
          v = mix(tail, head, q),
          z = point(start, aim, v),
          wave =
            1 +
            ripple * Math.sin(v * 56 - time * 33) +
            ripple * 0.54 * Math.sin(v * 101 + time * 19);
        const radius = width * (0.21 + 0.36 * q) * wave;
        a.push({ x: z.x + nx * radius, y: z.y + ny * radius });
        b.push({ x: z.x - nx * radius, y: z.y - ny * radius });
      }
      polygon(c, [...a, ...b.reverse()], tone);
    }
    envelope(wide * 1.74, col, 0.15);
    envelope(
      wide,
      style === "galick" ? "#ffc6fd" : style === "kame" ? "#a4f7ff" : "#ffe99a",
      0.12,
    );
    envelope(wide * 0.62, "#fffdec", 0.08);
    for (let i = 0; i < 7; i++) {
      const a = tail + (head - tail) * ((i * 0.173 + time * 1.62) % 1),
        b = Math.min(head, a + (head - tail) * 0.16);
      const side = i % 2 ? 1 : -1,
        off = wide * (0.32 + 0.1 * Math.sin(time * 19 + i)) * side;
      const x = point(start, aim, a),
        y = point(start, aim, b);
      stroke(
        c,
        [
          { x: x.x + nx * off, y: x.y + ny * off },
          { x: y.x + nx * off * 0.82, y: y.y + ny * off * 0.82 },
        ],
        "#f0fbffae",
        Math.max(1, wide * 0.047),
      );
    }
    if (style === "spiral" || style === "galick") {
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const t = mix(tail, head, i / 48),
          base = point(start, aim, t),
          off =
            Math.sin((t * len) / (size * 0.064) + time * 16) *
            (style === "spiral" ? size * 0.041 : wide * 0.66);
        pts.push({ x: base.x + nx * off, y: base.y + ny * off });
      }
      stroke(c, pts, style === "spiral" ? "#d8a5ff" : "#ff8bbb", size * 0.016);
    }
    orb(c, front, Math.max(1, wide * 0.76), col);
    c.restore();
  }
  function shield(c, body, strength, size) {
    if (strength <= 0) return;
    const x = body.x + body.face * size * 0.21,
      y = body.y - size * 0.41;
    c.save();
    c.globalAlpha = strength;
    const pts = [
      [-0.05, -0.34],
      [0.12, -0.22],
      [0.14, 0.08],
      [0.02, 0.27],
      [-0.12, 0.08],
      [-0.13, -0.19],
    ].map(([a, b]) => ({ x: x + body.face * a * size, y: y + b * size }));
    polygon(c, pts, "rgba(109,225,225,.24)");
    stroke(c, [...pts, pts[0]], "#a0f7ed", size * 0.012);
    c.strokeStyle = "#eaffed";
    c.lineWidth = size * 0.005;
    c.beginPath();
    c.ellipse(x, y, size * 0.14, size * 0.28, -body.face * 0.14, 0, TAU);
    c.stroke();
    c.restore();
  }
  function caption(c, text, x, y, size, col) {
    c.save();
    c.font = "italic 800 " + Math.round(size) + "px BarlowC, Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = Math.max(2, size * 0.095);
    c.strokeStyle = "#20202b";
    c.strokeText(text, x, y);
    c.fillStyle = col;
    c.fillText(text, x, y);
    c.restore();
  }
  function visibleDamage(scene, who, v) {
    let damage = 0;
    for (let n = 0; n <= v.idx; n++) {
      if (n === v.idx && v.p < 0.62) break;
      for (const hit of scene.beats[n].hits)
        if (hit.actor === who) damage += hit.amount;
    }
    return damage;
  }
  function paint(scene, dom, ms, still) {
    const d = dimensions(dom.canvas),
      { c, w, h, size, floor } = d,
      v = viewAt(scene, ms, still),
      { beat, p, idx } = v;
    const t = still ? 1.3 : ms / 1000,
      b = bodies(scene, v, d, still);
    const signatures=window.SagaSignatureCinema;
    const frame=signatures&&{c,w,h,size,floor,still,t,p,beat,scene,...b,
      connected:beat.hits.some(hit=>hit.amount>0),g:{ellipse,polygon,stroke,sprite,hand,ribbon}};
    if(signatures)for(const a of b.actors)signatures.pose(frame,a);
    const basic =
        scene.event.type !== "transform" && scene.event.type !== "guard",
      col = signatures?.style(beat.style)?.color || colors[beat.style] || "#a5dbff";
    const charge = still ? 0.18 : Math.sin(Math.PI * span(p, 0.03, 0.39)),
      hit = basic && !beat.e.nonDamaging && beat.hits.some(h=>h.amount>0) ? Math.sin(Math.PI * span(p, 0.6, 0.84)) : 0;
    const push = still ? 0 : charge * 0.05 + hit * 0.042;
    cover(c, scene.backdrop, w, h, 1.07 + push, b.dir * (p - 0.43) * 0.6);
    const shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "rgba(13,16,33,.24)");
    shade.addColorStop(0.52, "rgba(18,21,39,.12)");
    shade.addColorStop(1, "rgba(20,16,32,.51)");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    if (!still) {
      for (let i = 0; i < 16; i++) {
        const x = ((i * 0.1733 + t * 0.028) % 1) * w,
          y = h * (0.29 + ((i * 0.331) % 1) * 0.48) + Math.sin(t + i * 2) * 2;
        ellipse(
          c,
          x,
          y,
          Math.max(1, size * 0.004),
          Math.max(0.6, size * 0.002),
          i % 2 ? "#fff1c16e" : "#d2d2cd74",
        );
      }
    }
    // A story illustration can cut in briefly while the fighters gather energy.
    // The strike itself always returns to the animated scene.
    if (scene.special && !still && p > 0.07 && p < 0.39) {
      c.save();
      c.globalAlpha = Math.sin(Math.PI * span(p, 0.07, 0.39)) * 0.86;
      cover(c, scene.special, w, h, 1.02 + 0.08 * p, 0);
      c.restore();
    }
    const dark = charge * 0.23 + (beat.style === "spirit" ? 0.11 : 0);
    c.fillStyle = "rgba(17,18,39," + dark + ")";
    c.fillRect(0, 0, w, h);
    const cameraX = mix(b.actors[0].x, b.aim.x, smooth(span(p, 0.26, 0.68)));
    c.save();
    const shake = still ? 0 : hit * size * 0.009;
    c.translate(
      w * 0.5 + shake * Math.sin(t * 76),
      h * 0.56 + shake * Math.cos(t * 69),
    );
    c.scale(1 + push, 1 + push);
    c.translate(-w * 0.5 - (cameraX - w * 0.5) * push * 0.63, -h * 0.56);
    if (basic)
      speedLines(
        c,
        w,
        h,
        b.aim,
        still ? 0 : Math.sin(Math.PI * span(p, 0.27, 0.83)) * 0.84,
        p,
        col,
      );
    signatures?.behind(frame);
    for (const body of [...b.defenders, ...b.actors]) {
      if (body.alpha <= 0) continue;
      const floorY = body.homeY ?? floor,
        sz = artBox(body);
      ellipse(
        c,
        body.x + size * 0.018,
        floorY + 2,
        Math.min(size * 0.23, sz.w * 0.43),
        size * 0.038,
        "rgba(18,20,29," + 0.37 * body.alpha + ")",
      );
      if (!still && body.advance) {
        dust(
          c,
          body.homeX,
          floorY,
          size,
          Math.sin(p * Math.PI) * 0.9,
          t,
          "#e8cfaf",
        );
      }
    }
    for (const a of b.actors) {
      if (scene.event.type === "transform" && !signatures?.style(a.style)) {
        const gold = /saiyan|gold|awaken/i.test(scene.title),
          tone = gold ? "#ffdc68" : "#ff725c";
        aura(c, a, t, tone, still ? 0.72 : 0.4 + 0.6 * Math.sin(Math.PI * p));
        if (!still && p > 0.31 && p < 0.76) {
          const q = span(p, 0.31, 0.76);
          c.save();
          c.globalAlpha = (1 - q) * 0.76;
          c.strokeStyle = tone;
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(
            a.x,
            a.y,
            size * (0.22 + q * 0.63),
            size * (0.04 + q * 0.19),
            0,
            0,
            TAU,
          );
          c.stroke();
          c.restore();
        }
      } else if (charge > 0.06 && basic && !signatures?.style(a.style))
        aura(c, a, t, colors[a.style] || col, charge * 0.58);
      if (!still && a.advance > 0.03 && p < 0.73) {
        const n = a.style === "rasengan" ? 4 : 3;
        for (let i = n; i >= 1; i--) {
          const k = a.advance - i * 0.125;
          if (k < 0) continue;
          const ghost = a.route(k);
          sprite(
            c,
            a,
            ghost.x,
            ghost.y,
            (1 - i / (n + 1)) * (a.style === "rasengan" ? 0.45 : 0.27),
          );
        }
      }
    }
    const ordered = [...b.defenders, ...b.actors].sort((a,z)=>(a.depth??a.y)-(z.depth??z.y));
    for (const body of ordered) sprite(c, body);
    for(const a of b.actors){
      const signature=signatures?.style(a.style);
      if(signature)signature.draw(frame,a);
      else if(basic)weapon(c,a,b.aim,p,t,size,still);
    }
    signatures?.shattered(frame);
    if (basic) {
      for (const target of b.defenders) {
        if (target.evaded && p >= 0.55 && p <= 0.97) {
          caption(
            c,
            "EVADE",
            clamp(target.x, w * 0.12, w * 0.88),
            Math.max(h * 0.15, target.y - target.height * 0.94),
            size * 0.14,
            "#aef5e7",
          );
        }
        if (!target.hit || target.alpha <= 0) continue;
        const k = span(p, 0.6, 0.94),
          amount = target.hit.amount;
        const at = { x: target.x, y: target.y - target.height * 0.46 };
        if (target.guard && p > 0.37 && p < 0.88)
          shield(
            c,
            target,
            still ? 0.85 : Math.sin(Math.PI * span(p, 0.37, 0.88)),
            target.height,
          );
        if (amount > 0)
          impact(
            c,
            at,
            size * (target.ko || target.hit.critical ? 0.4 : 0.27),
            k,
            target.hit.critical ? "#ffd36d" : col,
            target.ko,
          );
        if (p >= 0.62) {
          const rise = still ? 0 : smooth(span(p, 0.62, 0.86)) * size * 0.15;
          const word =
            target.ko && (still || p > 0.77)
              ? "K.O."
              : amount
                ? (target.guard ? "GUARD  " : "") + "−" + amount
                : "BLOCKED";
          caption(
            c,
            word,
            clamp(target.x, w * 0.1, w * 0.9),
            Math.max(h * 0.16, target.y - target.height * 0.9 - rise),
            size * (target.ko ? 0.21 : 0.15),
            target.ko ? "#ffcf8c" : "#fff2b1",
          );
          if (target.hit.critical)
            caption(
              c,
              "CRITICAL",
              clamp(target.x, w * 0.12, w * 0.88),
              Math.max(h * 0.12, target.y - target.height * 1.04 - rise),
              size * 0.095,
              "#ffbc63",
            );
        }
      }
      if (beat.groundMiss && p > 0.58)
        caption(
          c,
          "MISS",
          b.aim.x,
          b.aim.y - size * 0.35,
          size * 0.15,
          "#d7eee6",
        );
    } else if (scene.event.type === "guard") {
      const guarded =
        b.defenders.find((f) => f.unit.cell === scene.event.to) || b.actors[0];
      shield(c, guarded, 0.65 + Math.sin(p * Math.PI) * 0.3, guarded.height);
    }
    c.restore();
    if (!still && v.out) {
      c.fillStyle = "rgba(14,16,28," + v.out * 0.55 + ")";
      c.fillRect(0, 0, w, h);
    }
    // All HUD changes are projections of resolved events and remain local.
    for (const [id, bar] of dom.bars) {
      const changed=id===scene.actor.id&&((scene.event.type==="transform"&&(still||v.p>=.51))||(scene.event.finalPush&&v.p>=.58))?scene.formChange:null;
      if(scene.event.formChange?.partnerId===id&&(still||v.p>=.51))bar.box.style.visibility="hidden";
      const max=changed?.maxHp??bar.unit.maxHp;
      const hp = Math.max(0, (changed?.hp??bar.unit.hp) - visibleDamage(scene, id, v));
      if(changed)bar.label.textContent=changed.name;
      if (hp !== bar.last || max !== bar.lastMax) {
        bar.hp.textContent = hp + " / " + max + " HP";
        bar.fill.style.width = (100 * hp) / max + "%";
        bar.last = hp;
        bar.lastMax = max;
      }
    }
    const name = scene.event.type === "solo" ? beat.name : scene.title;
    const category =
      scene.event.type === "team"
        ? scene.actor.name + " × " + scene.partner?.name
        : scene.event.type === "solo"
          ? scene.title + " · " + (idx + 1) + " / " + scene.beats.length
          : scene.event.type === "transform"
            ? "Transformation"
            : scene.event.type === "guard"
              ? "Defensive technique"
              : scene.actor.name;
    if (dom.move.textContent !== name) dom.move.textContent = name;
    const call=scene.event.supportOrder==="attack"?"Support Attack":beat.coverCall||category;
    if (dom.over.textContent !== call) dom.over.textContent = call;
    const band = still
      ? 0
      : idx === 0
        ? Math.min(smooth(span(p, 0, 0.1)), 1 - smooth(span(p, 0.28, 0.4))) *
          v.entrance
        : 0;
    dom.strip.style.opacity = String(band);
    dom.strip.style.transform =
      "translateX(" +
      (1 - band) * (scene.actor.team === "enemy" ? 112 : -112) +
      "%)";
    return { v, t, beat };
  }
  function supports(event) {
    return !!event && kinds.has(event.type);
  }
  function cancel() {
    active?.finish(true);
  }
  function play({
    before,
    event,
    hits = [],
    art = (path) => "art/" + path,
    fast = false,
    onSound,
  } = {}) {
    cancel();
    if (fast || !before?.units || !supports(event))
      return Promise.resolve({ played: false, skipped: !!fast });
    const scene = prepare(before, event, hits, art);
    if (!scene) return Promise.resolve({ played: false, skipped: false });
    const still =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false;
    return new Promise((resolve) => {
      let dom = null,
        frame = 0,
        opened = false,
        done = false,
        timeout = 0,
        lastBeat = -1,
        didImpact = false,
        didFire = false;
      const previous = document.activeElement;
      function hidden() {
        if (document.hidden) finish(true);
      }
      function key(e) {
        if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
          e.preventDefault();
          finish(true);
        }
      }
      function finish(skipped) {
        if (done) return;
        done = true;
        clearTimeout(timeout);
        cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange", hidden);
        document.removeEventListener("keydown", key, true);
        if (dom) {
          if (dom.dialog.open) dom.dialog.close();
          dom.dialog.remove();
        }
        if (active?.finish === finish) active = null;
        if (
          opened &&
          previous?.isConnected &&
          typeof previous.focus === "function"
        )
          previous.focus({ preventScroll: true });
        resolve({ played: opened, skipped });
      }
      active = { finish };
      function sound(id) {
        try {
          onSound?.(id);
        } catch {
          /* Audio failure cannot stall combat. */
        }
      }
      const ready = loadArt(scene);
      // Local assets normally resolve immediately. An unavailable image must
      // never hold an engine turn, even if the browser leaves a request pending.
      Promise.race([
        ready,
        new Promise((res) => {
          timeout = setTimeout(res, 1200);
        }),
      ])
        .then(() => {
          if (done) return;
          clearTimeout(timeout);
          if (!scene.models.get(scene.actor.id).images.idle) {
            finish(false);
            return;
          }
          dom = buildDialog(scene);
          document.body.append(dom.dialog);
          opened = true;
          dom.skip.addEventListener("click", () => finish(true));
          dom.dialog.addEventListener("cancel", (e) => {
            e.preventDefault();
            finish(true);
          });
          document.addEventListener("keydown", key, true);
          document.addEventListener("visibilitychange", hidden);
          if (typeof dom.dialog.showModal === "function")
            dom.dialog.showModal();
          else dom.dialog.setAttribute("open", "");
          const started = performance.now(),
            duration = still ? 500 : scene.total;
          function render(now) {
            if (done) return;
            try {
              const elapsed = Math.max(0, now - started),
                f = paint(scene, dom, elapsed, still),
                { idx, p } = f.v;
              if (idx !== lastBeat) {
                lastBeat = idx;
                didImpact = false;
                didFire = false;
                if (!still)
                  sound(scene.event.type === "team" ? "team" : "charge");
              }
              if (p >= 0.29 && !didFire) {
                didFire = true;
                sound(
                  scene.event.type === "transform"
                    ? "transform"
                    : f.beat.e.type,
                );
              }
              if (p >= 0.62 && !didImpact) {
                didImpact = true;
                const reactions = f.beat.following
                  .filter((e) => ["hit", "ko", "miss"].includes(e.type))
                  .map((e) => e.text)
                  .filter(Boolean);
                if (reactions.length)
                  dom.accessible.textContent =
                    f.beat.name + ". " + reactions.join(" ");
                if (f.beat.hits.length)
                  sound(
                    f.beat.hits.every((h) => h.amount === 0) ? "guard" : "hit",
                  );
              }
              if (elapsed >= duration) {
                finish(false);
                return;
              }
              frame = requestAnimationFrame(render);
            } catch {
              finish(true);
            }
          }
          render(started);
        })
        .catch(() => finish(true));
    });
  }
  window.SagaBattleScene = { play, cancel, supports };
})();
