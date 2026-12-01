/* Music and combat sounds are synthesized locally on the Web Audio clock. */
window.SagaSound = (() => {
  let ctx,
    master,
    fxBus,
    musicBus,
    noiseBuffer,
    timer,
    nextBeat = 0;
  let enabled = false,
    music = false,
    volume = 0.65;
  function init() {
    if (!ctx) {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioClass) return;
      ctx = new AudioClass();
      master = ctx.createGain();
      master.gain.value = 0.45 * volume;
      fxBus = ctx.createGain();
      musicBus = ctx.createGain();
      fxBus.gain.value = 0.83;
      musicBus.gain.value = 0.63;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.ratio.value = 6;
      fxBus.connect(master);
      musicBus.connect(master);
      master.connect(limiter);
      limiter.connect(ctx.destination);
      noiseBuffer = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * 0.5),
        ctx.sampleRate,
      );
      const samples = noiseBuffer.getChannelData(0);
      let seed = 723191;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = (seed / 2147483648 - 1) * 0.8;
      }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  function tone(bus, freq, d, type, gain, time, end = freq) {
    if (!ctx || ctx.state !== "running") return;
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = Math.max(ctx.currentTime, time),
      stop = t + d + 0.025;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(18, end), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(
      Math.max(0.001, gain),
      t + Math.min(0.016, d / 3),
    );
    g.gain.exponentialRampToValueAtTime(0.0001, stop);
    o.connect(g);
    g.connect(bus);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    o.start(t);
    o.stop(stop + 0.005);
  }
  function noise(bus, time, d, gain, hz) {
    if (!ctx || ctx.state !== "running") return;
    const s = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      t = Math.max(ctx.currentTime, time);
    s.buffer = noiseBuffer;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.8;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(filter);
    filter.connect(g);
    g.connect(bus);
    s.onended = () => {
      s.disconnect();
      g.disconnect();
      filter.disconnect();
    };
    s.start(t);
    s.stop(t + d + 0.008);
  }
  function tick() {
    if (
      !enabled ||
      !music ||
      document.hidden ||
      !ctx ||
      ctx.state !== "running"
    ) {
      nextBeat = 0;
      return;
    }
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + 0.025;
    while (nextBeat < now + 0.15)
      nextBeat += SagaScore.advance(
        (...a) => tone(musicBus, ...a),
        (...a) => noise(musicBus, ...a),
        nextBeat,
      );
  }
  function set(on, song) {
    if (on) init();
    if (on === enabled && song === music) return;
    enabled = on;
    music = song;
    clearInterval(timer);
    nextBeat = 0;
    if (ctx) {
      musicBus.gain.setTargetAtTime(
        on && song ? 0.63 : 0,
        ctx.currentTime,
        0.025,
      );
      fxBus.gain.setTargetAtTime(on ? 0.83 : 0, ctx.currentTime, 0.02);
    }
    if (on && song) {
      tick();
      timer = setInterval(tick, 50);
    }
  }
  function fx(id) {
    if (!enabled) return;
    init();
    if (!ctx || ctx.state !== "running") return;
    const play = (f, d, w, g, delay = 0, end = f) =>
      tone(fxBus, f, d, w, g, ctx.currentTime + delay, end);
    const burst = (delay, d, g, hz) =>
      noise(fxBus, ctx.currentTime + delay, d, g, hz);
    if (id === "team") {
      [196, 247, 294, 392].forEach((f, i) =>
        play(f, 0.18, "triangle", 0.4, i * 0.085),
      );
      play(160, 0.35, "sawtooth", 0.16, 0.3, 650);
      burst(0.52, 0.25, 0.37, 1600);
    } else if (id === "strike" || id === "hit") {
      play(144, 0.11, "triangle", 0.45, 0, 31);
      burst(0, 0.075, 0.28, 920);
    } else if (id === "beam" || id === "blast") {
      play(160, 0.2, "triangle", 0.41, 0, 900);
      play(840, 0.25, "sawtooth", 0.14, 0.14, 63);
      burst(0.17, 0.17, 0.17, 2500);
    } else if (["transform", "charge", "heal", "win", "lose"].includes(id)) {
      const melody = {
        win: [293.66, 369.99, 440, 587.33, 739.99, 880],
        lose: [293.66, 261.63, 220, 146.83],
        heal: [392, 494, 587],
        charge: [196, 294, 392, 587],
        transform: [147, 196, 247, 294, 392, 494, 588],
      }[id];
      melody.forEach((f, i) =>
        play(
          f,
          id === "lose" ? 0.4 : 0.23,
          "triangle",
          0.32,
          i * (id === "lose" ? 0.15 : 0.078),
        ),
      );
      if (id === "transform") burst(0, 0.38, 0.14, 870);
    } else if (id === "move") {
      play(210, 0.08, "triangle", 0.3);
      play(320, 0.085, "triangle", 0.24, 0.085);
    } else if (id === "guard") {
      play(380, 0.13, "sine", 0.35);
      play(194, 0.18, "triangle", 0.26, 0.04);
    } else play(510, 0.06, "sine", 0.28, 0, 690);
  }
  function mix(value) {
    volume = Math.max(0, Math.min(1, Number(value) || 0));
    if (master)
      master.gain.setTargetAtTime(0.45 * volume, ctx.currentTime, 0.025);
  }
  return {
    fx,
    set,
    mix,
    scene: (value) => SagaScore.choose(value),
    title: () => SagaScore.title(),
  };
})();
