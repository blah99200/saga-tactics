/* Presentation-only library. An exact fighter incarnation + technique binding
   selects a drawing. Series packs can register separate names for the same
   artist. No fighter kit or combat state is changed. */
window.SagaSignatureCinema = (() => {
  const bindings = new Map(),
    styles = new Map(),
    teams = new Map(),
    packs = new Set();
  const key = (fighter, name) =>
    fighter + "\u0000" + String(name).trim().toLowerCase();
  function register(pack) {
    if (!pack?.id || packs.has(pack.id) || !Array.isArray(pack.bindings))
      return false;
    const additions = Object.entries(pack.styles || {}),
      known = new Set([...styles.keys(), ...additions.map(([id]) => id)]);
    if (
      additions.some(
        ([id, style]) =>
          styles.has(id) || !style || typeof style.draw !== "function",
      )
    )
      return false;
    const pending = new Map();
    for (const row of pack.bindings) {
      if (
        !known.has(row.style) ||
        !row.fighters?.length ||
        !row.techniques?.length
      )
        return false;
      for (const id of row.fighters)
        for (const name of row.techniques) {
          const ref = key(id, name);
          if (bindings.has(ref) || pending.has(ref)) return false;
          pending.set(ref, row.style);
        }
    }
    const teamParts = new Map();
    for (const team of pack.teams || []) {
      const name = String(team.name || "").trim().toLowerCase();
      if (!name || teams.has(name) || teamParts.has(name) || team.parts?.length !== 2)
        return false;
      const cast = new Map();
      for (const [slot, part] of team.parts.entries()) {
        if (!part.fighter || !part.style || cast.has(part.fighter)) return false;
        const anchor = part.anchor;
        if (anchor && (!Array.isArray(anchor) || anchor.length !== 2 ||
          !anchor.every(value => Number.isFinite(value) && value >= 0 && value <= 1))) return false;
        cast.set(part.fighter, Object.freeze({...part, slot, anchor:anchor && Object.freeze([...anchor])}));
      }
      teamParts.set(name,cast);
    }
    packs.add(pack.id);
    for (const [id, style] of additions)
      styles.set(id, Object.freeze({ ...style }));
    for (const [ref, style] of pending) bindings.set(ref, style);
    for (const [name, cast] of teamParts) teams.set(name,cast);
    return true;
  }
  const resolve = (fighter, technique) =>
    bindings.get(key(fighter, technique)) || null;
  const style = (id) => styles.get(id);
  const indexed = key => !!window.SAGA_ASSETS?.[key] || window.SAGA_ASSET_INDEX?.has?.(key) || window.SAGA_SPRITE_FRAMES?.includes(key);
  function castArt(s, u, form=u.form) {
    const id=u.fighterId || u.id, base=u.sprite || id;
    if(base==="namekfrog")return base;
    if(s.tailCut && (id==="greatape"||base==="greatape"))return "vegeta";
    const recordedForm = form && window.SagaLore?.formSprite?.(form===u.form?u:{...u,form});
    if(recordedForm)return recordedForm;
    if(id==="zarbon" && form==="Monster Form")return "monsterzarbon";
    if(form && u.kit?.transformSprite)return u.kit.transformSprite;
    if(form==="Kaio-ken" && id==="goku")return "kaioken";
    if(form==="Super Saiyan" && id==="goku")return "ssjgoku";
    if(!form && !s.exhibition && s.chapter===35 && id==="goku" && indexed("sprites/namekawakeninggoku.webp"))return "namekawakeninggoku";
    const namedWing=window.SagaLore?.wingSprite?.(u);
    if(namedWing)return namedWing;
    if(u.lore?.known && u.lore.sprite)return u.lore.sprite;
    if(!s.exhibition && id==="goku" && base==="goku"){
      if(Number.isInteger(s.chapter))return s.chapter<3?"kidgoku":s.chapter<17?"kidturtle":"goku";
      if(s.base<4)return s.base===0?"kidgoku":"kidturtle";
    }
    if(!s.exhibition && s.mission?.arcIndex>=6 && s.mission.arcIndex<=8 && ["gohan","krillin"].includes(base))
      return "namek"+base;
    return base;
  }
  function teamPart(name, unit, formation) {
    const id=unit.fighterId || unit.id;
    const declared=teams.get(String(name||"").toLowerCase())?.get(id);
    if(declared){
      // The adult stopped carrying his childhood staff when he entered the 23rd tournament.
      if(name==="Capsule Slingshot" && id==="goku" && !/pole/i.test(unit.kit?.strike||""))
        return {...declared,style:"rush",map:"palm",pose:"idle"};
      return declared;
    }
    const kit=unit.kit||{};
    if(id==="dende"||unit.lore?.traits?.includes("support-only"))return {style:"escort",map:"ward",pose:"guard"};
    const slot=formation==="pincer"?"strike":formation==="crossfire"?"beam":kit.ranged||kit.medic?"blast":"strike";
    return {technique:kit[slot]||"",weapon:slot};
  }
  function attackPose(art, styleId, technique, part) {
    if(part?.pose)return part.pose;
    const published=style(styleId);
    if(published?.pose || published?.framePose)return published.pose||published.framePose;
    if(styleId==="hold" && ["goku","kaioken","ssjgoku"].includes(art))return "grapple";
    if(styleId==="pole" && art==="kidturtle")return "pole";
    if(styleId==="spiral" && ["piccolo","kamiccolo"].includes(art))return "pierce";
    if(styleId==="masenko" && ["gohan","namekgohan"].includes(art))return "masenko";
    if(styleId==="solar-flare" && ["krillin","namekkrillin"].includes(art))return "flash";
    if(art==="ssj2awakened" && /kamehameha/i.test(technique||""))return "beam";
    if(["futuretrunks","ssjtrunks"].includes(art) && /burning attack|finish buster/i.test(technique||""))return "beam";
    if(art==="zoro" && ["swords","oni-giri"].includes(styleId))return styleId==="oni-giri"?"crosscut":"attack";
    if(art==="luffy" && styleId==="rubber")return "windup";
    if((art==="naruto"&&["clones","rasengan"].includes(styleId)) || (art==="sasuke"&&styleId==="lightning"))return "neutral";
    return "attack";
  }
  function windupPose(art,styleId){
    if(styleId==="spiral"&&["piccolo","kamiccolo"].includes(art))return "cannoncharge";
    if(art==="ssj2awakened"&&styleId==="kame")return "beamcharge";
    if(styleId==="hold"||styleId==="clones"||styleId==="rubber")return "idle";
    return "charge";
  }
  // Normalized emission points on the right-facing, tightly cropped cel.
  // A custom guest can instead declare its own anchor on a style or team part.
  const anchors={
    "goku-grapple":[.86,.41],"kaioken-grapple":[.86,.41],"ssjgoku-grapple":[.89,.41],
    "piccolo-pierce":[.97,.20],"kamiccolo-pierce":[.97,.18],
    "piccolo-cannoncharge":[.76,.15],"kamiccolo-cannoncharge":[.58,.16],
    "kidturtle-pole":[.98,.71],"gohan-masenko":[.82,.13],"namekgohan-masenko":[.80,.13],
    "ssj2awakened-beam":[.94,.36],"ssj2awakened-beamcharge":[.15,.55],
    "futuretrunks-beam":[.85,.32],"ssjtrunks-beam":[.85,.32],
    "zoro-crosscut":[.74,.31],"luffy-windup":[.77,.42],"naruto-neutral":[.29,.45],"sasuke-neutral":[.94,.24],
    "krillin-flash":[.59,.18],"namekkrillin-flash":[.65,.18],"android18-volley":[.96,.24],
    "geninsasuke-throw":[.94,.28],"tien-attack":[.74,.20],"futuretrunks-attack":[.97,.35],"ssjtrunks-attack":[.97,.35]
  };
  const anchor=(art,pose)=>anchors[art+"-"+pose];
  const mapStyles={
    kame:"kame",gold:"burst",masenko:"masenko",spiral:"spiral",disc:"disc",galick:"burst",rubber:"stretch",
    swords:"swords",pole:"pole",rush:"palm",clones:"clone",lightning:"chidori",flame:"flame","tri-beam":"tri-beam",
    "oni-giri":"swords","water-dragon":"water","ice-mirrors":"ice",senbon:"senbon",windmill:"windmill","hidden-man":"hidden"
  };
  function mapPart(unit,event,part){
    const name=part?.technique || event.technique || String(event.text||"").match(/\buses (.+?)[!.]?$/i)?.[1] || "";
    let tag=part?.style||resolve(unit.fighterId||unit.id,name);
    if(!tag){
      if(/shadow clone/i.test(name)&&["naruto","geninnaruto"].includes(unit.fighterId))tag="clones";
      else if(/kamehameha/i.test(name))tag="kame";
      else if(/special beam|demon cannon/i.test(name))tag="spiral";
      else if(/masenko/i.test(name))tag="masenko";
      else if(/gum.gum/i.test(name))tag="rubber";
      else if(/power pole|pole vault/i.test(name))tag="pole";
      else if(/burning attack|finish buster/i.test(name))tag="gold";
      else if(/chidori|lightning blade/i.test(name))tag="lightning";
      else if(/rasengan/i.test(name) && unit.fighterId==="naruto")tag="rasengan";
      else if(part)tag=part.weapon==="strike"?"rush":"beam";
    }
    const published=style(tag);
    return {tag,name,map:part?.map||published?.map||mapStyles[tag]||
      (part ? part.weapon==="strike"?"palm":"burst" : ""),anchor:part?.anchor||published?.anchor};
  }
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (n) => n * n * (3 - 2 * n),
    lerp = (a, b, t) => a + (b - a) * t,
    TAU = Math.PI * 2;
  const P = (x, y) => ({ x, y });
  function smoke(f, x, y, r, k, ink = "#e8e1cc") {
    if (k <= 0 || k >= 1) return;
    const { c, g } = f;
    c.save();
    c.globalAlpha = (1 - k) * 0.83;
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8,
        scale = (0.22 + (0.16 * ((i * 5) % 7)) / 7) * r * (1 + 0.8 * k);
      g.ellipse(
        c,
        x + Math.cos(a) * r * k,
        y + Math.sin(a) * r * k * 0.55 - k * r * 0.15,
        scale,
        scale * 0.72,
        ink,
      );
    }
    c.restore();
  }
  function blade(f, x, y, r, turn, shadow) {
    const { c, g } = f;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    for (let i = 0; i < 4; i++) {
      g.polygon(
        c,
        [
          P(-r * 0.13, -r * 0.12),
          P(r * 0.19, -r * 0.77),
          P(r * 0.68, -r),
          P(r * 0.38, -r * 0.24),
          P(r * 0.18, r * 0.12),
        ],
        shadow ? "#637488" : "#e1ecf4",
      );
      g.stroke(
        c,
        [
          P(r * 0.19, -r * 0.74),
          P(r * 0.63, -r * 0.94),
          P(r * 0.34, -r * 0.27),
        ],
        shadow ? "#a5b8c8" : "#f8fdff",
        Math.max(1, r * 0.065),
      );
      c.rotate(Math.PI / 2);
    }
    g.ellipse(c, 0, 0, r * 0.19, r * 0.19, "#394252");
    g.ellipse(c, 0, 0, r * 0.09, r * 0.09, "#a4acb2");
    c.restore();
  }
  function windmill(f, a) {
    const { g, p, still, size, aim } = f;
    const src = g.hand(a),
      dir = a.face,
      hidden = f.actors.find((b) => b.style === "hidden-man");
    for (let i = 0; i < 2; i++) {
      const k = still
        ? 0.69 - i * 0.24
        : span(p, 0.19 + i * 0.12, 0.69 + i * 0.12);
      if (!k || k >= 1) continue;
      const x = lerp(src.x, aim.x + dir * size * (0.42 + i * 0.11), k);
      const y =
        lerp(src.y, aim.y + size * (i ? 0.12 : -0.075), k) -
        Math.sin(k * Math.PI) * size * (i ? 0.095 : 0.23);
      blade(f, x, y, size * (i ? 0.086 : 0.102), k * 9 + i * 0.4, !!i);
    }
    if (hidden && !still && p >= 0.72) {
      const release = span(p, 0.72, 0.98);
      const x = aim.x + dir * size * 0.41,
        y = aim.y + size * 0.25 - release * size * 0.12;
      smoke(f, x, y - size * 0.21, size * 0.25, span(release, 0, 0.65));
      g.sprite(
        f.c,
        {
          ...hidden,
          height: size * 0.72,
          face: -dir,
          angle: -dir * 0.12,
          image: hidden.model.images.attack || hidden.image,
        },
        x,
        y,
        Math.sin(release * Math.PI),
      );
    }
  }
  function conceal(f, a) {
    const { g, p, size, still, actors } = f;
    if (a !== actors[0]) return;
    const point = g.hand(a),
      k = still ? 0.6 : span(p, 0.17, 0.8);
    smoke(f, a.x, a.y - size * 0.43, size * 0.38, k);
    if (k > 0.35)
      blade(
        f,
        point.x + a.face * size * 0.03,
        point.y,
        size * 0.15,
        still ? 0.7 : k * 5,
        false,
      );
  }
  function crystal(f, x, y, r, skew, actor, alpha) {
    const { c, g } = f;
    c.save();
    c.translate(x, y);
    c.transform(1, 0, skew, 1, 0, 0);
    const shape = [
      P(-r * 0.29, 0),
      P(-r * 0.34, -r * 0.78),
      P(-r * 0.08, -r * 1.02),
      P(r * 0.34, -r * 0.91),
      P(r * 0.28, -r * 0.09),
      P(r * 0.11, r * 0.035),
    ];
    const grad = c.createLinearGradient(-r * 0.32, -r, r * 0.28, -r * 0.05);
    grad.addColorStop(0, "#ecfdffbb");
    grad.addColorStop(0.22, "#9bdded9a");
    grad.addColorStop(0.54, "#458ba6ad");
    grad.addColorStop(0.79, "#83cee39c");
    grad.addColorStop(1, "#eaffffcc");
    g.polygon(c, shape, grad);
    c.save();
    c.clip();
    const image = actor?.model?.images?.attack || actor?.image;
    if (image) {
      const hh = r * 0.74,
        ww = (hh * image.naturalWidth) / image.naturalHeight;
      c.globalAlpha = alpha;
      c.drawImage(image, -ww / 2, -r * 0.78, ww, hh);
    }
    g.polygon(
      c,
      [
        P(-r * 0.6, -r * 0.12),
        P(r * 0.4, -r * 1.06),
        P(r * 0.4, -r * 0.93),
        P(-r * 0.6, 0.02),
      ],
      "#e1fbff88",
    );
    c.restore();
    g.stroke(c, [...shape, shape[0]], "#c9f8ff", Math.max(1, r * 0.016));
    g.stroke(
      c,
      [shape[1], P(-r * 0.24, -r * 0.65), shape[0]],
      "#e7feffb0",
      r * 0.012,
    );
    c.restore();
  }
  function mirrorSet(f, a) {
    const { p, size, aim, still } = f;
    const intensity = still
      ? 1
      : ease(span(p, 0.035, 0.26)) * (1 - 0.55 * span(p, 0.82, 1));
    for (const [n, k, skew] of [
      [0, 0.82, -0.13],
      [0.3, 0.72, -0.08],
      [0.59, 0.85, 0.1],
    ]) {
      const x = lerp(a.homeX, aim.x, n) + a.face * size * 0.08;
      crystal(
        f,
        x,
        a.homeY - size * (0.14 + 0.075 * Math.sin(n * 4)),
        size * k * Math.max(0.01, intensity),
        skew,
        a,
        0.26,
      );
    }
  }
  function needles(f, a) {
    const { c, g, size, aim, p, still } = f;
    const src = g.hand(a),
      n = a.style === "ice-mirrors" ? 13 : 8;
    for (let i = 0; i < n; i++) {
      const lane = ((i * 7) % n) / (n - 1) - 0.5;
      const start = P(
        src.x +
          a.face * size * (a.style === "ice-mirrors" ? 0.35 * (i % 3) : 0),
        src.y + size * lane * 0.58,
      );
      const end = P(
        aim.x + a.face * size * (0.02 + (i % 3) * 0.035),
        aim.y + lane * size * 0.28,
      );
      const t = still
        ? 0.56 + (i % 3) * 0.1
        : span(p, 0.18 + (i % 5) * 0.055, 0.58 + (i % 5) * 0.055);
      if (t <= 0 || t >= 1) continue;
      const tip = P(lerp(start.x, end.x, t), lerp(start.y, end.y, t));
      const d = Math.hypot(end.x - start.x, end.y - start.y) || 1,
        dx = (end.x - start.x) / d,
        dy = (end.y - start.y) / d;
      const tail = P(tip.x - dx * size * 0.14, tip.y - dy * size * 0.14);
      g.stroke(
        c,
        [P(tail.x - dx * size * 0.12, tail.y - dy * size * 0.12), tail],
        "#bceafc65",
        size * 0.006,
      );
      g.polygon(
        c,
        [
          tip,
          P(tail.x - dy * size * 0.006, tail.y + dx * size * 0.006),
          P(tail.x + dy * size * 0.006, tail.y - dx * size * 0.006),
        ],
        "#effbff",
      );
    }
  }
  function waterDragon(f, a) {
    const { c, g, p, size, aim, still } = f,
      start = g.hand(a),
      dir = a.face;
    const head = still ? 0.63 : ease(span(p, 0.16, 0.68)),
      tail = still ? 0.025 : ease(span(p, 0.62, 0.97));
    if (head <= tail) return;
    function spine(q) {
      const bend = Math.sin(q * Math.PI);
      return P(
        lerp(start.x, aim.x, q),
        lerp(start.y, aim.y, q) -
          size * bend * (0.34 + 0.18 * Math.sin(q * TAU * 1.24)),
      );
    }
    const left = [],
      right = [],
      vein = [];
    for (let i = 0; i <= 28; i++) {
      const q = lerp(tail, head, i / 28),
        pt = spine(q),
        pt2 = spine(Math.min(1, q + 0.002));
      const angle = Math.atan2(pt2.y - pt.y, pt2.x - pt.x),
        rx = -Math.sin(angle),
        ry = Math.cos(angle);
      const radius =
        size *
        (0.018 + 0.058 * Math.pow(i / 28, 0.55)) *
        (0.8 + 0.2 * Math.sin(q * 17));
      left.push(P(pt.x + rx * radius, pt.y + ry * radius));
      right.unshift(P(pt.x - rx * radius, pt.y - ry * radius));
      vein.push(P(pt.x - rx * radius * 0.5, pt.y - ry * radius * 0.5));
    }
    const water = c.createLinearGradient(
      start.x,
      start.y - size * 0.35,
      aim.x,
      aim.y + size * 0.05,
    );
    water.addColorStop(0, "#4e9cba83");
    water.addColorStop(0.46, "#32799bd9");
    water.addColorStop(0.79, "#59b9d0eb");
    water.addColorStop(1, "#a2e1eacf");
    g.polygon(c, [...left, ...right], water);
    g.stroke(c, left, "#b4f5ff", size * 0.01);
    g.stroke(c, vein, "#87d9eb", size * 0.014);
    // Translucent dorsal fins and crest break up the silhouette as the stream turns.
    for (let i = 7; i <= 25; i += 3) {
      const edge = right[28 - i],
        earlier = right[30 - i],
        next = right[27 - i];
      g.polygon(
        c,
        [
          earlier,
          P(edge.x - dir * size * 0.035, edge.y - size * (0.06 + 0.003 * i)),
          next,
        ],
        "#b3e9f2ca",
      );
      const mid = vein[i],
        edge2 = left[i];
      g.stroke(
        c,
        [
          P(mid.x - dir * size * 0.016, mid.y),
          P(edge2.x - dir * size * 0.015, edge2.y),
        ],
        "#b7e8ef8c",
        size * 0.007,
      );
    }
    const h = spine(head),
      prior = spine(Math.max(0, head - 0.015)),
      angle = Math.atan2(h.y - prior.y, h.x - prior.x);
    c.save();
    c.translate(h.x, h.y);
    c.rotate(angle);
    c.scale(size * 1.2, size * dir * 1.2);
    g.polygon(
      c,
      [
        P(-0.126, -0.04),
        P(-0.17, -0.13),
        P(-0.086, -0.093),
        P(-0.1, -0.16),
        P(-0.018, -0.099),
        P(0.044, -0.085),
        P(0.105, -0.055),
        P(0.19, -0.051),
        P(0.207, -0.02),
        P(0.16, -0.003),
        P(0.047, -0.003),
        P(0.139, 0.045),
        P(0.093, 0.072),
        P(-0.04, 0.071),
        P(-0.129, 0.014),
      ],
      "#72c2d5",
    );
    g.polygon(
      c,
      [
        P(-0.085, -0.05),
        P(0.012, -0.088),
        P(0.07, -0.061),
        P(0.027, -0.035),
        P(-0.05, -0.006),
      ],
      "#b4edf1",
    );
    g.polygon(
      c,
      [P(0.04, -0.003), P(0.175, -0.006), P(0.127, 0.032), P(0.063, 0.018)],
      "#2f7190",
    );
    g.polygon(
      c,
      [P(0.114, -0.008), P(0.142, -0.007), P(0.118, 0.029)],
      "#f5ffff",
    );
    g.stroke(
      c,
      [P(-0.01, -0.083), P(-0.075, -0.148), P(-0.062, -0.187)],
      "#ceeff3",
      0.014,
    );
    g.stroke(c, [P(-0.069, -0.141), P(-0.116, -0.161)], "#ceeff3", 0.01);
    g.stroke(
      c,
      [P(0.03, -0.067), P(0.16, -0.047), P(0.19, -0.04)],
      "#d6faff",
      0.009,
    );
    g.polygon(
      c,
      [P(0.005, -0.056), P(0.067, -0.047), P(0.038, -0.024)],
      "#234e70",
    );
    g.ellipse(c, 0.039, -0.043, 0.014, 0.008, "#b9f7fc");
    g.stroke(
      c,
      [P(0.16, -0.048), P(0.184, -0.083), P(0.219, -0.095), P(0.244, -0.079)],
      "#d0faff",
      0.006,
    );
    g.stroke(
      c,
      [P(0.152, -0.027), P(0.17, 0.041), P(0.211, 0.061), P(0.23, 0.051)],
      "#b7f4ff",
      0.006,
    );
    c.restore();
    if (!still && p > 0.68)
      for (let i = 0; i < 9; i++) {
        const k = span(p, 0.68, 0.91),
          angle = (i * 0.68 + 0.3) * Math.PI;
        g.ellipse(
          c,
          h.x + Math.cos(angle) * size * k * 0.24,
          h.y + Math.sin(angle) * size * k * 0.22 + size * k * k * 0.13,
          size * 0.011 * (1 - k),
          size * 0.024 * (1 - k),
          "#a6eafa",
        );
      }
  }
  function oniGiri(f, a) {
    const { c, g, p, size, aim, still } = f,
      k = still ? 0.69 : p;
    if (k < 0.28 || k > 0.91) return;
    const dir = a.face,
      x = aim.x - dir * size * 0.04,
      y = aim.y,
      hl = ease(span(k, 0.32, 0.64)),
      tl = ease(span(k, 0.69, 0.91));
    for (const [ax, ay, bx, by, bend] of [
      [-0.44, -0.35, 0.2, 0.29, 0.07],
      [-0.38, 0.23, 0.23, -0.3, -0.065],
      [-0.49, -0.045, 0.31, 0.005, 0.035],
    ]) {
      const start = P(x + dir * size * ax, y + size * ay),
        end = P(x + dir * size * bx, y + size * by);
      g.ribbon(c, start, end, tl, hl, size * bend, "#503e62", size * 0.057);
      g.ribbon(c, start, end, tl, hl, size * bend, "#dcf2db", size * 0.03);
      g.ribbon(c, start, end, tl, hl, size * bend, "#fcfbf2", size * 0.009);
    }
  }
  function triBeam(f, a) {
    const { c, g, p, size, aim, still } = f,
      start = g.hand(a),
      dir = a.face,
      k = still ? 0.65 : p;
    const rr =
      size *
      (0.035 + 0.12 * ease(span(k, 0.04, 0.36))) *
      (1 - 0.5 * span(k, 0.75, 0.95));
    const pts = [
      P(start.x, start.y - rr),
      P(start.x + rr * 0.91, start.y + rr * 0.55),
      P(start.x - rr * 0.91, start.y + rr * 0.55),
    ];
    const fire = ease(span(k, 0.34, 0.61)) * (1 - ease(span(k, 0.71, 0.93)));
    if (fire > 0.001) {
      const x = lerp(start.x, aim.x, fire),
        y = lerp(start.y, aim.y, fire),
        r = size * 0.2 * fire;
      const gp = [
        P(x - r, y + r * 0.72),
        P(x + r * 0.54, y + r * 0.72),
        P(x + r * 1.04, y + r * 0.15),
        P(x - r * 0.49, y + r * 0.15),
      ];
      g.polygon(c, [pts[0], gp[2], gp[1], pts[1]], "#ffe99698");
      g.polygon(c, [pts[2], gp[0], gp[1], pts[1]], "#fffcb098");
      g.stroke(c, [pts[0], gp[2]], "#fff4ac", size * 0.012);
    }
    g.stroke(c, [...pts, pts[0]], "#ffdb62", size * 0.027);
    g.stroke(c, [...pts, pts[0]], "#fffbd0", size * 0.011);
    if (f.connected && k > 0.6) {
      const x = aim.x,
        y = f.target?.homeY || aim.y + size * 0.45;
      const r = size * (0.21 + 0.24 * ease(span(k, 0.6, 0.86)));
      const corners = [
        P(x - r, y),
        P(x + r * 0.53, y),
        P(x + r, y + r * 0.44),
        P(x - r * 0.55, y + r * 0.44),
      ];
      g.polygon(c, corners, "#332c39cc");
      g.stroke(c, [...corners, corners[0]], "#e89c55", size * 0.014);
      g.polygon(
        c,
        [
          corners[0],
          corners[1],
          P(corners[1].x - r * 0.12, y + r * 0.13),
          P(corners[0].x + r * 0.13, y + r * 0.13),
        ],
        "#795247",
      );
      g.stroke(
        c,
        [
          P(x - r * 0.59, y + r * 0.29),
          P(x + r * 0.39, y + r * 0.29),
          P(x + r * 0.66, y + r * 0.17),
        ],
        "#a16645",
        size * 0.01,
      );
      for (let i = 0; i < 4; i++)
        g.stroke(
          c,
          [
            corners[i],
            P(
              corners[i].x + dir * size * (i % 2 ? 0.085 : -0.08),
              corners[i].y + size * (i % 2 ? 0.014 : -0.025),
            ),
          ],
          "#2c2635",
          size * 0.009,
        );
    }
  }
  function redFlare(f, a) {
    const { c, g, p, size, still, t } = f;
    const power = still
      ? 0.87
      : 0.42 + 0.53 * Math.sin(Math.PI * span(p, 0.05, 0.95));
    c.save();
    g.ellipse(
      c,
      a.x,
      a.y - size * 0.012,
      size * 0.35,
      size * 0.051,
      "#d64b393b",
    );
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const q = i / 6,
          x = a.x + side * size * (0.064 + 0.25 * q),
          base = a.y - size * (0.017 + 0.036 * q);
        const wave = Math.sin(t * 4 + i * 1.7 + side),
          h = size * power * (0.2 + 0.94 * q + 0.065 * wave);
        const grad = c.createLinearGradient(x, base, x, base - h);
        grad.addColorStop(0, "#ef724c76");
        grad.addColorStop(0.4, "#e33f36a0");
        grad.addColorStop(1, "#ff785f17");
        c.beginPath();
        c.moveTo(x - side * size * 0.085, base);
        c.bezierCurveTo(
          x + side * size * 0.09,
          base - h * 0.25,
          x - side * size * 0.07,
          base - h * 0.59,
          x + side * size * (0.048 + 0.033 * wave),
          base - h,
        );
        c.bezierCurveTo(
          x + side * size * 0.16,
          base - h * 0.47,
          x + side * size * 0.084,
          base - h * 0.24,
          x + side * size * 0.055,
          base - size * 0.031,
        );
        c.closePath();
        c.fillStyle = grad;
        c.fill();
      }
    c.restore();
  }
  function prison(f) {
    const { c, g, p, size, target, still, scene } = f;
    if (!target || !scene.captiveImage) return;
    const dir = f.actors[0].face,
      cx = target.homeX + dir * size * 0.34,
      cy = target.homeY - size * 0.34;
    const free = f.beat.following.some(
      (e) => e.type === "objective" && /prison collapses/i.test(e.text || ""),
    );
    const crack = free ? span(p, 0.67, 0.93) : 0,
      r = size * 0.35;
    const image = scene.captiveImage,
      hh = r * 1.56,
      ww = (hh * image.naturalWidth) / image.naturalHeight;
    c.save();
    c.globalAlpha = 0.88;
    c.drawImage(image, cx - ww / 2, cy - hh * 0.53, ww, hh);
    c.restore();
    const membrane = 1 - crack;
    if (membrane > 0) {
      c.save();
      c.globalAlpha = membrane;
      g.ellipse(c, cx, cy, r, r * 0.94, "#70cbe348");
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.ellipse(
          cx,
          cy,
          r * (1 - i * 0.035),
          r * (0.94 - i * 0.14),
          i * 0.45,
          0,
          TAU,
        );
        c.strokeStyle = i ? "#b6f7ff9a" : "#b2f1ff";
        c.lineWidth = i ? 1.3 : 2.8;
        c.stroke();
      }
      c.restore();
    }
    if (crack > 0 && crack < 1) {
      for (let i = 0; i < 12; i++) {
        const theta = (i * TAU) / 12;
        g.ellipse(
          c,
          cx + Math.cos(theta) * r * (1 + 0.65 * crack),
          cy + Math.sin(theta) * r * (1 + 0.36 * crack) + r * crack * crack,
          0.025 * r,
          0.075 * r,
          "#b6effe",
        );
      }
    }
  }
  function shattered(f) {
    const d = f.defenders.find((d) => d.ko && d.unit.fighterId === "iceimage");
    if (!d || f.p < 0.6) return;
    const k = f.still ? 0.56 : span(f.p, 0.59, 0.97);
    for (let i = 0; i < 18; i++) {
      const ang = i * 2.4,
        r = f.size * (0.05 + (0.13 + (i % 5) * 0.048) * k);
      const x = d.homeX + r * Math.cos(ang),
        y = d.homeY - f.size * 0.39 + r * Math.sin(ang) + f.size * k * k * 0.17;
      f.g.polygon(
        f.c,
        [
          P(x, y),
          P(x + f.size * (0.015 + 0.006 * (i % 4)), y - f.size * 0.037),
          P(x - f.size * 0.009, y - f.size * 0.045),
        ],
        i % 2 ? "#dffbff" : "#88cddddd",
      );
    }
  }
  function ring(f, x, y, rx, ry, color, width) {
    const c = f.c;
    c.save();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, TAU);
    c.stroke();
    c.restore();
  }
  // The world contributes light from both horizons before Goku throws it.
  function earthSpirit(f, a) {
    const { c, g, w, h, size, p, still, aim } = f,
      dir = a.face;
    const high = P(
      a.homeX + dir * size * 0.1,
      Math.max(h * 0.15, a.homeY - size * 1.26),
    );
    const launch = still ? (p < 0.4 ? 0 : 0.63) : ease(span(p, 0.49, 0.78));
    const center = P(
      lerp(high.x, aim.x, launch),
      lerp(high.y, aim.y, launch) - Math.sin(launch * Math.PI) * size * 0.105,
    );
    const radius =
      size *
      (0.14 + 0.38 * ease(span(p, 0.035, 0.45))) *
      (1 - 0.7 * span(p, 0.75, 0.99));
    c.save();
    for (let i = 0; i < 28; i++) {
      const lane = ((i * 19) % 29) / 29,
        side = i % 2 ? -1 : 1,
        start = P(
          w * (side < 0 ? 0.03 + lane * 0.22 : 0.75 + lane * 0.23),
          h * (0.72 + (0.25 * ((i * 11) % 19)) / 19),
        );
      const fraction = still ? 0.12 + 0.76 * lane : (p * 1.4 + i * 0.157) % 1;
      const at = (q) =>
        P(
          lerp(start.x, high.x, q) +
            Math.sin(q * Math.PI) * size * side * (0.16 + 0.17 * lane),
          lerp(start.y, high.y, q) -
            Math.sin(q * Math.PI) * size * (0.19 + 0.32 * lane),
        );
      const alpha =
        (0.88 - 0.79 * span(p, 0.53, 0.79)) *
        (0.55 + 0.45 * Math.sin(fraction * Math.PI));
      c.globalAlpha = alpha;
      const points = [];
      for (let k = 0; k < 9; k++)
        points.push(at(Math.max(0, fraction - 0.13 + (k * 0.13) / 8)));
      g.stroke(c, points, "#a0dffe", size * (0.005 + 0.003 * lane));
      const tip = at(fraction);
      g.ellipse(
        c,
        tip.x,
        tip.y,
        size * (0.008 + 0.008 * lane),
        size * (0.012 + 0.008 * lane),
        "#edffff",
      );
    }
    c.globalAlpha = 1;
    const halo = c.createRadialGradient(
      center.x,
      center.y,
      radius * 0.12,
      center.x,
      center.y,
      radius * 1.43,
    );
    for (const [q, col] of [
      [0, "#ffffff"],
      [0.54, "#f1ffff"],
      [0.67, "#b1f2ff"],
      [0.76, "#61c8fa"],
      [0.81, "#c5faff"],
      [0.86, "#6acaff85"],
      [1, "#73d7ff00"],
    ])
      halo.addColorStop(q, col);
    c.fillStyle = halo;
    c.fillRect(
      center.x - radius * 1.45,
      center.y - radius * 1.45,
      radius * 2.9,
      radius * 2.9,
    );
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(center.x, center.y);
      c.rotate((i - 1) * 0.43);
      ring(
        f,
        0,
        0,
        radius * (1.1 + 0.06 * i),
        radius * (0.3 + 0.12 * i),
        i === 1 ? "#f1ffffbd" : "#93d8f491",
        size * 0.008,
      );
      c.restore();
    }
    c.restore();
  }
  function finalExplosion(f, a) {
    const { c, g, p, size, still } = f;
    const lost = f.beat.kos.includes(a.unit.id),
      energy = ease(span(p, 0.08, 0.64)),
      light = 1 - span(p, 0.78, 1);
    if (!energy || !light) return;
    const x = a.homeX,
      y = a.homeY - size * 0.41,
      r = size * (0.12 + energy * (still ? 0.88 : 1.52));
    c.save();
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "#fffcda");
    grad.addColorStop(0.31, "#ffe592d9");
    grad.addColorStop(0.6, "#ffb85375");
    grad.addColorStop(0.81, "#ffc55d41");
    grad.addColorStop(1, "#f8b35c00");
    c.fillStyle = grad;
    c.globalAlpha = 0.84 * light;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalAlpha = light;
    for (let i = 0; i < 3; i++) {
      const k = still
        ? 0.61 + i * 0.13
        : span(p, 0.29 + i * 0.06, 0.87 + i * 0.04);
      if (!k || k >= 1) continue;
      ring(
        f,
        x,
        a.homeY,
        size * (0.18 + 2.45 * k),
        size * (0.04 + 0.53 * k),
        "#ffe8aacf",
        size * (0.008 + 0.014 * (1 - k)),
      );
    }
    if (lost && p > 0.45 && p < 0.91) {
      const glow = still ? 0.69 : Math.sin(Math.PI * span(p, 0.43, 0.91));
      c.filter = "brightness(0) invert(1) sepia(1) saturate(2.5)";
      g.sprite(
        c,
        { ...a, image: a.model.images.charge || a.image },
        a.x,
        a.y,
        Math.min(1, glow),
      );
      c.filter = "none";
    }
    for (let i = 0; i < 20; i++) {
      const angle = i * 2.39996,
        ri = r * (0.61 + (0.16 * ((i * 7) % 13)) / 13),
        ro = r * (1.04 + (0.19 * ((i * 3) % 17)) / 17);
      const dx = Math.cos(angle),
        dy = Math.sin(angle);
      g.polygon(
        c,
        [
          P(x + ri * dx - 3 * dy, y + ri * dy + 3 * dx),
          P(x + ro * dx, y + ro * dy),
          P(x + ri * dx + 3 * dy, y + ri * dy - 3 * dx),
        ],
        "#fff3c4b3",
      );
    }
    c.restore();
  }
  function goldenReveal(f, a) {
    if (a !== f.actors[0]) return;
    const { c, g, p, size, still } = f,
      merged = f.scene.event.formChange?.partnerId;
    if (merged) {
      const join = f.actors.find((x) => x !== a);
      if (join) {
        const from = P(join.homeX, join.homeY - size * 0.7),
          to = P(a.x, a.y - size * 0.7);
        const k = still ? 0.57 : span(p, 0.1, 0.48);
        for (const side of [-1, 1]) {
          const t = side < 0 ? k : 1 - k;
          const x = lerp(from.x, to.x, t),
            y = lerp(from.y, to.y, t) - Math.sin(t * Math.PI) * size * 0.24;
          if (still || p < 0.59) {
            ring(f, x, y, size * 0.018, size * 0.024, "#fae183", size * 0.009);
            g.ellipse(
              c,
              x,
              y + size * 0.034,
              size * 0.016,
              size * 0.021,
              "#a8e99d",
            );
          }
        }
      }
    }
    const strength = still ? 0.47 : Math.sin(Math.PI * span(p, 0.12, 0.93));
    if (strength <= 0) return;
    for (let i = 0; i < 11; i++) {
      const phase = ((i * 5) % 11) / 11,
        side = i % 2 ? -1 : 1;
      const x = a.x + side * size * (0.19 + 0.17 * phase);
      const y = a.homeY - size * (0.06 + 0.85 * phase);
      g.stroke(
        c,
        [
          P(x, y),
          P(x - side * size * 0.038, y - size * 0.1),
          P(x + side * size * 0.031, y - size * 0.13),
          P(x - side * size * 0.048, y - size * 0.22),
        ],
        i % 3 ? "#ffdf7bbb" : "#d0edffbc",
        size * (0.004 + 0.005 * strength),
      );
    }
    ring(
      f,
      a.x,
      a.homeY,
      size * (0.28 + 0.15 * strength),
      size * 0.067,
      "#f9d170ab",
      size * 0.009,
    );
  }
  function behind(f) {
    if (
      f.scene.event.wavesEffect === "shuriken" &&
      f.scene.event.type === "team" &&
      f.scene.before.wavesDirector?.kind === "prison"
    )
      prison(f);
    const mirrorActor =
      f.actors.find((a) => a.style === "ice-mirrors") ||
      f.actors.find(
        (a) =>
          a.style === "senbon" &&
          f.scene.before.units.some(
            (u) =>
              u.team === a.unit.team && u.hp > 0 && u.fighterId === "iceimage",
          ),
      );
    if (mirrorActor) mirrorSet(f, mirrorActor);
    for (const a of [...f.actors, ...f.defenders]) {
      if (
        a.unit.fighterId === "geninnaruto" &&
        f.scene.before.wavesDirector?.flareThrough >= f.scene.before.round
      )
        redFlare(f, a);
    }
  }
  function solarFlare(f,a){
    const k=f.still?.7:Math.sin(Math.PI*span(f.p,.14,.59));
    if(k<=0)return;
    const {c,g,size}=f,at=g.hand(a),r=size*(.18+.25*k);
    const glaze=c.createRadialGradient(at.x,at.y,1,at.x,at.y,r);
    glaze.addColorStop(0,"#fffeddcc");glaze.addColorStop(.36,"#ffe27571");glaze.addColorStop(1,"#fff29c00");
    c.fillStyle=glaze;c.fillRect(at.x-r,at.y-r,r*2,r*2);
    for(let i=0;i<16;i++){
      const angle=i*TAU/16+.11,dx=Math.cos(angle),dy=Math.sin(angle),end=r*(i%2?.79:1.09);
      g.polygon(c,[P(at.x+dx*r*.12-dy*size*.013,at.y+dy*r*.12+dx*size*.013),
        P(at.x+dx*end,at.y+dy*end),P(at.x+dx*r*.16+dy*size*.012,at.y+dy*r*.16-dx*size*.012)],"#fff9ccba");
    }
  }
  function guarding(f,a){
    const {c,p,size}=f,k=f.still?.8:Math.sin(Math.PI*span(p,.18,.9));
    if(k<=0)return;
    c.save();c.strokeStyle="#b1e7dcaa";c.lineWidth=size*.012;c.beginPath();
    c.ellipse(a.x,a.y-size*.41,size*.30,size*(.43+.035*k),0,a.face<0?1.8:-1.3,a.face<0?4.45:1.3);c.stroke();c.restore();
  }
  function chained(f,a){
    if(a.slot!==0)return;
    const other=f.actors.find(u=>u!==a),{c,g,p,aim,size,still}=f;
    if(!other||p<.17||p>.94)return;
    const start=g.hand(a),end=g.hand(other),pull=still?.9:ease(span(p,.20,.60))*(1-ease(span(p,.81,.95)));
    const bend=P(lerp((start.x+end.x)/2,aim.x,pull),lerp((start.y+end.y)/2,aim.y+size*.09,pull));
    const path=q=>{
      const x=1-q;return P(x*x*start.x+2*x*q*bend.x+q*q*end.x,
        x*x*start.y+2*x*q*bend.y+q*q*end.y+Math.sin(q*Math.PI)*size*.12*(1-pull));
    };
    const n=Math.max(12,Math.min(40,Math.round((Math.hypot(bend.x-start.x,bend.y-start.y)+Math.hypot(end.x-bend.x,end.y-bend.y))/(size*.044))));
    for(let i=0;i<n;i++){
      const left=path(i/n),right=path((i+1)/n),xx=(left.x+right.x)*.5,yy=(left.y+right.y)*.5;
      c.save();c.translate(xx,yy);c.rotate(Math.atan2(right.y-left.y,right.x-left.x));c.scale(1,i%2?.46:1);
      const rr=Math.hypot(right.x-left.x,right.y-left.y)*.54;
      c.strokeStyle="#293443";c.lineWidth=size*.012;c.beginPath();c.ellipse(0,0,Math.max(rr,1),size*.014,0,0,TAU);c.stroke();
      c.strokeStyle="#b7c9d0";c.lineWidth=Math.max(1,size*.0035);c.stroke();c.restore();
    }
  }
  function mist(f,a){
    const {c,aim,size,p}=f,amount=f.still?.58:Math.sin(Math.PI*span(p,.09,.94));
    if(amount<=0)return;
    c.save();
    for(let i=0;i<6;i++){
      const q=(i+.5)/6,x=lerp(a.homeX,aim.x,q),y=lerp(a.homeY,aim.y+size*.40,q)-size*(.12+.14*(i%2));
      const r=size*(.39+.08*(i%3)),cloud=c.createRadialGradient(x,y,0,x,y,r);
      cloud.addColorStop(0,"#d3e2e7b3");cloud.addColorStop(.55,"#bfd0d55c");cloud.addColorStop(1,"#a8c5d300");
      c.globalAlpha=amount;c.fillStyle=cloud;c.fillRect(x-r,y-r,2*r,2*r);
    }
    c.restore();
  }
  function rocket(f,a){
    // The detached gauntlet is painted into Android 16's release cel.
    // Extend its exhaust without introducing a second hand.
    const {c,g,size,p}=f;if(p<.29||p>.83)return;
    const at=g.hand(a),dir=a.face,k=f.still?.78:Math.sin(Math.PI*span(p,.28,.84));
    for(let i=0;i<3;i++)g.stroke(c,[P(at.x-dir*size*.035,at.y+(i-1)*size*.012),
      P(at.x-dir*size*(.135+.08*k),at.y+(i-1)*size*.019)],i===1?"#fff5a3":"#e99045",size*.009);
  }
  function afterimage(f,a){
    const {p,still,g,c,size}=f,k=still?.5:Math.sin(Math.PI*span(p,.1,.84));
    if(k<=0)return;
    for(let i=1;i<=2;i++)g.sprite(c,a,a.x-a.face*size*.13*i,a.y-size*.012*i,.19*k/i);
  }
  function grenades(f,a){
    const {c,g,p,still,size,aim}=f;
    const first=g.hand(a),flight=still?.57:ease(span(p,.48,.71));
    for(let i=0;i<5;i++){
      const theta=(i+.5+(a.slot||0)*4)*TAU/9;
      const held=P(aim.x+Math.cos(theta)*size*.56,aim.y+Math.sin(theta)*size*.45);
      const out=still?1:ease(span(p,.10+i*.026,.42+i*.026));
      const pos=P(lerp(lerp(first.x,held.x,out),aim.x,flight),lerp(lerp(first.y,held.y,out),aim.y,flight));
      const rr=size*(.014+.017*out)*(1-span(p,.70,.87));
      if(rr<=0)continue;
      g.ellipse(c,pos.x,pos.y,rr,rr,"#ffcb55");g.ellipse(c,pos.x,pos.y,rr*.61,rr*.61,"#fff4ba");
    }
  }
  function pose(f, a) {
    if(a.style==="hold" && f.target){
      // The hold is reached before Piccolo's shot. Keep Goku behind the target
      // on the opposite side of the incoming beam, feet on the same ground.
      const dir=f.dir,target=f.target,k=f.still?1:ease(span(f.p,.14,.49))*(1-ease(span(f.p,.80,.98)));
      const face=-dir;
      const grip=f.g.hand({...a,x:0,y:0,face,angle:0});
      const onTarget=P(target.homeX+dir*target.height*.14,target.homeY-target.height*.54);
      a.x=lerp(a.homeX,onTarget.x-grip.x,k);
      a.y=lerp(a.homeY,onTarget.y-grip.y,k)-Math.sin(k*Math.PI)*f.size*.065;
      a.face=k>.47?face:dir;a.angle=0;a.advance=0;
      if(k>.48)a.depth=target.y-f.size*.025;
    }
    if (a.style === "hidden-man" && f.actors.length > 1) a.alpha = 0;
    if(a.style==="pole"&&a.pose==="pole"&&a.art==="kidturtle"){
      const rear=f.g.hand({...a,anchor:[.52,.59]}),tip=f.g.hand(a);
      const actual=Math.atan2(tip.y-rear.y,tip.x-rear.x),wanted=Math.atan2(f.aim.y-rear.y,f.aim.x-rear.x);
      const delta=Math.atan2(Math.sin(wanted-actual),Math.cos(wanted-actual));
      a.angle+=clamp(delta,-.27,.27)*(f.still?1:ease(span(f.p,.16,.48)));
    }
    if (a.style === "conceal") a.alpha = 1 - ease(span(f.p, 0.23, 0.59));
    if (a.style === "oni-giri" && f.still) {
      a.x = lerp(a.homeX, f.aim.x - a.face * f.size * 0.46, 0.91);
      a.angle = a.face * 0.07;
    }
    if (a.style === "potara-partner") {
      const merge = ease(span(f.p, 0.1, 0.5));
      a.x = lerp(a.homeX, f.actors[0].homeX, merge);
      a.y =
        lerp(a.homeY, f.actors[0].homeY, merge) -
        Math.sin(merge * Math.PI) * f.size * 0.1;
      a.alpha = 1 - ease(span(f.p, 0.31, 0.51));
    }
    if (a.style === "final-explosion" && f.beat.kos.includes(a.unit.id))
      a.alpha = 1 - ease(span(f.p, 0.66, 0.94));
    style(a.style)?.motion?.(f,a);
  }
  const entry = (fighters, techniques, style) => ({
    fighters,
    techniques,
    style,
  });
  register({
    id: "saga-signatures",
    styles: {
      hold:{color:"#d5c7a9",draw:()=>{}},
      "solar-flare":{color:"#fff4a0",draw:solarFlare},
      escort:{color:"#9de5ce",draw:guarding},
      chain:{color:"#bed1dc",draw:chained,close:true},
      mist:{color:"#c6dce3",draw:mist},
      "rocket-fist":{color:"#f3ae5c",draw:rocket,close:true},
      afterimage:{color:"#b6def5",draw:afterimage},
      hellzone:{color:"#f9ce69",draw:grenades},
      windmill: { color: "#c9dbe9", draw: windmill },
      "hidden-man": { color: "#a6b8c9", draw: () => {} },
      conceal: { color: "#c2cbd6", draw: conceal },
      "red-flare": { color: "#ff5d46", draw: redFlare },
      senbon: { color: "#aae0eb", draw: needles },
      "ice-mirrors": { color: "#9ce6f5", draw: needles },
      "water-dragon": { color: "#82dce9", draw: waterDragon },
      "tri-beam": { color: "#ffdc73", draw: triBeam },
      "oni-giri": { color: "#e1eee0", close: true, draw: oniGiri },
      "earth-spirit": { color: "#91e5ff", draw: earthSpirit },
      "final-explosion": { color: "#ffcf72", draw: finalExplosion },
      "potara-reveal": { color: "#eae7a1", draw: goldenReveal },
      "potara-partner": { color: "#f6d784", draw: () => {} },
      "ssj3-reveal": { color: "#ffcf67", draw: goldenReveal },
    },
    bindings: [
      entry(
        ["geninsasuke"],
        [
          "Shadow Windmill Shuriken",
          "Double Shuriken Throw",
          "Shadow Shuriken",
          "Shuriken Volley",
        ],
        "windmill",
      ),
      entry(
        ["geninnaruto"],
        ["Double Shuriken Throw", "Shadow Windmill Shuriken"],
        "hidden-man",
      ),
      entry(["geninnaruto"], ["Become the Second Shuriken"], "conceal"),
      entry(["geninnaruto"], ["Red Chakra Flare"], "red-flare"),
      entry(
        ["haku", "iceimage"],
        [
          "Senbon Counter",
          "Needle Volley",
          "A Thousand Needles",
          "Frozen Needle",
          "Mirror Volley",
          "Reflected Senbon",
          "Needle Lattice",
        ],
        "senbon",
      ),
      entry(["haku"], ["Crystal Ice Mirrors"], "ice-mirrors"),
      entry(["kakashi", "zabuza"], ["Water Dragon Jutsu"], "water-dragon"),
      entry(["tien"], ["Tri-Beam", "Neo Tri-Beam"], "tri-beam"),
      entry(["zoro"], ["Oni Giri"], "oni-giri"),
      entry(
        ["adultgoku", "buubasegoku", "buufinalgoku"],
        ["Super Spirit Bomb"],
        "earth-spirit",
      ),
      entry(["majinvegeta"], ["Final Explosion"], "final-explosion"),
      entry(["adultgoku", "vegito"], ["Potara Fusion"], "potara-reveal"),
      entry(["ssj2vegeta"], ["Potara Fusion"], "potara-partner"),
      entry(["adultgoku", "ssj3goku"], ["Super Saiyan 3"], "ssj3-reveal"),
    ],
  });
  const part=(fighter,style,map,pose,extra={})=>({fighter,style,map,...(pose?{pose}:{}),...extra});
  const pair=(name,a,b)=>({name,parts:[a,b]});
  register({id:"saga-team-cast",bindings:[],teams:[
    pair("Capsule Slingshot",part("bulma","capsule","capsule"),part("goku","pole","pole")),
    pair("Turtle School Rush",part("goku","rush","palm"),part("krillin","kick","kick")),
    pair("Diversion Cannon",part("piccolo","spiral","spiral"),part("goku","hold","grapple")),
    pair("Demon Crossfire",part("piccolo","spiral","spiral"),part("gohan","masenko","masenko")),
    pair("Flash and Burning Blade",part("krillin","solar-flare","flash"),part("futuretrunks","swords","swords")),
    pair("Crater Crossfire",part("tien","tri-beam","tri-beam"),part("android18","beam","burst","volley")),
    pair("Demon School Relay",part("piccolo","escort","ward","guard"),part("teengohan","rush","palm")),
    pair("Rocket Cover",part("android18","beam","burst","volley"),part("android16","rocket-fist","rocket")),
    pair("Instant Transmission Kamehameha",part("ssjgoku","kame","kame"),part("gokuecho","afterimage","echo")),
    pair("Father and Son Rush",part("ssjvegeta","rush","palm"),part("ssjtrunks","swords","swords")),
    pair("Hellzone Grenade",part("kamiccolo","hellzone","hellzone"),part("piccoloecho","hellzone","hellzone")),
    pair("Hidden Leaf Pincer",part("naruto","rasengan","rasengan"),part("sasuke","lightning","chidori")),
    pair("Shadow Clone Relay",part("naruto","clones","clone"),part("goku","rush","palm")),
    pair("Gum-Gum Crosscut",part("luffy","rubber","stretch"),part("zoro","swords","swords","crosscut")),
    pair("Shadow Windmill Shuriken",part("geninsasuke","windmill","windmill","throw"),part("geninnaruto","hidden-man","hidden")),
    pair("Double Shuriken Throw",part("geninsasuke","windmill","windmill","throw"),part("geninnaruto","hidden-man","hidden")),
    pair("Decoy and Lightning",part("geninnaruto","clones","clone"),part("kakashi","lightning","chidori")),
    pair("Escort Crossfire",part("sakura","escort","ward","guard"),part("geninsasuke","flame","flame","throw")),
    pair("Guard the Bridge",part("sakura","escort","ward","guard"),part("kakashi","rush","palm")),
    pair("Demon Brothers’ Chain",part("gozu","chain","chain"),part("meizu","chain","chain")),
    pair("Mist and Needles",part("zabuza","mist","mist"),part("haku","senbon","senbon"))
  ]});
  return {register,resolve,style,teamPart,mapPart,castArt,attackPose,windupPose,anchor,behind,pose,shattered};
})();
