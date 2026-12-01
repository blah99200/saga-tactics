/* Export a local keepsake of the result actually reached on the board. */
window.SagaBattleCard = (() => {
  const asset = (key) => window.SAGA_ASSETS?.[key] || "art/" + key;
  async function bitmap(key) {
    const img = new Image();
    img.src = asset(key);
    try {
      await img.decode();
      return img;
    } catch {
      return null;
    }
  }
  function cover(c, img, x, y, w, h) {
    if (!img) return;
    const scale = Math.max(w / img.width, h / img.height),
      cw = w / scale,
      ch = h / scale;
    c.drawImage(
      img,
      (img.width - cw) / 2,
      (img.height - ch) / 2,
      cw,
      ch,
      x,
      y,
      w,
      h,
    );
  }
  function compact(c, value, width, size, style = "bold", family = "BarlowC") {
    let px = size;
    while (px > 13) {
      c.font = style + " " + px + "px " + family;
      if (c.measureText(value).width <= width) break;
      px--;
    }
  }
  function sprite(u, s) {
    if ((u.fighterId || u.id) === "ali" && u.hp > 0 && s.phase === "won") return "ali-victory";
    if (window.SagaSignatureCinema?.castArt) return window.SagaSignatureCinema.castArt(s,u);
    const form = window.SagaLore?.formSprite(u);
    if (form) return form;
    const id = u.sprite || u.fighterId || u.id;
    if (id === "goku") {
      if (u.form === "Super Saiyan") return "ssjgoku";
      if (u.form === "Kaio-ken") return "kaioken";
      if (!s.exhibition && s.chapter < 17)
        return s.chapter < 3 ? "kidgoku" : "kidturtle";
    }
    if (
      !s.exhibition &&
      s.chapter >= 24 &&
      s.chapter <= 35 &&
      ["gohan", "krillin"].includes(id)
    )
      return "namek" + id;
    return id;
  }
  async function render(s) {
    if (!s || !["won", "lost", "draw"].includes(s.phase))
      throw Error("Finish the battle first.");
    await document.fonts.ready;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const c = canvas.getContext("2d"),
      v = s.versus ? SagaVersus.view(s) : null,
      r = SagaRoutes.of(s);
    const lineup = s.units.filter((u) =>
      s.versus ? u.side === (v.winner ?? v.side) : u.team === "hero",
    );
    const fallback = stagesArt(s),
      field = s.mission.field || fallback;
    const [scene, ...fighters] = await Promise.all([
      bitmap(field),
      ...lineup.map((u) => bitmap("sprites/" + sprite(u, s) + ".webp")),
    ]);
    c.fillStyle = "#202938";
    c.fillRect(0, 0, 1200, 675);
    cover(c, scene, 0, 0, 1200, 675);
    const shade = c.createLinearGradient(0, 0, 1100, 0);
    shade.addColorStop(0, "#0d1729f9");
    shade.addColorStop(0.45, "#121a2bdc");
    shade.addColorStop(1, "#2023325c");
    c.fillStyle = shade;
    c.fillRect(0, 0, 1200, 675);
    c.save();
    c.globalAlpha = 0.07;
    c.strokeStyle = "white";
    for (let i = 0; i < 90; i++) {
      const x = i * 23 - 800;
      c.beginPath();
      c.moveTo(x, 675);
      c.lineTo(x + 660, 0);
      c.stroke();
    }
    c.restore();
    c.fillStyle = "#ffad55";
    c.fillRect(0, 0, 1200, 7);
    c.fillRect(0, 668, 1200, 7);
    c.font = "bold 27px BarlowC";
    c.fillText("SAGA TACTICS", 45, 64);
    c.fillStyle = "#e7e9ed";
    c.font = "16px Consolas, monospace";
    const mode = v
      ? "LOCAL VERSUS"
      : r
        ? r.title.toUpperCase()
        : s.cup
          ? "CAPSULE CUP"
          : s.exhibition
            ? "EXHIBITION"
            : "BATTLE " + String(s.chapter + 1).padStart(2, "0");
    c.fillText(mode + "   /   " + s.mission.location.toUpperCase(), 45, 102);
    const title = v
      ? v.winner === null
        ? "DRAW"
        : v.winningLabel.toUpperCase() + " WINS"
      : s.phase === "won"
        ? "VICTORY"
        : "DEFEAT";
    c.fillStyle = "#ffb54e";
    compact(c, title, 585, 116, "italic bold");
    c.fillText(title, 39, 245);
    c.fillStyle = "#fff6df";
    compact(c, s.mission.title, 535, 54);
    c.fillText(s.mission.title, 43, 305);
    c.fillStyle = "#e7e9eb";
    c.font = "21px BarlowC";
    const names = lineup.map((u) => u.name).join("   /   ");
    compact(c, names, 510, 27);
    c.fillText(names, 45, 354);
    const rank = s.rank
      ? "RANK " + s.rank
      : v
        ? "LOCAL MATCH"
        : r
          ? r.region.toUpperCase()
          : "TEAM BATTLE";
    c.fillStyle = "#243140";
    c.fillRect(45, 390, 170, 49);
    c.strokeStyle = "#a88353";
    c.strokeRect(45, 390, 170, 49);
    c.fillStyle = "#ffd28a";
    compact(c, rank, 146, 28);
    c.fillText(rank, 57, 424);
    const count = fighters.length;
    for (let i = 0; i < count; i++) {
      const im = fighters[count - 1 - i];
      if (!im) continue;
      const j = count - 1 - i,
        maxW = count === 3 ? 260 : 340,
        maxH = j === 0 ? 359 : 305,
        scale = Math.min(maxW / im.width, maxH / im.height);
      const w = im.width * scale,
        h = im.height * scale,
        cx = (count === 3 ? 675 : 740) + j * (count === 3 ? 172 : 242),
        base = 483 - (j % 2) * 29;
      c.save();
      c.shadowBlur = 15;
      c.shadowOffsetY = 9;
      c.shadowColor = "#0b0e13a6";
      c.drawImage(im, cx - w / 2, base - h, w, h);
      c.restore();
    }
    c.fillStyle = "#111722ee";
    c.fillRect(0, 523, 1200, 145);
    c.fillStyle = "#ffb360";
    c.fillRect(45, 547, 34, 3);
    const winning = v ? v.teams[v.winner ?? v.side].stats : s.stats;
    const stats = [
      ["ROUNDS", s.round],
      ["DAMAGE DEALT", winning?.damage || 0],
      [
        "FIGHTERS STANDING",
        lineup.filter((u) => u.hp > 0).length + " / " + lineup.length,
      ],
    ];
    for (let i = 0; i < 3; i++) {
      const x = 45 + i * 258;
      c.fillStyle = "#b6bac4";
      c.font = "15px Consolas, monospace";
      c.fillText(stats[i][0], x, 578);
      c.fillStyle = "#f6f1df";
      c.font = "bold 50px BarlowC";
      c.fillText(String(stats[i][1]), x, 636);
    }
    c.fillStyle = "#ffc783";
    c.textAlign = "right";
    c.font = "italic bold 25px BarlowC";
    c.fillText("BATTLE RECORD", 1156, 632);
    return canvas;
  }
  function stagesArt(s) {
    const arc = s.mission?.arcIndex ?? 0;
    return "fields/arc" + arc + ".webp";
  }
  async function download(s) {
    const canvas = await render(s),
      blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
    if (!blob) throw Error("Could not render the battle card.");
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download =
      "Saga Tactics - " +
      s.mission.title.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 64) +
      ".png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return { render, download };
})();
