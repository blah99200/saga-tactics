/* A challenge encodes the public scenario and seed in the URL fragment. */
window.SagaChallenge = (() => {
  const prefix = "#challenge=";
  function pack(data) {
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }
  function frontData(data) {
    const {
      front,
      team,
      seed,
      boats = 0,
      commander = null,
      rounds,
      evacuated = 0,
    } = data;
    if (
      !Number.isInteger(front) ||
      front < 0 ||
      front > 2 ||
      !Array.isArray(team) ||
      team.length !== 3 ||
      new Set(team).size !== 3 ||
      team.some((id) => !SagaBranch.pilots.includes(id)) ||
      !Number.isSafeInteger(seed) ||
      seed < 0 ||
      seed > 4294967295 ||
      !Number.isInteger(boats) ||
      boats < 0 ||
      boats > 3 ||
      ![null, "captured", "jammed", "delayed"].includes(commander) ||
      (front === 2 && (!boats || !commander)) ||
      !Number.isInteger(rounds) ||
      rounds < 1 ||
      rounds > 40 ||
      !Number.isInteger(evacuated) ||
      evacuated < 0 ||
      evacuated > 3
    )
      throw Error("Invalid front record.");
    return {
      v: 1,
      mode: "breakwater",
      front,
      team: [...team],
      seed,
      boats,
      commander,
      rounds,
      evacuated,
    };
  }
  function fromFront(s) {
    const b = s.branch,
      out = SagaBranch.outcome(s);
    return frontData({
      front: b.index,
      team: s.units
        .filter((u) => u.team === "hero")
        .slice(0, 3)
        .map((u) => u.fighterId),
      seed: s.rolls.seed,
      boats: b.prior.boats || 0,
      commander: b.prior.commander || null,
      rounds: s.round,
      evacuated: out.boats || 0,
    });
  }
  function encode(design, rounds) {
    const data = { v: 1, scenario: SagaLab.normalize(design) };
    if (Number.isInteger(rounds) && rounds > 0 && rounds <= design.rounds)
      data.target = rounds;
    return pack(data);
  }
  function parse(hash) {
    if (!hash.startsWith(prefix)) return null;
    const code = hash.slice(prefix.length);
    if (!/^[A-Za-z0-9_-]{1,16000}$/.test(code))
      throw Error("This challenge link is incomplete.");
    try {
      const bytes = Uint8Array.from(
        atob(code.replace(/-/g, "+").replace(/_/g, "/")),
        (c) => c.charCodeAt(0),
      );
      const data = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
      if (data.v !== 1) throw Error();
      if (data.mode === "breakwater") {
        const front = frontData(data);
        return { front, code: pack(front), target: front.rounds };
      }
      const scenario = SagaLab.normalize(data.scenario);
      const target =
        Number.isInteger(data.target) &&
        data.target >= 1 &&
        data.target <= scenario.rounds
          ? data.target
          : null;
      return { scenario, target, code: encode(scenario, target) };
    } catch {
      throw Error("This challenge link does not contain a valid scenario.");
    }
  }
  function link(code) {
    const page =
      location.protocol === "file:"
        ? "https://blah99200.github.io/saga-tactics/"
        : location.origin + location.pathname;
    return page + prefix + code;
  }
  async function copy(input, button) {
    try {
      await navigator.clipboard.writeText(input.value);
      button.textContent = "Copied";
    } catch {
      input.focus();
      input.select();
      button.textContent = "Link selected";
    }
  }
  function bindCopy(root) {
    const input = root.querySelector("[data-ch-url]"),
      button = root.querySelector("[data-ch-copy]");
    if (input && button) button.onclick = () => copy(input, button);
  }
  const escape = (s) =>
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
  function share(scenario, target, front) {
    const code = front ? pack(frontData(front)) : encode(scenario, target);
    return (
      '<label class="challenge-link">Send this link to a friend<input data-ch-url readonly value="' +
      escape(link(code)) +
      '"></label><button type="button" class="btn primary" data-ch-copy>Copy link</button>'
    );
  }
  function launch(incoming, profile) {
    const f = incoming.front;
    const battle = f
      ? SagaBranch.build(
          f.front,
          f.team,
          { 0: { boats: f.boats }, 1: { commander: f.commander } },
          { profile, seed: f.seed, reactions: profile.defenseMode || "ask" },
        )
      : SagaLab.launch(incoming.scenario, profile);
    battle.friendChallenge = {
      code: incoming.code,
      target: incoming.target,
      ...(f ? { front: f } : {}),
    };
    return battle;
  }
  return { parse, share, bindCopy, launch, fromFront };
})();
