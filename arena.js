/* Tactical battle renderer. The camera shares one projection for drawing,
   silhouette targeting and ground-cell selection at every zoom level. */
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (n) => {
    const v = clamp(n, 0, 1);
    return v * v * (3 - 2 * v);
  };
  const during = (t, from, to) => clamp((t - from) / (to - from), 0, 1);
  const finishers = {
    "Double Shuriken Throw": { geninsasuke:"windmill", geninnaruto:"windmill" },
    "Capsule Slingshot": { goku: "pole", bulma: "capsule" },
    "Turtle School Rush": { goku: "palm", krillin: "kick" },
    "Diversion Cannon": { goku: "grapple", piccolo: "spiral" },
    "Demon Crossfire": { gohan: "masenko", piccolo: "spiral" },
    "Hidden Leaf Pincer": { naruto: "rasengan", sasuke: "chidori" },
    "Shadow Clone Relay": { naruto: "clone", goku: "palm" },
    "Gum-Gum Crosscut": { luffy: "stretch", zoro: "swords" },
  };
  // The same fighter keeps their part when their teammate initiates the move.
  const styles = {
    windmill:["#c9dbe9","cast"],
    pole: ["#fb8d59", "dash"],
    capsule: ["#92efc6", "cast"],
    palm: ["#ffb455", "dash"],
    kick: ["#54dafa", "dash"],
    grapple: ["#ffb875", "dash"],
    spiral: ["#df95ff", "cast"],
    masenko: ["#ffd651", "cast"],
    rasengan: ["#51d9ff", "dash"],
    chidori: ["#aeb1ff", "dash"],
    clone: ["#77ddfa", "cast"],
    stretch: ["#ffa476", "cast"],
    swords: ["#73efae", "dash"],
    burst: ["#8fd7ff", "cast"],
    strike: ["#ffb45e", "dash"],
    flash:["#ffe58c","cast"],ward:["#9be1c8","cast"],"tri-beam":["#ffda69","cast"],
    rocket:["#f4bd66","dash"],kame:["#77d7fa","cast"],echo:["#b6dbea","cast"],
    hellzone:["#f7ca59","cast"],flame:["#ff975f","cast"],hidden:["#c5d7db","cast"],
    chain:["#b6cad8","dash"],mist:["#c9dce2","cast"],senbon:["#c2e4ef","cast"],
    ice:["#a3e8f5","cast"],water:["#92d5e4","cast"],disc:["#f8d458","cast"]
  };
  // Contact points are normalized against the cropped, right-facing attack art.
  const attackHands = {
    goku: [0.93, 0.36],
    kidgoku: [0.97, 0.4],
    kidturtle: [0.94, 0.43],
    ssjgoku: [0.83, 0.42],
    kaioken: [0.91, 0.37],
    krillin: [0.48, 0.055],
    piccolo: [0.97, 0.13],
    gohan: [0.93, 0.39],
    bulma: [0.91, 0.32],
    naruto: [0.27, 0.28],
    sasuke: [0.84, 0.3],
    zoro: [0.85, 0.59],
    luffy: [0.96, 0.27],
    nami: [0.92, 0.27],
  };
  const idOf = (x) =>
    typeof x === "string" ? x : x && (x.id || x.q + "," + x.r);
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function poly(c, color, points) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) {
      const x = Math.round(points[i]),
        y = Math.round(points[i + 1]);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.closePath();
    c.fill();
  }
  function rect(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(
      Math.round(x),
      Math.round(y),
      Math.max(1, Math.round(w)),
      Math.max(1, Math.round(h)),
    );
  }
  function line(c, color, points, width = 1) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) {
      if (i)
        c.lineTo(Math.round(points[i]) + 0.5, Math.round(points[i + 1]) + 0.5);
      else c.moveTo(Math.round(points[0]) + 0.5, Math.round(points[1]) + 0.5);
    }
    c.stroke();
  }
  function ellipse(c, col, x, y, rx, ry) {
    if (rx <= 0 || ry <= 0) return;
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU);
    c.fill();
  }
  function surface(w, h) {
    const s = document.createElement("canvas");
    s.width = w;
    s.height = h;
    s.getContext("2d").imageSmoothingEnabled = false;
    return s;
  }
  function cargoName(unit) {
    const cargo=unit?.carrying;
    if(!cargo)return "";
    return typeof cargo==="string"?cargo:cargo.label||cargo.name||"Passenger";
  }
  function operationInfo(state,cell) {
    const op=cell?.opTile;
    if(op?.type==="branch")return {kind:"relay",badge:op.badge,label:op.label,status:op.status,col:op.color||(op.active?"#a6edd1":"#ffd086"),live:op.active};
    if(op?.type==="prison")return {kind:"prison",badge:"PRISON",label:op.label,status:op.active?"Held by Zabuza":"Released",col:op.active?"#78d7ff":"#a6edd1",live:op.active};
    if(op?.type==="ice"){
      const live=state.units.some(u=>u.fighterId==="iceimage"&&u.hp>0);
      return {kind:"ice",badge:"ICE",label:op.label,status:live?"Reflecting Haku":"Shattered",col:live?"#b6edff":"#7c99a6",live};
    }
    if(!op||!["relay","extraction","passenger"].includes(op.type))return null;
    const live=!!op.active;
    if(op.type==="relay"){
      const named=String(op.label||""),match=named.match(/\b([AB])\b/i);
      const letter=match?match[1].toUpperCase():/bravo|beta/i.test(named)?"B":/alpha/i.test(named)?"A":
        String.fromCharCode(65+state.cells.filter(c=>c.opTile?.type==="relay").findIndex(c=>c.id===cell.id));
      return {kind:"relay",badge:letter,label:named||"Relay "+letter,status:live?"Held":"Unsecured",col:live?"#a6edd1":"#ffd086",live};
    }
    if(op.type==="extraction")return {kind:"extraction",badge:"EXIT",label:op.label||"Extraction gate",status:live?"Ready":"Awaiting passenger",col:live?"#7bf0d8":"#b3cbd5",live};
    return {kind:"passenger",badge:"+",label:op.label||"Passenger",status:live?"Awaiting pickup":"Rescue point",col:"#ffce84",live};
  }
  function describeCell(state,id) {
    const cell=state?.cells?.find(c=>c.id===idOf(id));
    if(!cell)return "";
    const unit=state.units?.find(u=>u.hp>0&&u.cell===cell.id),op=operationInfo(state,cell);
    const parts=[String.fromCharCode(65+cell.q)+(cell.r+1),cell.terrain];
    if(op)parts.push(op.label,op.status);
    if(cell.opSpawn)parts.push((cell.opSpawn.label||"Reinforcements")+" · Round "+cell.opSpawn.round);
    if(unit)parts.push(unit.name);
    if(cargoName(unit))parts.push("Carrying "+cargoName(unit));
    return parts.filter(Boolean).join(" · ");
  }

  // Perspective widens toward the front row. Projecting shared hex corners
  // through the same function keeps the hit areas and painted tiles aligned.
  function geometry(w, h, cells) {
    const xs = cells.map((c) => c.q + (c.r % 2) * 0.5),
      rs = cells.map((c) => c.r);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      rear = Math.min(...rs),
      front = Math.max(...rs);
    const span = right - left + 1,
      rows = front - rear + 1,
      midX = (left + right) / 2,
      midY = (rear + front) / 2;
    const step = (w * 0.89) / span,
      sy = Math.min((h * 0.59) / (rows + 0.34), step * 0.55),
      cy = h * 0.604;
    function projectTile(x, y) {
      return {
        x: w * 0.5 + x * step * (1 + (y * 0.105) / rows),
        y: cy + y * sy,
      };
    }
    function center(q, r) {
      return projectTile(q + (r % 2) * 0.5 - midX, r - midY);
    }
    function hex(q, r, extent = 1) {
      const x = q + (r % 2) * 0.5 - midX,
        y = r - midY;
      return [
        [0, -2 / 3],
        [0.5, -1 / 3],
        [0.5, 1 / 3],
        [0, 2 / 3],
        [-0.5, 1 / 3],
        [-0.5, -1 / 3],
      ].map(([a, b]) => projectTile(x + a * extent, y + b * extent));
    }
    return { w, h, step, sy, center, hex };
  }
  function rock(c, x, y, size, tone, shadow, light, seed) {
    const rng = random(seed);
    const a = size,
      b = size * (0.54 + rng() * 0.32);
    poly(c, "rgba(31,33,40,.27)", [
      x - a * 0.6,
      y + 1,
      x + a * 0.6,
      y - b * 0.1,
      x + a * 1.4,
      y + b * 0.23,
      x + a * 0.05,
      y + b * 0.5,
    ]);
    poly(c, shadow, [
      x - a,
      y,
      x - a * 0.77,
      y - b * 0.66,
      x - a * 0.48,
      y - b * 0.98,
      x + a * 0.36,
      y - b,
      x + a * 0.78,
      y - b * 0.62,
      x + a,
      y - b * 0.15,
      x + a * 0.72,
      y + b * 0.12,
      x - a * 0.42,
      y + b * 0.17,
    ]);
    poly(c, tone, [
      x - a,
      y,
      x - a * 0.75,
      y - b * 0.65,
      x - a * 0.45,
      y - b,
      x + a * 0.36,
      y - b,
      x + a * 0.52,
      y - b * 0.63,
      x + a * 0.07,
      y - b * 0.45,
      x - a * 0.04,
      y - b * 0.15,
      x - a * 0.45,
      y + b * 0.08,
    ]);
    poly(c, light, [
      x - a * 0.75,
      y - b * 0.64,
      x - a * 0.44,
      y - b,
      x + a * 0.36,
      y - b,
      x + a * 0.15,
      y - b * 0.78,
      x - a * 0.31,
      y - b * 0.8,
    ]);
    if (size > 6)
      line(c, shadow, [
        x - a * 0.36,
        y - b * 0.44,
        x - a * 0.17,
        y - b * 0.5,
        x - a * 0.02,
        y - b * 0.38,
      ]);
  }
  // Both the editable build and the portable offline page use this loader.
  const artCache = new Map();
  const artRoot = document.currentScript?.src
    ? new URL("art/", document.currentScript.src).href
    : "art/";
  function bitmap(path, optional = false) {
    if (
      optional &&
      !window.SAGA_ASSETS?.[path] &&
      !window.SAGA_ASSET_INDEX?.has?.(path) &&
      !window.SAGA_SPRITE_FRAMES?.includes(path)
    )
      return null;
    let entry = artCache.get(path);
    if (!entry) {
      entry = { ready: false, failed: false, img: new Image() };
      artCache.set(path, entry);
      entry.img.onload = () => {
        entry.ready = true;
      };
      entry.img.onerror = () => {
        entry.failed = true;
      };
      entry.img.src = window.SAGA_ASSETS?.[path] || artRoot + path;
    }
    return entry.ready ? entry.img : null;
  }
  function artId(unit, state) {
    if(window.SagaSignatureCinema?.castArt)return window.SagaSignatureCinema.castArt(state,unit);
    const id = unit.sprite || unit.id;
    if(unit.form&&unit.kit?.transformSprite)return unit.kit.transformSprite;
    if (id === "greatape" && state.tailCut) return "vegeta";
    if (
      !state.exhibition &&
      state.mission?.arcIndex >= 6 &&
      state.mission?.arcIndex <= 8 &&
      ["gohan", "krillin"].includes(id)
    )
      return "namek" + id;
    if (id === "goku") {
      const form =
        unit.form ||
        (unit.team === "hero" && unit.id === "goku" ? state.form : "");
      if (form === "Super Saiyan") return "ssjgoku";
      if (form === "Kaio-ken") return "kaioken";
      if (state.base < 4 && !state.exhibition)
        return state.base === 0 ? "kidgoku" : "kidturtle";
    }
    return id;
  }
  function paintedFighter(id, pose) {
    const stem = "sprites/" + id;
    return (
      (pose !== "idle" && bitmap(stem + "-" + pose + ".webp", true)) ||
      bitmap(stem + ".webp")
    );
  }
  function fieldPath(state) {
    if (state.mission?.field) return state.mission.field;
    const storyArc = state.mission?.arcIndex;
    const arc =
      storyArc >= 6
        ? storyArc
        : ([0, 1, 2, 3, 4, 5, 5, 5][state.base || 0] ?? storyArc ?? 0);
    return "fields/arc" + arc + ".webp";
  }
  function preload(state) {
    if (!state?.units) return;
    bitmap(fieldPath(state));
    for (const u of state.units) {
      const id = artId(u, state);
      for (const pose of ["idle","attack","guard","charge","grapple","pole","pierce","cannoncharge","beam","beamcharge","masenko",
        "crosscut","windup","neutral","volley","throw","flash","vault","kick","awaken"])
        paintedFighter(id, pose);
      if(u.kit?.transform){
        const next=window.SagaLore?.formSprite?.({...u,form:u.kit.transform})||u.kit.transformSprite||u.loreForm?.sprite;
        if(next)for(const pose of ["idle","attack","charge","awaken"])paintedFighter(next,pose);
      }
    }
  }
  const markers = new Map();
  function missingFighterMarker(u) {
    const key = u.team + ":" + u.name;
    if (markers.has(key)) return markers.get(key);
    const marker = surface(64, 64),
      c = marker.getContext("2d"),
      accent = u.team === "hero" ? "#85ded0" : "#f19890";
    poly(c, "#29303c", [32, 3, 60, 19, 60, 46, 32, 62, 4, 46, 4, 19]);
    c.strokeStyle = accent;
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = "#fff1d9";
    c.font = "bold 22px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText((u.name || u.id).slice(0, 2).toUpperCase(), 32, 33);
    markers.set(key, marker);
    return marker;
  }
  function paintedField(c, g, state, field) {
    const { w, h, step, sy } = g,
      iw = field.naturalWidth,
      ih = field.naturalHeight;
    const scale = Math.max(w / iw, h / ih),
      dw = iw * scale,
      dh = ih * scale;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(field, (w - dw) / 2, (h - dh) * 0.22, dw, dh);
    const e = state.mission?.enemy;
    if (e === "pilaf" || e === "greatape") {
      c.fillStyle = e === "pilaf" ? "rgba(49,33,87,.31)" : "rgba(29,34,85,.39)";
      c.fillRect(0, 0, w, h);
    }
    const tint = c.createLinearGradient(0, h * 0.2, 0, h);
    tint.addColorStop(0, "rgba(19,21,32,.025)");
    tint.addColorStop(1, "rgba(20,23,37,.10)");
    c.fillStyle = tint;
    c.fillRect(0, 0, w, h);
    const rub = random(8472 + (state.chapter || 0) * 773);
    const cold = state.mission?.arcIndex === 2 || state.mission?.arcIndex === 3;
    for (const cell of state.cells) {
      const p = g.center(cell.q, cell.r),
        x = p.x,
        y = p.y;
      if (cell.terrain === "water") {
        c.save();
        c.translate(x, y);
        c.scale(step, sy);
        c.beginPath();
        c.moveTo(-0.39, 0.09);
        c.bezierCurveTo(-0.45, -0.12, -0.16, -0.37, 0.01, -0.32);
        c.bezierCurveTo(0.17, -0.38, 0.27, -0.18, 0.38, -0.11);
        c.bezierCurveTo(0.48, 0.11, 0.21, 0.29, 0.08, 0.35);
        c.bezierCurveTo(-0.11, 0.26, -0.31, 0.42, -0.39, 0.09);
        c.closePath();
        const pool = c.createLinearGradient(0, -0.36, 0, 0.36);
        pool.addColorStop(0, "rgba(56,105,113,.75)");
        pool.addColorStop(0.5, "rgba(98,166,164,.67)");
        pool.addColorStop(1, "rgba(146,205,193,.73)");
        c.fillStyle = pool;
        c.fill();
        c.clip();
        c.restore();
        for (let j = 0; j < 3; j++) {
          const wx = x + (rub() - 0.5) * step * 0.44,
            wy = y + (rub() - 0.5) * sy * 0.29;
          line(
            c,
            "rgba(220,238,215,.7)",
            [wx, wy, wx + step * 0.07, wy - 0.6, wx + step * 0.12, wy],
            0.63,
          );
        }
      } else if (cell.terrain === "ridge") {
        rock(
          c,
          x - step * 0.16,
          y + sy * 0.025,
          step * 0.13,
          cold ? "#989fa7" : "#b58c70",
          cold ? "#606a79" : "#7d645c",
          cold ? "#c0c6cd" : "#dfb897",
          cell.q * 11 + cell.r,
        );
        rock(
          c,
          x + step * 0.055,
          y + sy * 0.12,
          step * 0.074,
          cold ? "#9aa2aa" : "#bd9479",
          cold ? "#65717c" : "#89705f",
          cold ? "#c9cbd0" : "#e0be9c",
          cell.q + 76,
        );
      }
      const hex = g.hex(cell.q, cell.r);
      c.beginPath();
      hex.forEach((v, j) => (j ? c.lineTo(v.x, v.y) : c.moveTo(v.x, v.y)));
      c.closePath();
      c.fillStyle =
        (cell.q + cell.r) % 2 === 0
          ? "rgba(251,239,202,.036)"
          : "rgba(28,34,48,.026)";
      c.fill();
      c.strokeStyle = "rgba(43,40,48,.55)";
      c.lineWidth = 0.95;
      c.stroke();
      c.strokeStyle = "rgba(255,231,178,.41)";
      c.lineWidth = 0.42;
      c.stroke();
    }
  }
  const spritePixels = new WeakMap();
  function hitsFighter(body, x, y) {
    const lx = (x - body.x) / (body.face * body.sx),
      ly = (y - body.y) / body.sy;
    const fx = (lx - body.left) / body.width,
      fy = (ly - body.top) / body.height;
    if (fx < -0.055 || fy < -0.045 || fx > 1.055 || fy > 1.045) return false;
    const { sprite } = body;
    let pixels = spritePixels.get(sprite);
    if (!pixels) {
      const width = Math.min(96, sprite.width),
        height = Math.round((sprite.height * width) / sprite.width);
      const sampling = surface(width, height),
        sc = sampling.getContext("2d");
      sc.drawImage(sprite, 0, 0, width, height);
      try {
        pixels = {
          data: sc.getImageData(0, 0, width, height).data,
          width,
          height,
        };
      } catch {
        pixels = { data: null, width, height };
      }
      spritePixels.set(sprite, pixels);
    }
    // Local-file browsers can protect pixel reads of sibling images. A close
    // silhouette approximation still makes the standalone source playable.
    if (!pixels.data) {
      const half = fy < 0.22 ? 0.33 : fy < 0.73 ? 0.48 : 0.39;
      return fy >= 0 && fy <= 1 && Math.abs(fx - 0.5) < half;
    }
    const px = Math.floor(fx * pixels.width),
      py = Math.floor(fy * pixels.height);
    // A small tolerance keeps thin horns, braids and staffs clickable when
    // the CSS canvas and integer mouse coordinates use different scales.
    const tx = clamp(
        Math.ceil((pixels.width * 1.6) / (body.width * body.sx)),
        2,
        6,
      ),
      ty = clamp(
        Math.ceil((pixels.height * 1.6) / (body.height * body.sy)),
        2,
        6,
      );
    for (
      let yy = Math.max(0, py - ty);
      yy <= Math.min(pixels.height - 1, py + ty);
      yy++
    ) {
      for (
        let xx = Math.max(0, px - tx);
        xx <= Math.min(pixels.width - 1, px + tx);
        xx++
      ) {
        if (pixels.data[(yy * pixels.width + xx) * 4 + 3] > 24) return true;
      }
    }
    return false;
  }
  function inside(x, y, points) {
    let yes = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[i],
        b = points[j];
      if (
        a.y > y !== b.y > y &&
        x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
      )
        yes = !yes;
    }
    return yes;
  }
  function mount(canvas, options = {}) {
    const ctx = canvas.getContext("2d", { alpha: false });
    canvas.style.imageRendering = "auto";
    let bg = null,
      g = null,
      state = null,
      ui = {},
      sceneKey = "",
      layoutKey = "",
      hover = null,
      fx = [],
      raf,
      alive = true;
    const hitBodies = [],
      camera = { zoom: 1, x: 0.5, y: 0.5 },
      levels = [1, 1.35, 1.7, 2.1];
    let screenCamera = camera,
      sequence = null,
      threatsByCell = new Map();
    const originalDescription = canvas.getAttribute("aria-description");
    const originalTitle=canvas.getAttribute("title");
    let drag = null,
      skipClick = false;
    let lastPaint = 0;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;
    const pointer = [];
    function cellPoint(id) {
      const coords = String(idOf(id) || "0,0")
        .split(",")
        .map(Number);
      return g.center(coords[0], coords[1]);
    }
    function handPoint(unit, pos, face, pose, override, force=0) {
      if (!unit) return { x: pos.x + face * 8, y: pos.y - 27 };
      const size = unitScale(unit),
        id = artId(unit, state),
        anchor = override || window.SagaSignatureCinema?.anchor?.(id,pose) || (pose==="attack" && attackHands[id]);
      const img = anchor && paintedFighter(id,pose);
      if (!img) return { x: pos.x + face * size * 8, y: pos.y - size * 29 };
      const ratio = img.naturalWidth / img.naturalHeight,
        hh = Math.min(63, 70 / ratio) * size;
      return {
        x: pos.x + face * (anchor[0] - 0.5) * hh * ratio*(1+.06*force),
        y: pos.y + ((anchor[1] - 1) * hh + size)*(1-.025*force),
      };
    }
    function strikeLocation(start,end,size,phase,text){
      const pulse=Math.sin(Math.PI*phase),travel=Math.pow(pulse,1.4)*.78;
      const leap=/Skyfall|Cross-Arm|Div(e|ing)|Vault|Leaping/i.test(text||"")?26:6;
      return {x:mix(start.x,end.x,travel),y:mix(start.y,end.y,travel)-pulse*size*leap};
    }
    function teamSequence(event, t) {
      if (!event) return null;
      const phase = clamp((t - event.start) / event.duration, 0, 1),
        target = cellPoint(event.to);
      const starts = event.members.map((m) => cellPoint(m.cell));
      const tracks = event.members.map((member, i) => {
        const slot=member.slot;
        const origin = starts[i],
          other = starts[1 - i];
        const side = member.style==="grapple" ? Math.sign(target.x-other.x)||1 :
          origin.x === other.x ? (slot ? -1 : 1) : Math.sign(origin.x - other.x);
        const gap = member.style === "grapple" ? 0.38 : 0.64;
        const flank = {
          x: target.x + side * g.step * gap,
          y: target.y + (member.style==="grapple" ? -.04 : slot ? .18 : -.16) * g.sy,
        };
        const distance = Math.hypot(flank.x - origin.x, flank.y - origin.y);
        const lift = Math.min(
          g.step * (member.style==="grapple" ? .15 : slot ? .55 : .80),
          distance * 0.35 + g.sy * 0.4,
        );
        function path(v) {
          return {
            x: mix(origin.x, flank.x, v),
            y: mix(origin.y, flank.y, v) - Math.sin(v * Math.PI) * lift,
          };
        }
        const start = member.style==="grapple"?.10:slot?.24:.17;
        const travel =
          !member.dash ? 0 : event.still ? .96
            : Math.min(
                ease(during(phase, start, 0.61 + i * 0.05)),
                1 - ease(during(phase, 0.76, 0.98)),
              );
        const pos = path(travel),
          face = Math.sign(target.x - pos.x) || -side;
        const unit = state.units.find((u) => u.id === member.id),
          size = unit ? unitScale(unit) : 1;
        const pose =
          event.still || (phase > 0.28 && phase < 0.84)
            ? member.attackPose
            : phase < 0.28
              ? member.windupPose
              : "idle";
        const hand = handPoint(unit, pos, face, pose,pose===member.attackPose?member.anchor:null);
        return {
          ...member,
          unit,
          origin,
          pos,
          hand,
          path,
          travel,
          face,
          size,
          pose,
          index: slot,
        };
      });
      const victim = state.units.find((u) => u.cell === event.to);
      const aim = {
        x: target.x,
        y: target.y - (victim ? unitScale(victim) : 1) * 27,
      };
      return { event, phase, target, aim, tracks };
    }
    function stagedCamera(scene) {
      if (!scene || scene.event.still || scene.event.manualCamera)
        return camera;
      const points = [scene.aim, ...scene.tracks.map((tr) => tr.origin)],
        padX = g.step * 0.65,
        padY = g.step * 0.55;
      const left = Math.min(...points.map((p) => p.x)) - padX,
        right = Math.max(...points.map((p) => p.x)) + padX;
      const top = Math.min(...points.map((p) => p.y)) - padY * 2.55,
        bottom = Math.max(...points.map((p) => p.y)) + padY;
      const fit = clamp(
        Math.min(
          (g.w * 0.86) / (right - left),
          (g.h * 0.76) / (bottom - top),
          camera.zoom * 1.23,
        ),
        1,
        2.1,
      );
      const edge = 0.5 / fit,
        cx = clamp((left + right) / 2 / g.w, edge, 1 - edge),
        cy = clamp((top + bottom) / 2 / g.h, edge, 1 - edge);
      const blend =
        ease(during(scene.phase, 0, 0.24)) *
        (1 - ease(during(scene.phase, 0.78, 0.99)));
      return {
        zoom: mix(camera.zoom, fit, blend),
        x: mix(camera.x, cx, blend),
        y: mix(camera.y, cy, blend),
      };
    }
    function clampCamera() {
      const pad = 0.5 / camera.zoom;
      camera.x = clamp(camera.x, pad, 1 - pad);
      camera.y = clamp(camera.y, pad, 1 - pad);
      canvas.style.touchAction = camera.zoom > 1 ? "none" : "manipulation";
    }
    function cameraPoint(x, y) {
      return {
        x: (x / g.w - screenCamera.x) * screenCamera.zoom + 0.5,
        y: (y / g.h - screenCamera.y) * screenCamera.zoom + 0.5,
      };
    }
    function setZoom(value, anchor = { x: 0.5, y: 0.58 }) {
      for (const event of fx)
        if (event.type === "team") event.manualCamera = true;
      screenCamera = camera;
      const next = clamp(Number(value) || 1, levels[0], levels.at(-1));
      const wx = camera.x + (anchor.x - 0.5) / camera.zoom,
        wy = camera.y + (anchor.y - 0.5) / camera.zoom;
      camera.zoom = next;
      camera.x = wx - (anchor.x - 0.5) / next;
      camera.y = wy - (anchor.y - 0.5) / next;
      clampCamera();
      options.onZoom?.(next);
      return next;
    }
    function zoomBy(direction, anchor) {
      const next =
        direction > 0
          ? levels.find((z) => z > camera.zoom + 0.01)
          : [...levels].reverse().find((z) => z < camera.zoom - 0.01);
      return setZoom(next ?? camera.zoom, anchor);
    }
    function relativePoint(e) {
      const b = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - b.left) / b.width,
        y: (e.clientY - b.top) / b.height,
      };
    }
    function slotAt(e, inspectAll = false) {
      if (!g || !state) return null;
      const point = relativePoint(e);
      const x = (screenCamera.x + (point.x - 0.5) / screenCamera.zoom) * g.w,
        y = (screenCamera.y + (point.y - 0.5) / screenCamera.zoom) * g.h;
      // Units occupy tall sprite bounds. During movement, prioritize the cell
      // under the pointer so a sprite never blocks a legal destination.
      if (inspectAll || ui.mode !== "move") {
        const topFirst = hitBodies.slice().reverse();
        const targetCells = new Set((ui.targets || []).map(idOf));
        const candidates =
          !inspectAll && ui.mode === "attack"
            ? topFirst.filter((body) => targetCells.has(body.cell))
            : topFirst;
        const body = candidates.find((body) => hitsFighter(body, x, y));
        if (body) return body.cell;
      }
      for (const cell of state.cells)
        if (inside(x, y, g.hex(cell.q, cell.r))) return cell.id;
      return null;
    }
    function hoverDescription(id) {
      const cell=state?.cells?.find(c=>c.id===id),unit=state?.units?.find(u=>u.cell===id&&u.hp>0);
      return cell?.opTile||cell?.opSpawn||cargoName(unit)?describeCell(state,id):"";
    }
    function updateObjectiveTitle(){
      const detail=hoverDescription(hover);
      if(detail)canvas.title=detail;else if(originalTitle!==null)canvas.title=originalTitle;else canvas.removeAttribute("title");
      if(!fx.some(f=>f.type==="team"||f.type==="reinforcement")){
        if(detail)canvas.setAttribute("aria-description",detail);
        else if(originalDescription)canvas.setAttribute("aria-description",originalDescription);
        else canvas.removeAttribute("aria-description");
      }
      return detail;
    }
    function hoverChange(id, inform = true) {
      if (hover === id) return;
      hover = id;
      const detail=updateObjectiveTitle();
      canvas.style.cursor = id
        ? "pointer"
        : camera.zoom > 1
          ? "grab"
          : "default";
      if (inform) {
        const c = state?.cells.find((c) => c.id === id);
        options.onHover?.(c?.q ?? null, c?.r ?? null, detail);
      }
    }
    function bind(name, cb, opts) {
      canvas.addEventListener(name, cb, opts);
      pointer.push([name, cb]);
    }
    function inspectAt(id) {
      const fighter = state?.units.find(u => u.hp > 0 && u.cell === id);
      return !!(fighter && options.onInspect?.(fighter.id));
    }
    bind("contextmenu", e => {
      if (inspectAt(slotAt(e, true))) {
        e.preventDefault();
        skipClick = true;
      }
    });
    bind("pointerdown", (e) => {
      skipClick = false;
      if (camera.zoom <= 1 || e.button !== 0) return;
      drag = {
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        cx: camera.x,
        cy: camera.y,
        moved: false,
      };
    });
    bind("pointermove", (e) => {
      if (drag && e.pointerId === drag.pointer) {
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 4) {
          drag.moved = true;
          for (const event of fx)
            if (event.type === "team") event.manualCamera = true;
          screenCamera = camera;
          canvas.setPointerCapture?.(e.pointerId);
          canvas.style.cursor = "grabbing";
        }
        if (drag.moved) {
          const b = canvas.getBoundingClientRect();
          camera.x = drag.cx - dx / (b.width * camera.zoom);
          camera.y = drag.cy - dy / (b.height * camera.zoom);
          clampCamera();
          return;
        }
      }
      hoverChange(slotAt(e));
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      skipClick = drag.moved;
      if (drag.moved && canvas.hasPointerCapture?.(e.pointerId))
        canvas.releasePointerCapture(e.pointerId);
      drag = null;
      canvas.style.cursor = hover
        ? "pointer"
        : camera.zoom > 1
          ? "grab"
          : "default";
    }
    bind("pointerup", endDrag);
    bind("pointercancel", endDrag);
    bind(
      "wheel",
      (e) => {
        if (!e.ctrlKey && !e.metaKey && document.activeElement !== canvas)
          return;
        e.preventDefault();
        zoomBy(-Math.sign(e.deltaY), relativePoint(e));
      },
      { passive: false },
    );
    bind("keydown", (e) => {
      if (e.key.toLowerCase() === "i" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const active = state?.units.find(u => u.id === state.active);
        if (inspectAt(hover) || inspectAt(active?.cell)) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      if (e.key === "+" || e.key === "=" || e.key === "-") {
        e.preventDefault();
        zoomBy(e.key === "-" ? -1 : 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        setZoom(1);
      }
    });
    bind("pointerleave", () => hoverChange(null));
    bind("click", (e) => {
      if (skipClick) {
        skipClick = false;
        return;
      }
      const id = slotAt(e);
      if (id) {
        const [q, r] = id.split(",").map(Number);
        hoverChange(id,false);
        options.onCell?.(q, r, describeCell(state,id));
      }
    });
    function setState(next, settings = {}) {
      const changed =
        !state ||
        state.chapter !== next?.chapter ||
        state.mission?.enemy !== next?.mission?.enemy;
      state = next;
      ui = settings || {};
      if(hover)updateObjectiveTitle();
      threatsByCell = new Map();
      const liveThreats = Array.isArray(next?.threats)
        ? window.DBEngine?.intent(next)?.threats || next.threats
        : [];
      for (const attack of liveThreats) {
        if (attack.heal) continue;
        for (const cell of attack.targets || []) {
          if (!threatsByCell.has(cell)) threatsByCell.set(cell, []);
          threatsByCell.get(cell).push(attack);
        }
      }
      layoutKey = (next?.cells || [])
        .map((c) => c.id + ":" + c.terrain)
        .join("|");
      if (changed) {
        sequence = null;
        screenCamera = camera;
        if (originalDescription)
          canvas.setAttribute("aria-description", originalDescription);
        else canvas.removeAttribute("aria-description");
        fx = [];
        hover = null;
        updateObjectiveTitle();
        sceneKey = "";
        hitBodies.length = 0;
        setZoom(1);
        preload(next);
      }
    }
    const lengths = {
      move: 380,
      strike: 480,
      beam: 680,
      blast: 530,
      charge: 540,
      focus: 540,
      guard: 450,
      transform: 960,
      hit: 570,
      heal: 590,
      miss: 440,
      ko: 720,
      objective: 480,
      reinforcement: 780,
      team: 1460,
    };
    function play(event, settings = {}) {
      if (Array.isArray(event))
        return Math.max(0, ...event.map((e) => play(e, settings)));
      if (!event || !(event.type in lengths)) return 0;
      const actor = event.actor || event.unit,
        name = event.text || "";
      const unit=state?.units.find(u=>u.id===actor),sig=window.SagaSignatureCinema;
      const cast=unit && ["strike","blast","beam"].includes(event.type) && sig?.mapPart(unit,event);
      const published=cast&&sig.style(cast.tag);
      // A forecast can cover several cells. Its visuals follow the actual
      // technique: Yamcha's wolf strike and Nam's falling cross use contact.
      const physical =
        actor === "yamcha" ||
        /Wolf Fang|Rasengan|Chidori|Palm Strike|Palm Sweep|Skyfall|Cross-Arm Dive|Afterimage Kick|Boxing Hook|Hidden Blade|Wingbeat|Tail Sweep|Ground Pound|Crushing Palm|Four Arms|Diving Claw|Leaping Palm|Giant Stomp|Ape Stomp/i.test(
          name,
        );
      let type = event.type;
      if (["beam", "blast"].includes(type)) {
        if (physical) type = "strike";
        else if (
          /Kamehameha|Special Beam Cannon|Destructo Disc|Galick Gun|Mouth Cannon|Tri-Beam/.test(
            name,
          )
        )
          type = "beam";
      }
      if(cast?.map && styles[cast.map] && !event.nonDamaging && (published?.map || cast.tag==="clones"))
        type=styles[cast.map][1]==="dash"?"strike":event.type;
      const still = reduce || !!settings.fast;
      if(type==="reinforcement"){
        const message=event.text||"Reinforcements arrive.";
        canvas.setAttribute("aria-description",message);
        options.onAnnounce?.(message);
      }
      const normalTime =
        /Spirit Bomb/.test(name) && type === "blast" ? 770 : lengths[type];
      const now = options.clock?.now() ?? performance.now(),
        duration = settings.fast
          ? 85
          : reduce
            ? Math.min(270, normalTime)
            : normalTime;
      if (type === "team") {
        fx = fx.filter((e) => e.type !== "team");
        const techniques = finishers[event.technique] || {};
        const members = [event.actor, event.partner].map((id, index) => {
          const unit = state?.units.find((u) => u.id === id);
          const key = unit?.fighterId || unit?.sprite || id;
          const sig=window.SagaSignatureCinema;
          const part=unit&&sig?.teamPart(event.technique,unit,event.formation);
          const cast=part&&sig.mapPart(unit,event,part);
          const fallback =
            event.formation === "crossfire" ||
            (event.formation === "tandem" && index === 1)
              ? "burst"
              : "strike";
          const role=cast?.map || techniques[key] || fallback;
          const style=Object.hasOwn(styles,role)?role:fallback;
          const skin=unit&&artId(unit,state);
          return {
            id,
            slot:part?.slot??index,
            tag:cast?.tag,
            attackPose:part?sig.attackPose(skin,cast.tag,cast.name,part):"attack",
            windupPose:part?sig.windupPose(skin,cast.tag):"charge",
            anchor:cast?.anchor,
            name: unit?.name || id || "Partner",
            cell:
              idOf(index ? event.partnerFrom : event.from) ||
              unit?.cell ||
              idOf(event.to),
            style,
            color: styles[style][0],
            dash: styles[style][1] === "dash",
          };
        });
        const announcement =
          event.text ||
          members.map((m) => m.name).join(" and ") +
            " use " +
            (event.technique || "Tag-Team Rush") +
            ".";
        canvas.setAttribute("aria-description", announcement);
        options.onAnnounce?.(announcement);
        fx.push({
          ...event,
          type,
          still,
          members,
          start: now,
          duration,
          actor,
          from: members[0].cell,
          partnerFrom: members[1].cell,
          to: idOf(event.to) || members[0].cell,
        });
        return duration;
      }
      fx.push({
        ...event,
        visualTag:cast?.tag,
        mapRole:cast?.map,
        actionPose:cast&&sig.attackPose(artId(unit,state),cast.tag,cast.name),
        anchor:cast?.anchor,
        type,
        start: now,
        still,
        duration,
        actor,
        from: idOf(event.from),
        to: idOf(event.to),
      });
      return duration;
    }
    function unitScale(u) {
      const scale = clamp(g.step / 53, 0.53, 1.5);
      const large = {
        greatape: 1.4,
        pilaf: 1.1,
        metallitron: 1.13,
        drum: 1.12,
        giran: 1.14,
        nappa: 1.1,
        saibaman: 0.81,
        gohan: 0.86,
        puar: 0.68,
        powerball: 0.74,
      };
      if (u.id === "greatape" && state.tailCut) return scale;
      return (
        scale *
        (large[u.sprite || u.id] ||
          (u.id === "piccolojr" && state.giant ? 1.38 : 1))
      );
    }
    function drawHex(cell, fill, border, width = 1, gap = 0.91) {
      const points = g.hex(cell.q, cell.r, gap);
      poly(
        ctx,
        fill,
        points.flatMap((p) => [p.x, p.y]),
      );
      if (border) {
        ctx.lineWidth = width;
        ctx.strokeStyle = border;
        ctx.stroke();
      }
    }
    function objectiveTag(text,x,y,col,font,maxWidth=Infinity){
      ctx.font="800 "+font+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
      if(ctx.measureText(text).width>maxWidth){
        while(text.length>1&&ctx.measureText(text+"…").width>maxWidth)text=text.slice(0,-1);
        text+="…";
      }
      const w=ctx.measureText(text).width+font*.68,h=font*1.34;
      ctx.fillStyle="rgba(23,30,41,.95)";ctx.fillRect(x-w/2,y-h/2,w,h);
      ctx.fillStyle=col;ctx.fillRect(x-w/2,y+h/2-1,w,1.2);ctx.fillText(text,x,y-.2);
    }
    function rescueIcon(x,y,r,col){
      ellipse(ctx,col,x,y-r*.40,r*.29,r*.29);
      poly(ctx,col,[x-r*.65,y+r*.55,x-r*.52,y+r*.16,x-r*.28,y-r*.02,x+r*.28,y-r*.02,x+r*.52,y+r*.16,x+r*.65,y+r*.55]);
    }
    function paintObjective(cell,p,t,occupied){
      const op=operationInfo(state,cell),radius=clamp(g.step*.19,5,12);
      ctx.save();
      if(op){
        drawHex(cell,op.kind==="relay"?(op.live?"rgba(52,143,115,.22)":"rgba(185,121,48,.20)"):"rgba(58,113,117,.19)",op.col,1.4,.88);
        // Foreground badges stay inside their hex. Moving always selects
        // terrain, including the ground beneath a passenger or relay marker.
        const x=p.x+(occupied?g.step*.29:0),y=p.y+(occupied?g.sy*.14:0);
        const r=occupied?radius*.72:radius;
        if(op.kind==="relay"){
          ellipse(ctx,"rgba(27,35,43,.94)",x,y,r*1.24,r*.79);
          ctx.strokeStyle=op.col;ctx.lineWidth=1.35;ctx.beginPath();ctx.ellipse(x,y,r*1.24,r*.79,0,0,TAU);ctx.stroke();
          ctx.fillStyle=op.col;ctx.font="900 "+clamp(r*1.45,8,16)+"px system-ui";
          ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(op.badge,x,y);
          if(op.live)line(ctx,"#efffe3",[x+r*.77,y-r*.65,x+r*1.02,y-r*.42,x+r*1.48,y-r*1.02],1.5);
        }else if(op.kind==="ice"){
          if(op.live){
            const sway=reduce?0:Math.sin(t*.0016+cell.q)*r*.12;
            poly(ctx,"rgba(156,223,250,.55)",[x-r*.56,y+r*.7,x-r*.47,y-r*.62+sway,x+r*.09,y-r*1.17+sway,x+r*.56,y-r*.47,x+r*.4,y+r*.71]);
            line(ctx,"#e0fbff",[x-r*.39,y+r*.4,x-r*.18,y-r*.53+sway,x+r*.05,y-r*.9+sway],1.2);
          }else line(ctx,op.col,[x-r*.65,y+r*.45,x-r*.21,y+r*.11,x+r*.04,y+r*.44,x+r*.63,y+r*.14],1.4);
        }else if(op.kind==="extraction"){
          const a=r*.94,b=r*.66;
          poly(ctx,"rgba(21,46,52,.88)",[x-a,y+b,x-a,y-b,x-a*.6,y-b*1.5,x+a*.65,y-b*1.5,x+a,y-b,x+a,y+b]);
          line(ctx,op.col,[x-a,y+b,x-a,y-b,x-a*.60,y-b*1.5,x+a*.65,y-b*1.5,x+a,y-b,x+a,y+b],1.8);
          for(const shift of [-.23,.20])line(ctx,op.col,[x+(shift-.2)*r,y-r*.31,x+(shift+.12)*r,y,x+(shift-.2)*r,y+r*.31],1.45);
          if(!occupied)objectiveTag("EXIT",x,y+r*.99,op.col,clamp(g.step*.13,6.2,9));
        }else{
          ellipse(ctx,"#333440",x,y,r*1.03,r*.94);
          const stem=cell.opTile.sprite,portrait=/^[a-z0-9_-]+$/i.test(stem||"")?bitmap("faces/"+stem+".webp",true):null;
          if(portrait){
            ctx.save();ctx.beginPath();ctx.arc(x,y,r*.78,0,TAU);ctx.clip();ctx.drawImage(portrait,x-r*.78,y-r*.78,r*1.56,r*1.56);ctx.restore();
          }else rescueIcon(x,y,r,op.col);
          ctx.strokeStyle=op.col;ctx.lineWidth=1.25;ctx.beginPath();ctx.arc(x,y,r*.91,0,TAU);ctx.stroke();
          if(!occupied)objectiveTag(op.kind==="prison"?"PRISON":"SOS",x,y+r*1.10,op.col,clamp(g.step*.13,6.2,9));
        }
      }
      if(cell.opSpawn){
        const col="#ffab87",s=clamp(g.step*.15,4.8,9),x=p.x-(op||occupied?g.step*.25:0),y=p.y-(op||occupied?g.sy*.13:0);
        // An incoming wave shares the forecast but is distinct from damage
        // hatching: corner dashes and an explicit arrival round.
        ctx.save();ctx.setLineDash([3,2.6]);drawHex(cell,"rgba(117,53,76,.16)",col,1.25,.98);ctx.restore();
        const moving=reduce?0:Math.sin(t*.003)*.5;
        line(ctx,col,[x-s*.58,y-s+moving,x,y-s*.65+moving,x+s*.58,y-s+moving],1.45);
        objectiveTag("R"+cell.opSpawn.round,x,y+s*.12,col,clamp(s*1.13,7,11));
      }
      ctx.restore();
    }
    function markings(t) {
      const targets = new Set((ui.targets || []).map(idOf)),
        threats = new Set((ui.threats || []).map(idOf));
      const isMove = ui.mode === "move",
        targetCol = isMove ? "#a9e0c6" : "#ffd588";
      for (const cell of state.cells) {
        const p = g.center(cell.q, cell.r);
        if (threats.has(cell.id)) {
          drawHex(cell, "rgba(178,38,61,.43)", "#f38376", 1.05, 0.93);
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = "rgba(255,164,141,.40)";
          ctx.lineWidth = 0.9;
          for (let x = p.x - g.step; x < p.x + g.step; x += 6) {
            ctx.beginPath();
            ctx.moveTo(x, p.y + g.sy);
            ctx.lineTo(x + g.sy * 2, p.y - g.sy);
            ctx.stroke();
          }
          ctx.restore();
          const ex = p.x + g.step * 0.31,
            ey = p.y + g.sy * 0.11;
          const count = threatsByCell.get(cell.id)?.length || 1;
          if (count > 1) {
            ctx.save();
            ctx.fillStyle = "#4a2434";
            ctx.fillRect(ex - 4, ey - 5, 10, 8);
            ctx.font = "bold 7px system-ui";
            ctx.textAlign = "center";
            ctx.fillStyle = "#ffead3";
            ctx.fillText("×" + count, ex + 1, ey + 1);
            ctx.restore();
          } else {
            rect(ctx, "#ffbe9e", ex, ey - 3, 1, 3);
            rect(ctx, "#ffbe9e", ex, ey + 1, 1, 1);
          }
        }
        if (targets.has(cell.id)) {
          drawHex(
            cell,
            isMove ? "rgba(53,136,119,.40)" : "rgba(209,153,67,.29)",
            isMove ? "#92bdab" : "#f8c67d",
            0.95,
            0.91,
          );
          if (isMove) {
            poly(ctx, "#a9dcc6", [
              p.x - 2,
              p.y,
              p.x,
              p.y - 1,
              p.x + 2,
              p.y,
              p.x,
              p.y + 1,
            ]);
          } else {
            for (const sign of [-1, 1])
              line(ctx, "#ffdd9a", [
                p.x + sign * g.step * 0.3,
                p.y - 3,
                p.x + sign * g.step * 0.34,
                p.y,
                p.x + sign * g.step * 0.3,
                p.y + 3,
              ]);
          }
        }
        if(cell.opTile||cell.opSpawn)paintObjective(cell,p,t,state.units.some(u=>u.hp>0&&u.cell===cell.id));
        if (cell.special && !cell.spent && !cell.opTile) {
          if (cell.special === "switch") {
            poly(ctx, "#55475b", [
              p.x - 8,
              p.y,
              p.x,
              p.y - 3,
              p.x + 8,
              p.y,
              p.x,
              p.y + 3,
            ]);
            line(ctx, "#f6c065", [p.x - 5, p.y, p.x, p.y - 1, p.x + 5, p.y]);
          } else if (cell.special === "exit") {
            drawHex(cell, "rgba(61,176,137,.23)", "#a6f4bd", 1.35, 0.91);
            for (const shift of [-3, 2])
              line(
                ctx,
                "#dcffcf",
                [
                  p.x + shift - 1,
                  p.y - 3,
                  p.x + shift + 2,
                  p.y,
                  p.x + shift - 1,
                  p.y + 3,
                ],
                1.6,
              );
          } else {
            ellipse(ctx, "#d2b26f", p.x, p.y - 1, 4, 2);
            rect(ctx, "#ffdf8e", p.x, p.y - 3, 2, 2);
          }
        }
        if (hover === cell.id) {
          const color = targets.has(cell.id) ? targetCol : "#ffedc4";
          drawHex(cell, "rgba(255,236,190,.12)", color, 1.5, 0.97);
        }
      }
      if (!sequence && hover && threats.has(hover)) {
        const marked = cellPoint(hover);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        for (const attack of threatsByCell.get(hover) || []) {
          const unit = state.units.find(
            (u) => u.id === attack.actor && u.hp > 0,
          );
          if (!unit) continue;
          const from = cellPoint(unit.cell);
          ctx.strokeStyle = "rgba(255,212,163,.82)";
          ctx.beginPath();
          ctx.moveTo(from.x, from.y + 2);
          ctx.lineTo(marked.x, marked.y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    function aura(x, y, s, t, col, h = 41) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      for (let layer = 0; layer < 2; layer++) {
        const size = layer ? 0.74 : 1;
        const pts = [
          -15,
          0,
          -20,
          -9,
          -16,
          -7,
          -20,
          -23,
          -14,
          -19,
          -16,
          -33,
          -11,
          -27,
          -9,
          -42,
          -5,
          -36,
          -2,
          -h - 9,
          2,
          -h,
          7,
          -h - 5,
          8,
          -31,
          14,
          -38,
          12,
          -23,
          19,
          -30,
          16,
          -15,
          22,
          -18,
          17,
          -5,
          12,
          0,
        ];
        for (let i = 0; i < pts.length; i += 2) {
          pts[i] = pts[i] * size;
          pts[i + 1] = (pts[i + 1] + Math.sin(t * 0.013 + i) * 1.7) * size;
        }
        ctx.globalAlpha = layer ? 0.23 : 0.33;
        poly(ctx, col, pts);
      }
      ctx.restore();
    }
    function fighter(u, t) {
      const mine = fx.filter((f) => f.actor === u.id),
        ongoing = mine.filter((f) => t >= f.start);
      const find = (type) => ongoing.find((f) => f.type === type),
        phase = (f) => clamp((t - f.start) / f.duration, 0, 1);
      const ko = find("ko"),
        hurt = find("hit"),
        attack = ongoing.find((f) =>
          ["strike", "beam", "blast"].includes(f.type),
        );
      if (u.hp <= 0 && !ko && !hurt) return;
      let { x, y } = cellPoint(u.cell),
        move = find("move"),
        dx = 0,
        dy = 0;
      const s = unitScale(u);
      const peer = state.units
        .filter((v) => v.team !== u.team && v.hp > 0)
        .sort(
          (a, b) =>
            Math.abs(cellPoint(a.cell).x - x) -
            Math.abs(cellPoint(b.cell).x - x),
        )[0];
      let face = peer ? Math.sign(cellPoint(peer.cell).x - x) : 0;
      if (attack) {
        const a = cellPoint(attack.from),
          b = cellPoint(attack.to);
        face = Math.sign(b.x - a.x) || face;
        x = a.x;
        y = a.y;
      }
      face = face || (u.team === "enemy" ? -1 : 1);
      if (move) {
        const a = cellPoint(move.from),
          b = cellPoint(move.to),
          pr = phase(move),
          k = pr * pr * (3 - 2 * pr);
        x = mix(a.x, b.x, k);
        y = mix(a.y, b.y, k);
        dy -= Math.sin(pr * Math.PI) * s * 13;
        if (!attack) face = Math.sign(b.x - a.x) || face;
      }
      if (attack && attack.type !== "strike") {
        const a = cellPoint(attack.from);
        x = a.x;
        y = a.y;
        dy = 0;
      }
      if (attack?.type === "strike") {
        const a = cellPoint(attack.from),
          b = cellPoint(attack.to),
          pos=strikeLocation(a,b,s,attack.still?.55:phase(attack),attack.text);
        x=pos.x;y=pos.y;
      }
      if (hurt) {
        dx += Math.sin(phase(hurt) * 24) * (1 - phase(hurt)) * 3;
      }
      const charge = ongoing.find(
          (f) => f.type === "charge" || f.type === "focus",
        ),
        transform = find("transform");
      const guardAtFeet = fx.find((f) => f.type === "guard" && f.to === u.cell);
      const allyCast = ongoing.find(
        (f) => ["guard", "heal"].includes(f.type) && f.to !== u.cell,
      );
      const arrival=find("reinforcement");
      if(arrival&&!arrival.still){
        const v=phase(arrival),eased=ease(during(v,0,.69)),dest=cellPoint(arrival.to);
        const from=arrival.from&&arrival.from!==arrival.to?cellPoint(arrival.from):dest;
        x=dest.x+clamp(from.x-dest.x,-g.step,g.step)*(1-eased);
        y=dest.y+clamp(from.y-dest.y,-g.sy,g.sy)*(1-eased);
        dy-=(1-eased)*g.step*.66;
      }
      const track = sequence?.tracks.find((tr) => tr.id === u.id);
      if(track?.style==="hidden")return;
      if (track) {
        x = track.pos.x;
        y = track.pos.y;
        dx = 0;
        dy = 0;
        face = track.face;
      }
      let id=artId(u,state);
      if(transform && !transform.still && phase(transform)<.48 && transform.formChange?.fromSprite){
        const old=transform.formChange.fromSprite;
        id=window.SagaSignatureCinema?.castArt(state,{...u,form:null,sprite:old,lore:null},null)||old;
      }
      const
        empowered = id === "kaioken" || id === "ssjgoku";
      const golden = id === "ssjgoku";
      const redFlare=state.wavesDirector && u.fighterId==="geninnaruto" && state.wavesDirector.flareThrough>=state.round;
      if (charge || transform || empowered || redFlare) {
        aura(
          x,
          y,
          s,
          t,
          redFlare?"#ff4b45":golden
            ? "#ffd64c"
            : empowered || (transform && u.id === "goku")
              ? "#ff3c54"
              : "#ffe9ab",
          42,
        );
        if (empowered) {
          ctx.save();
          ctx.globalAlpha = 0.73;
          for (let i = 0; i < 7; i++) {
            const k = (t * 0.00085 + i * 0.161) % 1,
              side = i % 2 ? -1 : 1;
            const xx = x + side * s * (12 + k * 4),
              yy = y - k * 44 * s;
            line(
              ctx,
              golden ? "#fff1a0" : "#ff7375",
              [xx, yy + 3 * s, xx + side * s, yy],
              1,
            );
          }
          ctx.restore();
        }
      }
      const active = state.active === u.id && state.phase === "player",
        teamColor = u.team === "enemy" ? "#f07979" : "#74d9cf";
      const ringWidth = Math.min(17 * s, g.step * 0.39);
      ellipse(ctx, "rgba(22,24,40,.55)", x, y + 1, ringWidth, 4.3 * s);
      if (!sequence) {
        ctx.strokeStyle = active ? "#ffcf70" : teamColor;
        ctx.lineWidth = active ? 1.65 : 1.05;
        ctx.beginPath();
        ctx.ellipse(x, y + 1, ringWidth, 4.2 * s, 0, 0, TAU);
        ctx.stroke();
        if (active) {
          const offset = ringWidth + 4 * s;
          for (const side of [-1, 1])
            poly(ctx, "#ffdc91", [
              x + side * offset,
              y + 1,
              x + side * (offset + 3 * s),
              y - 1 * s,
              x + side * (offset + 3 * s),
              y + 3 * s,
            ]);
        }
        if (u.guard || guardAtFeet) {
          ctx.strokeStyle = "rgba(160,232,230,.85)";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(x, y - 22 * s, 15 * s, 22 * s, 0, -1.3, 0.92);
          ctx.stroke();
        }
      }
      const pose = track
        ? track.pose
        : attack
          ? attack.actionPose||"attack"
          : u.guard || guardAtFeet
            ? "guard"
            : transform && ["futuretrunks","teengohan"].includes(u.fighterId) ? "awaken"
            : charge || transform || allyCast
              ? "charge"
              : "idle";
      const painted = paintedFighter(id, pose);
      if (!painted && !artCache.get("sprites/" + id + ".webp")?.failed) return;
      const sprite = painted || missingFighterMarker(u);
      const idle = reduce
        ? 0
        : Math.sin(t * 0.003 + u.cell.charCodeAt(0) * 0.65) * 0.75 * s;
      const drawX = Math.round(x + dx),
        drawY = Math.round(y + dy + idle);
      let height = 22,
        width = 22,
        top = -26,
        left = -11;
      // ImageGen cutouts are cropped to the fighter's full body. Preserve its
      // proportions and keep even outstretched attacks inside a readable area.
      if (painted) {
        const ratio = sprite.naturalWidth / sprite.naturalHeight;
        height = Math.min(63, 70 / ratio);
        width = ratio * height;
        left = -width / 2;
        top = -height + 1;
      }
      const force = attack ? Math.sin(Math.PI * phase(attack)) : 0;
      const sx = s * (1 + (painted ? 0.06 : 0) * force),
        sy = s * (1 - (painted ? 0.025 : 0) * force);
      if (u.hp > 0)
        hitBodies.push({
          sprite,
          cell: u.cell,
          x: drawX,
          y: drawY,
          face,
          sx,
          sy,
          left,
          top,
          width,
          height,
        });
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(face * sx, sy);
      if(arrival&&!arrival.still)ctx.globalAlpha=clamp(phase(arrival)*4,.15,1);
      ctx.imageSmoothingEnabled = !!painted;
      ctx.imageSmoothingQuality = "high";
      if (!u.leader && /afterimage/i.test(u.name || "")) {
        ctx.save();
        ctx.globalAlpha = 0.17;
        ctx.drawImage(sprite, left - 4, top + 1, width, height);
        ctx.restore();
        ctx.globalAlpha = 0.7;
        ctx.filter = "saturate(.72) brightness(1.12)";
      }
      if (ko) {
        const p = phase(ko);
        ctx.rotate(-0.9 * p);
        ctx.globalAlpha = Math.max(0.1, 1 - p);
      }
      if (hurt && phase(hurt) < 0.7 && Math.floor(phase(hurt) * 12) % 2 === 0)
        ctx.filter = "brightness(1.7)";
      if (attack && attack.type === "strike") {
        ctx.save();
        ctx.globalAlpha = 0.19;
        ctx.drawImage(sprite, left - 7, top + 1, width, height);
        ctx.restore();
        if (painted) ctx.rotate(0.1 * force);
      } else if (painted && move)
        ctx.rotate(0.05 * Math.sin(phase(move) * Math.PI));
      else if (painted && u.guard) ctx.rotate(-0.035);
      ctx.drawImage(sprite, left, top, width, height);
      ctx.restore();
      if (u.hp > 0 && !sequence) {
        const bar = Math.round(26 * s),
          barX = x - bar / 2,
          yy = y + 7 * s;
        rect(ctx, "#252632", barX - 1, yy - 1, bar + 2, 4);
        rect(ctx, "#5e5661", barX, yy, bar, 2);
        rect(ctx, teamColor, barX, yy, (bar * u.hp) / u.maxHp, 2);
        const cargo=cargoName(u);
        if(cargo){
          const r=clamp(5*s,3.6,6.6),bx=barX-r-2,by=yy+1;
          ellipse(ctx,"#352e32",bx,by,r,r);ctx.strokeStyle="#ffcc7f";ctx.lineWidth=1;
          ctx.beginPath();ctx.arc(bx,by,r,0,TAU);ctx.stroke();rescueIcon(bx,by,r*.9,"#ffcf86");
        }
        const occupied=state.cells.find(c=>c.id===u.cell);
        if(occupied?.opTile?.type==="relay"){
          const op=operationInfo(state,occupied),anchor=cellPoint(u.cell);
          ctx.save();objectiveTag(op.badge,anchor.x+g.step*.30,anchor.y+g.sy*.18,op.col,clamp(g.step*.20,7,10));ctx.restore();
        }
        if (
          active ||
          hover === u.cell ||
          (u.leader && state.units.length >= 4)
        ) {
          const label = (String(u.shortName || u.name || u.id)+(cargo?" · "+cargo:"")).toUpperCase(),
            fs = clamp(7.1 * s, 6, 9);
          ctx.save();
          ctx.font = "bold " + fs + "px system-ui";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const tw = ctx.measureText(label).width + 8,
            tx = clamp(x, tw / 2 + 1, g.w - tw / 2 - 1),
            ty = Math.max(9, y + top * sy - 6);
          ctx.fillStyle = "rgba(20,23,35,.88)";
          ctx.fillRect(tx - tw / 2, ty - fs * 0.72, tw, fs * 1.46);
          ctx.fillStyle = active ? "#ffe0a1" : u.leader ? "#ffc2b0" : "#d5f1e9";
          ctx.fillText(label, tx, ty + 0.5);
          ctx.restore();
        }
      }
    }
    function flightPoint(start, end, v, bend) {
      return {
        x: mix(start.x, end.x, v),
        y: mix(start.y, end.y, v) - 4 * v * (1 - v) * bend,
      };
    }
    function trace(path, lo, hi, color, width) {
      if (hi <= lo) return;
      ctx.beginPath();
      for (let i = 0; i <= 18; i++) {
        const p = path(mix(lo, hi, i / 18));
        if (i) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    function glowOrb(point, size, col) {
      const radius = Math.max(0.4, size);
      const halo = ctx.createRadialGradient(
        point.x,
        point.y,
        0,
        point.x,
        point.y,
        radius * 2,
      );
      halo.addColorStop(0, col + "bb");
      halo.addColorStop(0.42, col + "77");
      halo.addColorStop(1, col + "00");
      ctx.fillStyle = halo;
      ctx.fillRect(
        point.x - radius * 2,
        point.y - radius * 2,
        radius * 4,
        radius * 4,
      );
      ellipse(ctx, col, point.x, point.y, radius, radius);
      ellipse(
        ctx,
        "#fffae9",
        point.x - radius * 0.11,
        point.y - radius * 0.15,
        radius * 0.58,
        radius * 0.58,
      );
    }
    function finishUnderlay(scene) {
      const { phase, tracks, event, aim } = scene;
      const intensity = event.still
        ? 0.45
        : Math.min(
            ease(during(phase, 0, 0.17)),
            1 - ease(during(phase, 0.8, 1)),
          );
      ctx.save();
      ctx.fillStyle = "rgba(16,17,37," + intensity * 0.33 + ")";
      ctx.fillRect(0, 0, g.w, g.h);
      for (const tr of tracks) {
        const { origin, pos, color, size } = tr;
        const radius = (15 + 2 * Math.sin(phase * Math.PI)) * size;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = intensity * 0.85;
        ctx.beginPath();
        ctx.ellipse(origin.x, origin.y + 1, radius, 3.5 * size, 0, 0, TAU);
        ctx.stroke();
        if (event.still) {
          if(["ward","hidden","grapple","flash","echo","mist"].includes(tr.style))continue;
          ctx.setLineDash([3, 4]);
          trace(
            (v) => flightPoint(tr.hand, aim, v, g.sy * (tr.index ? -0.4 : 0.6)),
            0,
            1,
            color,
            1,
          );
          ctx.setLineDash([]);
          continue;
        }
        if (!tr.dash || phase < 0.18 || phase > 0.76) continue;
        const track = (v) => {
          const p = tr.path(v);
          return { x: p.x, y: p.y - 20 * size };
        };
        ctx.globalAlpha = 0.28;
        trace(track, Math.max(0, tr.travel - 0.5), tr.travel, color, 6 * size);
        ctx.globalAlpha = 0.72;
        trace(
          track,
          Math.max(0, tr.travel - 0.38),
          tr.travel,
          color,
          1.6 * size,
        );
        const pic = tr.unit && paintedFighter(artId(tr.unit,state),tr.attackPose||"attack");
        if (!pic) continue;
        const ratio = pic.naturalWidth / pic.naturalHeight,
          hh = Math.min(63, 70 / ratio) * size,
          ww = hh * ratio;
        const clones = tr.style === "clone" || tr.style === "rasengan" ? 3 : 1;
        for (let i = clones; i >= 1; i--) {
          const v = tr.travel - i * 0.16;
          if (v < 0) continue;
          const p = tr.path(v);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(tr.face, 1);
          ctx.globalAlpha = tr.style === "clone" ? 0.48 : 0.2;
          ctx.drawImage(pic, -ww / 2, -hh, ww, hh);
          ctx.restore();
        }
      }
      ctx.restore();
    }
    // The field and the cutaway use the same specialist drawings at their
    // respective sprite scales. The event remains the source of hit results.
    function projectedSignature(tr,scene) {
      const library=window.SagaSignatureCinema;
      if(!library)return false;
      const artistId={flash:"solar-flare",ward:"escort",rocket:"rocket-fist",chain:"chain",mist:"mist",senbon:"senbon",
        ice:"ice-mirrors",water:"water-dragon","tri-beam":"tri-beam",hellzone:"hellzone",echo:"afterimage",
        windmill:"windmill",grapple:"hold",hidden:"hidden-man"}[tr.style];
      const artist=library.style(artistId);
      const custom=library.style(tr.tag)?.mapDraw;
      if(!custom&&!artist&&tr.style!=="clone")return false;
      const sz=tr.size*57,evt=scene.event;
      function body(track){
        const image=track.unit&&paintedFighter(artId(track.unit,state),track.pose||"attack");
        const idle=track.unit&&paintedFighter(artId(track.unit,state),"idle");
        return {unit:track.unit,style:track.tag,slot:track.index,hand:track.hand,x:track.pos.x,y:track.pos.y,
          homeX:track.origin.x,homeY:track.origin.y,height:track.size*57,widthCap:track.size*68,face:track.face,
          image,model:{images:{attack:image,idle}},angle:0,alpha:1};
      }
      const actors=scene.tracks.map(body),a=actors[scene.tracks.indexOf(tr)];
      const victim=state.units.find(u=>u.hp>0&&u.cell===evt.to),dest=cellPoint(evt.to);
      function sprite(c,b,x=b.x,y=b.y,alpha=1){
        if(!b.image||alpha<=0)return;
        const aspect=b.image.naturalWidth/b.image.naturalHeight,hh=Math.min(b.height,b.widthCap/aspect);
        c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(b.angle||0);c.scale(b.face,1);
        c.drawImage(b.image,-hh*aspect/2,-hh,hh*aspect,hh);c.restore();
      }
      const tools={sprite,hand:u=>u.hand,ellipse:(c,x,y,rx,ry,col)=>ellipse(c,col,x,y,rx,ry),
        polygon:(c,pts,col)=>poly(c,col,pts.flatMap(p=>[p.x,p.y])),
        stroke:(c,pts,col,w)=>line(c,col,pts.flatMap(p=>[p.x,p.y]),w),
        ribbon:(c,start,end,lo,hi,arc,col,w)=>trace(q=>flightPoint(start,end,q,arc),lo,hi,col,w)};
      const still=evt.still,p=still?.67:scene.phase;
      if(!custom&&tr.style==="clone"){
        for(let i=0;i<3;i++){
          const k=still?.42+i*.15:ease(during(p,.13+i*.07,.67+i*.04));
          if(k<=0||k>=1)continue;
          const pp=flightPoint(tr.origin,dest,k,sz*(.12+.19*i));
          sprite(ctx,{...a,height:a.height*(.66+.07*i)},pp.x+tr.face*(i-1)*sz*.07,pp.y+(i-1)*sz*.09,.68);
        }
        return true;
      }
      const frame={c:ctx,g:tools,p,still,t:still?1.3:scene.phase*1.65,size:sz,w:g.w,h:g.h,
        aim:scene.aim,actors,defenders:[],target:victim?{unit:victim,homeY:dest.y}:null,
        beat:{name:evt.technique||evt.text,hits:[],kos:[],following:[]},scene:{before:state,event:evt},
        connected:!evt.nonDamaging&&evt.amount>0};
      (custom||artist.draw)(frame,a);
      return true;
    }
    function shootFinisher(tr, scene) {
      if(projectedSignature(tr,scene))return;
      const { aim, phase, event } = scene,
        still = event.still;
      const p = still ? 0.63 : phase,
        sz = tr.size,
        col = tr.color;
      if(tr.style==="windmill"){
        const flight=during(p,.22+tr.index*.11,.77+tr.index*.07);
        if(flight<=0||flight>=1)return;
        const begin=scene.tracks[0].hand,xx=mix(begin.x,aim.x,flight);
        const yy=mix(begin.y,aim.y,flight)-Math.sin(flight*Math.PI)*(9+tr.index*5)*sz;
        ctx.save();ctx.translate(xx,yy);ctx.rotate(flight*13+tr.index);
        for(let blade=0;blade<4;blade++){
          poly(ctx,tr.index?"#a4b1c3":"#dbeaf1",[0,-sz,2*sz,-7*sz,5.5*sz,-9*sz,3*sz,-1.4*sz,sz,sz]);
          ctx.rotate(Math.PI/2);
        }
        ellipse(ctx,"#47566a",0,0,1.6*sz,1.6*sz);ctx.restore();return;
      }
      // Charge gathers at each fighter's own hand, including stationary supports.
      if (p < 0.38 && !tr.dash && !["stretch","pole"].includes(tr.style)) {
        const v = during(p, 0, 0.38),
          rad = (2 + 5 * v) * sz;
        glowOrb(tr.hand, rad, col);
        for (let i = 0; i < 5; i++) {
          const theta = (i * TAU) / 5 + p * 8,
            dist = (14 - 7 * v) * sz;
          line(
            ctx,
            col,
            [
              tr.hand.x + Math.cos(theta) * dist,
              tr.hand.y + Math.sin(theta) * dist,
              tr.hand.x + Math.cos(theta) * (dist + 3),
              tr.hand.y + Math.sin(theta) * (dist + 3),
            ],
            1,
          );
        }
      }
      const begin = 0.28 + tr.index * 0.05,
        head = ease(during(p, begin, 0.63 + tr.index * 0.03)),
        fade = 1 - ease(during(p, 0.7, 0.87));
      if (!head || !fade) return;
      ctx.save();
      ctx.globalAlpha = fade;
      const curve =
        tr.style === "capsule"
          ? g.step * 0.85
          : tr.style === "masenko"
            ? g.step * 0.39
            : tr.style === "spiral"
              ? g.sy * 0.12
              : g.sy * 0.23 * (tr.index ? -1 : 1);
      const path = (v) => flightPoint(tr.hand, aim, v, curve);
      const point = path(head),
        tail =
          tr.style === "capsule"
            ? Math.max(0, head - 0.32)
            : ease(during(p, 0.7, 0.84));
      if (!tr.dash && !["stretch","pole"].includes(tr.style)) {
        const width =
          (tr.style === "spiral"
            ? 2.7
            : tr.style === "stretch"
              ? 5.2
              : tr.style === "capsule"
                ? 1.5
                : 4.7) * sz;
        ctx.globalAlpha = fade * 0.27;
        trace(path, tail, head, col, width * 3);
        ctx.globalAlpha = fade;
        trace(path, tail, head, col, width * 1.55);
        trace(
          path,
          tail,
          head,
          tr.style === "stretch" ? "#ffd8b2" : "#fff9d4",
          width * 0.56,
        );
      }
      if (tr.style === "capsule") {
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(p * 13);
        ctx.fillStyle = "#d8fff0";
        ctx.fillRect(-4 * sz, -2 * sz, 8 * sz, 4 * sz);
        ctx.fillStyle = "#329b8e";
        ctx.fillRect(0, -2 * sz, 3 * sz, 4 * sz);
        ctx.restore();
      } else if (tr.style === "spiral") {
        const spin = (v) => {
          const pt = path(v);
          const a = v * 31 + (still ? 0 : p * 18);
          return {
            x: pt.x + Math.cos(a) * 2 * sz,
            y: pt.y + Math.sin(a) * 4 * sz,
          };
        };
        trace(spin, tail, head, "#efb3ff", 2.3 * sz);
        trace(path, tail, head, "#ffea76", 1.5 * sz);
      } else if (tr.style === "stretch") {
        trace(path,tail,head,"#ad635a",5.8*sz);
        trace(path,tail,head,"#ecaf85",4.7*sz);
        ellipse(ctx, "#8e4f47", point.x, point.y, 5.6 * sz, 4.6 * sz);
        ellipse(
          ctx,
          "#edb68c",
          point.x - 0.5,
          point.y - 0.5,
          4.5 * sz,
          3.5 * sz,
        );
      } else if (tr.style === "pole") {
        const reach = flightPoint(tr.hand, aim, ease(during(p, 0.39, 0.66)), 0);
        line(
          ctx,
          "#823e44",
          [tr.hand.x, tr.hand.y, reach.x, reach.y],
          3.9 * sz,
        );
        line(
          ctx,
          "#ec715b",
          [tr.hand.x, tr.hand.y - 0.7, reach.x, reach.y - 0.7],
          2.1 * sz,
        );
      } else if (tr.style === "rasengan") {
        glowOrb(tr.hand, 6 * sz, col);
        ctx.save();
        ctx.translate(tr.hand.x, tr.hand.y);
        ctx.rotate(still ? 0 : p * 17);
        ctx.strokeStyle = "#daffff";
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.ellipse(0, 0, 7.2 * sz, 2.3 * sz, 0, 0, TAU);
          ctx.stroke();
        }
        ctx.restore();
      } else if (tr.style === "chidori") {
        glowOrb(tr.hand, 4.4 * sz, "#c7d3ff");
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6 + (still ? 0.7 : p * 18),
            x = Math.cos(a) * sz,
            y = Math.sin(a) * sz;
          line(
            ctx,
            i % 2 ? "#e5faff" : "#9faaff",
            [
              tr.hand.x,
              tr.hand.y,
              tr.hand.x + 5 * x,
              tr.hand.y + 5 * y,
              tr.hand.x + 8 * x - 3 * y,
              tr.hand.y + 8 * y + 3 * x,
              tr.hand.x + 14 * x,
              tr.hand.y + 14 * y,
            ],
            1.4 * sz,
          );
        }
      } else if (tr.style === "swords") {
        const v = during(p, 0.43, 0.7);
        for (let i = 0; i < 3; i++) {
          const lane = 6 * (i - 1) * sz;
          const slash = (n) => ({
            x: mix(tr.hand.x, aim.x + tr.face * 14 * sz, n),
            y:
              mix(tr.hand.y - 10 * sz, aim.y + lane, n) +
              Math.sin(n * Math.PI) * 9 * sz,
          });
          trace(slash, 0, v, "#54dc9e", 3 * sz);
          trace(slash, 0, v, "#e1fff4", 1.35 * sz);
        }
      } else {
        glowOrb(
          tr.dash ? tr.hand : point,
          (tr.style === "masenko" ? 6.5 : 3.9) * sz,
          col,
        );
      }
      ctx.restore();
    }
    function finishImpact(scene) {
      if(scene.event.nonDamaging||scene.event.technique==="Double Shuriken Throw")return;
      const p = scene.event.still ? 0.72 : scene.phase,
        k = during(p, 0.6, 0.96);
      if (k <= 0 || k >= 1) return;
      const { aim, target, event } = scene,
        size = g.step / 55;
      ctx.save();
      ctx.globalAlpha = Math.sin(k * Math.PI);
      // A contained starburst keeps the fighters visible around the collision.
      const flash = (6 + 14 * Math.sin(k * Math.PI)) * size,
        points = [];
      for (let i = 0; i < 20; i++) {
        const ang = (i * Math.PI) / 10 - 0.24,
          r = (i % 2 ? 0.35 : 1) * flash * (1 + 0.14 * Math.cos(i * 2));
        points.push(aim.x + Math.cos(ang) * r, aim.y + Math.sin(ang) * r);
      }
      poly(ctx, "#ffe5a1", points);
      glowOrb(aim, 4.6 * size, "#fff2bb");
      for (let i = 0; i < 11; i++) {
        const a = (i * TAU) / 11 + 0.1,
          rr = (13 + 18 * k) * size,
          dx = Math.cos(a),
          dy = Math.sin(a);
        line(
          ctx,
          scene.tracks[i % 2].color,
          [
            aim.x + dx * rr * 0.76,
            aim.y + dy * rr * 0.76,
            aim.x + dx * rr,
            aim.y + dy * rr,
          ],
          1.4 * size,
        );
      }
      if (event.effect === "splash") {
        for (let i = 0; i < 2; i++) {
          const rr = (10 + k * 27 + i * 5) * size;
          ctx.strokeStyle = i ? "#e5fff8" : "#8af1d9";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(target.x, target.y, rr, rr * 0.34, 0, 0, TAU);
          ctx.stroke();
        }
      } else if (event.effect === "break") {
        for (let i = 0; i < 5; i++) {
          const a = (i * TAU) / 5,
            rr = (11 + 12 * k) * size,
            x = aim.x + Math.cos(a) * rr,
            y = aim.y + Math.sin(a) * rr;
          poly(ctx, "#ffd8a1", [
            x,
            y,
            x + Math.cos(a + 1.3) * 5 * size,
            y + Math.sin(a + 1.3) * 5 * size,
            x + Math.cos(a) * 8 * size,
            y + Math.sin(a) * 8 * size,
          ]);
        }
      } else if (event.effect === "ward") {
        for (const tr of scene.tracks) {
          ctx.strokeStyle = "#94f4e1";
          ctx.lineWidth = 1.3 * size;
          ctx.beginPath();
          ctx.ellipse(
            tr.pos.x,
            tr.pos.y - 20 * size,
            16 * size,
            22 * size,
            0,
            -1.24,
            1.1,
          );
          ctx.stroke();
        }
      } else if (event.effect === "mark") {
        ctx.strokeStyle = "#fff0a1";
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(aim.x, aim.y, 19 * size, (i * TAU) / 4, (i * TAU) / 4 + 0.82);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    function finishTitle(scene) {
      const { event, phase, tracks } = scene,
        title = event.technique || "Tag-Team Rush",
        names = tracks.map((t) => t.name).join("  ×  ");
      const fontSize = clamp(g.w * 0.033, 13, 21);
      ctx.save();
      ctx.globalAlpha = event.still
        ? 1
        : Math.min(
            ease(during(phase, 0, 0.11)),
            1 - ease(during(phase, 0.84, 1)),
          );
      ctx.font = "italic 800 " + fontSize + "px system-ui";
      const width = Math.min(
          g.w * 0.88,
          Math.max(ctx.measureText(title).width + 39, 164),
        ),
        x = (g.w - width) / 2;
      const y = clamp(g.h * 0.075, 12, 27),
        height = fontSize * 1.88;
      poly(ctx, "rgba(24,25,39,.94)", [
        x + 8,
        y,
        x + width,
        y,
        x + width - 8,
        y + height,
        x,
        y + height,
      ]);
      line(ctx, tracks[0].color, [x + 8, y, x + width * 0.55, y], 1.9);
      line(
        ctx,
        tracks[1].color,
        [x + width * 0.52, y + height, x + width - 8, y + height],
        1.6,
      );
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff1d8";
      ctx.fillText(title, g.w / 2, y + fontSize * 1.05, width - 20);
      ctx.fillStyle = "#dfcdb5";
      ctx.font = "600 " + Math.max(6.8, fontSize * 0.42) + "px system-ui";
      ctx.fillText(names.toUpperCase(), g.w / 2, y + height - 4, width - 18);
      ctx.restore();
    }
    function effect(f, t) {
      if (f.type === "team") return;
      const pr = clamp((t - f.start) / f.duration, 0, 1);
      if (pr >= 1 || pr < 0) return;
      const a = cellPoint(f.from),
        b = cellPoint(f.to),
        scale = clamp(g.step / 52, 0.64, 1.38);
      const caster = state.units.find((u) => u.id === f.actor),
        who = caster?.sprite || f.actor,
        enemy = caster?.team === "enemy",
        cs = caster ? unitScale(caster) : scale;
      if(f.type==="reinforcement"){
        const v=f.still?.55:pr,intensity=f.still?.85:Math.min(1,pr*8,(1-pr)*4);
        const tint=caster?.team==="hero"?"#82edd5":caster?.team==="enemy"?"#ffad91":"#ffd28d";
        ctx.save();ctx.globalAlpha=intensity;
        for(let index=0;index<2;index++){
          const r=g.step*(.21+.35*((v+index*.46)%1));ctx.strokeStyle=tint;ctx.lineWidth=1.4;
          ctx.beginPath();ctx.ellipse(b.x,b.y,r,r*.27,0,0,TAU);ctx.stroke();
        }
        if(!f.still)for(let i=0;i<9;i++){
          const n=(v*1.35+i*.177)%1,side=i%2?1:-1,px=b.x+g.step*side*(.10+.23*n),py=b.y-g.step*(.13+1.04*n);
          line(ctx,tint,[px,py,px,py+g.step*(.055+.055*(1-n))],1.1);
        }
        objectiveTag("ARRIVAL",b.x,Math.max(9,b.y-g.step*1.22),tint,clamp(g.step*.16,7,10));ctx.restore();return;
      }
      const name = f.text || "",
        isMouth = /Mouth Cannon/.test(name),
        isGalick = /Galick Gun/.test(name),
        isKame = /Kamehameha/.test(name),
        isSpecial =
          /Special Beam Cannon/.test(name) ||
          (who === "piccolo" && f.type === "beam"),
        isDisc =
          /Destructo Disc/.test(name) ||
          (who === "krillin" && f.type === "beam");
      const dir = Math.sign(b.x - a.x) || (enemy ? -1 : 1);
      const pose=f.actionPose||"attack";
      const fire = handPoint(caster,a,dir,pose,f.anchor,Math.sin(Math.PI*pr));
      if(caster && f.mapRole && styles[f.mapRole] && ["strike","blast","beam"].includes(f.type)){
        const dash=styles[f.mapRole][1]==="dash";
        const pos=f.type==="strike"?strikeLocation(a,b,cs,f.still?.55:pr,f.text):a;
        const tr={style:f.mapRole,tag:f.visualTag,size:cs,color:styles[f.mapRole][0],dash,origin:a,pos,pose,index:0,unit:caster,
          face:dir,hand:handPoint(caster,pos,dir,pose,f.anchor,Math.sin(Math.PI*pr))};
        const scene={event:f,phase:pr,aim:{x:b.x,y:b.y-scale*24},target:b,tracks:[tr]};
        if(projectedSignature(tr,scene))return;
        // Explicit custom-map recipes use their declared choreography.
        if(window.SagaSignatureCinema?.style(f.visualTag)?.map || ["stretch","pole","kick","swords","rasengan","chidori"].includes(f.mapRole)){
          shootFinisher(tr,scene);return;
        }
      }
      const ax = isMouth ? a.x + dir * cs * 11 : fire.x,
        ay = isMouth ? a.y - cs * 34 : fire.y,
        bx = b.x,
        by = b.y - scale * 24;
      let color = isMouth
        ? "#ffa44b"
        : isGalick
          ? "#d064ff"
          : isKame
            ? "#40cfff"
            : isSpecial
              ? "#ffdf68"
              : isDisc
                ? "#ffd65e"
                : enemy
                  ? "#eaa3ff"
                  : "#78e0ff";
      if (f.type === "blast" && /Spirit Bomb/.test(name)) {
        const start = { x: a.x, y: Math.max(16, a.y - 66 * cs) },
          dest = { x: bx, y: by };
        const flight = ease(during(pr, 0.43, 0.84)),
          ball = flightPoint(start, dest, flight, g.sy * 0.75);
        const radius =
          (5 + 14 * ease(during(pr, 0, 0.36))) *
          scale *
          (1 - 0.8 * ease(during(pr, 0.83, 1)));
        ctx.save();
        ctx.globalAlpha = 1 - ease(during(pr, 0.93, 1));
        glowOrb(ball, radius, "#7cdfff");
        if (pr < 0.48 && !reduce) {
          for (let i = 0; i < 12; i++) {
            const a = (i * TAU) / 12 + pr * 0.4,
              k = (pr * 3 + i * 0.17) % 1,
              rr = (1 - k) * radius * 2.2 + radius * 0.82;
            const dx = Math.cos(a),
              dy = Math.sin(a);
            line(
              ctx,
              "#c4f7ff",
              [
                ball.x + dx * rr,
                ball.y + dy * rr,
                ball.x + dx * (rr + 3),
                ball.y + dy * (rr + 3),
              ],
              1.2,
            );
          }
        }
        if (pr > 0.76) {
          const k = during(pr, 0.76, 1);
          ctx.globalAlpha = Math.sin(Math.PI * k);
          ctx.strokeStyle = "#b8efff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(
            bx,
            b.y,
            (10 + 26 * k) * scale,
            (3 + 9 * k) * scale,
            0,
            0,
            TAU,
          );
          ctx.stroke();
        }
        ctx.restore();
        return;
      }
      if (f.type === "strike" && pr > 0.37 && pr < 0.77) {
        const k = Math.sin(((pr - 0.37) / 0.4) * Math.PI);
        const pts = [];
        for (let i = 0; i < 16; i++) {
          let a = (i * Math.PI) / 8;
          let rr = (i % 2 ? 5 : 12) * scale * k;
          pts.push(bx + Math.cos(a) * rr, by + Math.sin(a) * rr);
        }
        poly(ctx, "#ffeab0", pts);
        if (
          /Power Pole/.test(name) ||
          (state.base === 0 && who === "goku" && !state.exhibition)
        ) {
          const k = Math.sin(pr * Math.PI);
          line(
            ctx,
            "#853d3c",
            [
              mix(ax, bx, 0.62),
              mix(ay, by, 0.62) + 5,
              bx + (bx >= ax ? 1 : -1) * 8 * k,
              by - 2,
            ],
            3,
          );
          line(
            ctx,
            "#e99a6b",
            [
              mix(ax, bx, 0.62),
              mix(ay, by, 0.62) + 4,
              bx + (bx >= ax ? 1 : -1) * 8 * k,
              by - 3,
            ],
            1,
          );
        }
      }
      if (f.type === "strike" && pr < 0.84) {
        ctx.save();
        ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.75;
        const dir = bx >= ax ? 1 : -1,
          front = mix(ax, bx, Math.min(1, pr * 2.1));
        for (let i = 0; i < 5; i++) {
          const yy = mix(ay, by, pr) + (i - 2) * 2.7;
          line(
            ctx,
            i % 2 ? "#ffd298" : "#f7e8b9",
            [front - dir * (8 + i * 4), yy, front - dir * (3 + i), yy - 1],
            1,
          );
        }
        if (who === "yamcha") {
          for (let k = 0; k < 3; k++) {
            const off = k * 3 - 3;
            line(
              ctx,
              k === 1 ? "#fff1b8" : "#ffbb79",
              [
                bx - dir * 10,
                by - 7 + off,
                bx - dir * 2,
                by - 1 + off,
                bx + dir * 6,
                by + 2 + off,
                bx + dir * 11,
                by + 2 + off,
              ],
              1.5,
            );
          }
        }
        ctx.restore();
      }
      if (f.type === "strike" && /Rasengan|Chidori/i.test(name)) {
        const rush = Math.pow(Math.sin(Math.PI * pr), 1.4) * 0.82;
        const xx = mix(ax, bx, rush) + dir * 8 * scale,
          yy = mix(ay, by, rush) - Math.sin(Math.PI * pr) * 5 * scale;
        if (/Rasengan/i.test(name)) {
          const sz = (3 + Math.sin(Math.PI * pr) * 4) * scale;
          ellipse(ctx, "#39bff0", xx, yy, sz, sz);
          ellipse(ctx, "#b4ffff", xx, yy, sz * 0.7, sz * 0.7);
          ctx.save();
          ctx.translate(xx, yy);
          ctx.rotate(t * 0.012);
          ctx.strokeStyle = "#f3ffff";
          ctx.lineWidth = 1;
          for (let i = 0; i < 3; i++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.ellipse(0, 0, sz * 1.12, sz * 0.34, 0, 0, TAU);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ellipse(ctx, "#cafaff", xx, yy, 4 * scale, 4 * scale);
          for (let i = 0; i < 6; i++) {
            const ang = (i * TAU) / 6 + t * 0.015,
              rx = Math.cos(ang),
              ry = Math.sin(ang);
            line(
              ctx,
              i % 2 ? "#77baff" : "#e7ffff",
              [
                xx,
                yy,
                xx + rx * 6,
                yy + ry * 6,
                xx + rx * 8 - ry * 2,
                yy + ry * 8 + rx * 2,
                xx + rx * 13,
                yy + ry * 13,
              ],
              1.2 * scale,
            );
          }
        }
      }
      if (f.type === "beam" || f.type === "blast") {
        const dx = bx - ax,
          dy = by - ay,
          dist = Math.hypot(dx, dy) || 1,
          nx = -dy / dist,
          ny = dx / dist;
        const head = clamp((pr - 0.17) * 2.5, 0, 1),
          tail =
            f.type === "beam"
              ? clamp((pr - 0.7) * 3.5, 0, 1)
              : Math.max(0, head - 0.26);
        const x1 = mix(ax, bx, tail),
          y1 = mix(ay, by, tail),
          x2 = mix(ax, bx, head),
          y2 = mix(ay, by, head);
        if (pr < 0.35) {
          const size = (2 + pr * 18) * scale;
          ellipse(ctx, color, ax, ay, size, size);
          ellipse(ctx, "#fff7da", ax, ay, size * 0.57, size * 0.57);
          if (isKame || isGalick || isSpecial)
            for (let i = 0; i < 7; i++) {
              const a = t * 0.009 + (i * TAU) / 7,
                rad = (1 - pr * 2) * 13 * scale;
              line(ctx, color, [
                ax + Math.cos(a) * rad,
                ay + Math.sin(a) * rad,
                ax + Math.cos(a) * (rad + 2),
                ay + Math.sin(a) * (rad + 2),
              ]);
            }
        }
        const thick =
          (isMouth
            ? 8
            : isKame || isGalick
              ? 6.4
              : isSpecial
                ? 2.9
                : f.type === "beam"
                  ? 5
                  : 2.7) *
          Math.sin(Math.PI * pr) *
          scale;
        if (isDisc) {
          const v = clamp((pr - 0.05) * 1.28, 0, 1),
            xx = mix(ax, bx, v),
            yy = mix(ay, by, v) - Math.sin(v * Math.PI) * 6;
          ctx.save();
          ctx.translate(xx, yy);
          ctx.rotate(-0.18 + 0.08 * Math.sin(pr * 26));
          ellipse(ctx, "rgba(255,202,85,.35)", 0, 0, 12 * scale, 3.5 * scale);
          ellipse(ctx, "#ffcb58", 0, 0, 10 * scale, 2 * scale);
          ellipse(ctx, "#fff7bf", 0, -0.4, 8 * scale, 1 * scale);
          ctx.restore();
        } else if (head > tail) {
          ctx.save();
          ctx.globalAlpha = 0.35;
          line(ctx, color, [x1, y1, x2, y2], thick * 3.4);
          ctx.restore();
          if (isMouth) {
            const n = thick * 0.35,
              m = thick * 1.3;
            poly(ctx, "#fd9549", [
              x1 - nx * n,
              y1 - ny * n,
              x2 - nx * m,
              y2 - ny * m,
              x2 + nx * m,
              y2 + ny * m,
              x1 + nx * n,
              y1 + ny * n,
            ]);
          }
          line(ctx, color, [x1, y1, x2, y2], thick * 1.65);
          line(
            ctx,
            isGalick ? "#ffcaed" : isKame ? "#deffff" : "#fff6da",
            [x1, y1, x2, y2],
            Math.max(1, thick * 0.7),
          );
          if (isSpecial || isGalick) {
            const spiral = [],
              num = Math.max(8, Math.ceil((dist * (head - tail)) / 2.4));
            for (let i = 0; i <= num; i++) {
              const k = mix(tail, head, i / num);
              const phase = (k * dist) / (isSpecial ? 3.4 : 5.5) + t * 0.022;
              const rad = scale * (isSpecial ? 4.4 : 5.6),
                off =
                  Math.sin(phase) * rad * (isGalick ? (i % 2 ? 0.7 : 1.3) : 1);
              spiral.push(mix(ax, bx, k) + nx * off, mix(ay, by, k) + ny * off);
            }
            line(
              ctx,
              isSpecial ? "#b889ff" : "#ff99df",
              spiral,
              isSpecial ? 2.4 : 1.1,
            );
            if (isSpecial) line(ctx, "#eac6ff", spiral, 1);
          }
          if (isKame || isGalick || isMouth) {
            const rr = thick * 0.91;
            ellipse(ctx, color, x2, y2, rr * 1.45, rr * 1.45);
            ellipse(ctx, "#fff4e0", x2, y2, rr * 0.77, rr * 0.77);
          }
          if (who === "tien" && f.type === "beam") {
            const v = 1 + pr * 8;
            line(
              ctx,
              "#ffdc6d",
              [
                x2,
                y2 - v,
                x2 + v,
                y2 + v * 0.6,
                x2 - v,
                y2 + v * 0.6,
                x2,
                y2 - v,
              ],
              1.8,
            );
          }
        }
        if (head === 1) {
          const k = (pr - 0.57) / 0.43;
          ctx.save();
          ctx.globalAlpha = clamp(1 - k, 0, 1);
          for (let i = 0; i < 9; i++) {
            const angle = i * 0.698,
              rad = 4 + 18 * k;
            line(
              ctx,
              color,
              [
                bx + Math.cos(angle) * rad * 0.5,
                by + Math.sin(angle) * rad * 0.5,
                bx + Math.cos(angle) * rad,
                by + Math.sin(angle) * rad,
              ],
              2,
            );
          }
          ctx.restore();
        }
      }
      if (f.type === "transform" || f.type === "focus" || f.type === "charge") {
        const col =
          f.wavesEffect==="red-chakra"?"#ff413a":/Super Saiyan/i.test(name) ||
          (caster && artId(caster, state) === "ssjgoku")
            ? "#fff084"
            : f.type === "transform"
              ? "#ff9a70"
              : "#ffe3a2";
        ctx.save();
        ctx.globalAlpha = 1 - pr;
        for (let i = 0; i < 12; i++) {
          const a = i * 0.524,
            dx = Math.cos(a),
            dy = Math.sin(a),
            rad = (11 + pr * 28) * scale;
          line(
            ctx,
            col,
            [
              bx + dx * rad * 0.76,
              by + dy * rad * 0.76,
              bx + dx * rad,
              by + dy * rad,
            ],
            1.5,
          );
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(
          bx,
          b.y,
          Math.max(1, pr * 26),
          Math.max(1, pr * 7),
          0,
          0,
          TAU,
        );
        ctx.stroke();
        ctx.restore();
      }
      if (f.type === "heal" || f.type === "guard") {
        const heal = f.type === "heal",
          color = heal ? "#a1f6b3" : "#86e8f4";
        ctx.save();
        if (f.from !== f.to) {
          const travel = clamp(pr * 2.1, 0, 1),
            xx = mix(ax, bx, travel),
            yy = mix(ay, by, travel) - Math.sin(travel * Math.PI) * 12 * scale;
          ctx.globalAlpha = 1 - travel * 0.6;
          ellipse(ctx, color, xx, yy, 3.3 * scale, 3.3 * scale);
          ellipse(ctx, "#f4ffdf", xx, yy, 1.6 * scale, 1.6 * scale);
        }
        const glow = f.from === f.to ? pr : clamp((pr - 0.34) / 0.66, 0, 1);
        ctx.globalAlpha = Math.sin(glow * Math.PI);
        if (heal) {
          for (let i = 0; i < 5; i++) {
            const xx = bx + Math.cos((i * TAU) / 5 + t * 0.002) * 13 * scale,
              yy =
                by + Math.sin((i * TAU) / 5) * 12 * scale - glow * 12 * scale;
            rect(ctx, color, xx - 2 * scale, yy, 4 * scale, scale);
            rect(ctx, color, xx, yy - 2 * scale, scale, 4 * scale);
          }
        } else {
          const width = 16 * scale,
            height = 24 * scale;
          line(
            ctx,
            color,
            [
              bx,
              by - height,
              bx + width,
              by - height * 0.5,
              bx + width,
              by + height * 0.32,
              bx,
              by + height,
              bx - width,
              by + height * 0.32,
              bx - width,
              by - height * 0.5,
              bx,
              by - height,
            ],
            1.5,
          );
        }
        ctx.restore();
      }
      if (
        f.type === "hit" ||
        f.type === "heal" ||
        f.type === "miss" ||
        f.type === "objective"
      ) {
        const display =
          f.type === "hit"
            ? f.amount
              ? "−" + f.amount
              : "BLOCKED"
            : f.type === "heal"
              ? "+" + f.amount
              : f.type === "miss"
                ? "MISS"
                : "✦";
        ctx.save();
        ctx.globalAlpha = clamp((1 - pr) * 4, 0, 1);
        ctx.font = "bold " + Math.round(11 * scale) + "px monospace";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#332c36";
        const yy = by - scale * (18 + pr * 14);
        ctx.strokeText(display, bx, yy);
        ctx.fillStyle = f.type === "heal" ? "#adf4c7" : "#ffe8b3";
        ctx.fillText(display, bx, yy);
        ctx.restore();
      }
    }
    function draw(t) {
      if (!alive) return;
      raf = requestAnimationFrame(draw);
      if (!state || t - lastPaint < (reduce ? 74 : 30)) return;
      lastPaint = t;
      t = options.clock?.now() ?? t;
      const b = canvas.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const w = clamp(Math.round(b.width * 0.82), 380, 720),
        h = Math.max(160, Math.round((w * b.height) / b.width));
      const dpr = clamp(window.devicePixelRatio || 1, 1, 2),
        rw = Math.min(2200, Math.round(b.width * dpr)),
        rh = Math.max(1, Math.round((rw * b.height) / b.width));
      const field = bitmap(fieldPath(state));
      const key = [
        w,
        h,
        rw,
        rh,
        state.chapter,
        state.mission?.enemy,
        layoutKey,
        !!field,
      ].join("/");
      if (key !== sceneKey) {
        sceneKey = key;
        canvas.width = rw;
        canvas.height = rh;
        ctx.imageSmoothingEnabled = true;
        g = geometry(w, h, state.cells);
        bg = surface(rw, rh);
        const bc = bg.getContext("2d");
        bc.setTransform(rw / w, 0, 0, rh / h, 0, 0);
        if (field) paintedField(bc, g, state, field);
        else {
          bc.fillStyle = "#252937";
          bc.fillRect(0, 0, w, h);
        }
      }
      fx = fx.filter((f) => t < f.start + f.duration);
      sequence = teamSequence(
        fx.find((f) => f.type === "team"),
        t,
      );
      screenCamera = stagedCamera(sequence);
      ctx.save();
      ctx.setTransform(rw / w, 0, 0, rh / h, 0, 0);
      ctx.translate(
        w * (0.5 - screenCamera.x * screenCamera.zoom),
        h * (0.5 - screenCamera.y * screenCamera.zoom),
      );
      ctx.scale(screenCamera.zoom, screenCamera.zoom);
      ctx.drawImage(bg, 0, 0, w, h);
      markings(t);
      if (!reduce)
        for (let i = 0; i < 11; i++) {
          const x = (i * 71 + t * 0.007) % w,
            y =
              h * (0.29 + ((i * 41) % 55) / 100) + Math.sin(t * 0.001 + i) * 3;
          rect(ctx, "rgba(255,229,171,.50)", x, y, 1, 1);
        }
      if (sequence) finishUnderlay(sequence);
      hitBodies.length = 0;
      const sorted = [...state.units].sort(
        (a, b) =>
          (sequence?.tracks.find((tr) => tr.id === a.id)?.pos.y ??
            cellPoint(a.cell).y) -
          (sequence?.tracks.find((tr) => tr.id === b.id)?.pos.y ??
            cellPoint(b.cell).y),
      );
      for (const u of sorted) fighter(u, t);
      fx.forEach((f) => effect(f, t));
      if (sequence) {
        for (const track of sequence.tracks) shootFinisher(track, sequence);
        finishImpact(sequence);
      }
      ctx.restore();
      if(!sequence&&hover){
        const cell=state.cells.find(c=>c.id===hover),op=operationInfo(state,cell);
        const unit=state.units.find(u=>u.cell===hover&&u.hp>0),cargo=cargoName(unit);
        if(op||cell?.opSpawn||cargo){
          const point=cellPoint(hover),position=cameraPoint(point.x,point.y),spawn=cell.opSpawn;
          const label=op?op.label+" · "+op.status:spawn?(spawn.label||"Reinforcements")+" · R"+spawn.round:"Carrying "+cargo;
          const size=clamp(g.w*.0185,8,11);
          ctx.save();ctx.setTransform(rw/w,0,0,rh/h,0,0);ctx.font="800 "+size+"px system-ui";
          const half=Math.min(w*.47,(ctx.measureText(label).width+size*.7)/2);
          objectiveTag(label,clamp(position.x*w,half+3,w-half-3),clamp(position.y*h+g.sy*1.1+9,11,h-12),op?.col||"#ffd196",size,w*.91);
          ctx.restore();
        }
      }
      if (sequence) {
        ctx.save();
        ctx.setTransform(rw / w, 0, 0, rh / h, 0, 0);
        finishTitle(sequence);
        ctx.restore();
      }
    }
    raf = requestAnimationFrame(draw);
    return {
      setState,
      play,
      setZoom,
      zoomBy,
      resetCamera: () => setZoom(1),
      getZoom: () => camera.zoom,
      focusCell(id) {
        if (!g || !state.cells.some((c) => c.id === id)) return;
        for (const event of fx)
          if (event.type === "team") event.manualCamera = true;
        screenCamera = camera;
        const p = cellPoint(id);
        camera.x = p.x / g.w;
        camera.y = p.y / g.h;
        clampCamera();
      },
      setHover: (id) => hoverChange(idOf(id) || null, false),
      pointFor(id) {
        if (!g) return null;
        const p = cellPoint(id);
        return cameraPoint(p.x, p.y);
      },
      destroy() {
        alive = false;
        cancelAnimationFrame(raf);
        if (originalDescription)
          canvas.setAttribute("aria-description", originalDescription);
        else canvas.removeAttribute("aria-description");
        if(originalTitle!==null)canvas.title=originalTitle;else canvas.removeAttribute("title");
        for (const [name, fn] of pointer) canvas.removeEventListener(name, fn);
      },
    };
  }
  window.DBArena = { mount, preload, describeCell };
})();
