/* Original eight-bar game themes. Scale degrees drive melody and accompaniment. */
window.SagaScore = (() => {
  const major = [0, 2, 4, 5, 7, 9, 11],
    minor = [0, 2, 3, 5, 7, 8, 10],
    dorian = [0, 2, 3, 5, 7, 9, 10];
  const tracks = {
    majin: {
      title:"The Needle Moves", bpm:103, root:52, scale:minor,
      roots:[0,0,3,1,0,5,4,1],voice:"bell",color:"space",
      pattern:[0,1,0,-2,4,3,1,0,7,6,4,1,0,3,1,-1],rhythm:[0,3,6,10,14],
    },
    earth: {
      title:"Hands Across the Earth", bpm:116,root:62,scale:major,
      roots:[0,4,5,3,0,2,3,4],voice:"brass",color:"march",
      pattern:[0,2,4,7,6,4,5,7,9,8,7,4,3,5,4,2],rhythm:[0,3,6,8,11,14],
    },
    signal: {
      title: "The Second Whistle",
      bpm: 108,
      root: 62,
      scale: dorian,
      roots: [0,0,3,2,5,3,1,4],
      voice: "flute",
      pattern: [7,9,4,2,0,3,4,6,7,9,11,9,7,5,4,2],
      rhythm: [0,3,7,10,12,15],
      color: "signal",
    },
    circuit: {
      title: "No Reading on the Scouter",
      bpm: 120, root: 54, scale: minor,
      roots:[0,0,1,4,0,5,3,4], voice:"bell",
      pattern:[0,4,3,2,0,-1,1,4,3,0,5,6,4,2,1,0],
      rhythm:[0,2,5,8,10,13,15], color:"drive",
    },
    cloud: {
      title: "On a Golden Cloud",
      bpm: 112,
      root: 62,
      scale: major,
      roots: [0, 3, 4, 0, 5, 3, 4, 0],
      voice: "flute",
      pattern: [0, 2, 4, 7, 6, 4, 2, 1, 0, 4, 5, 7, 9, 7, 4, 2],
      rhythm: [0, 3, 6, 10, 12],
      color: "wood",
    },
    ring: {
      title: "The Tournament Bell",
      bpm: 130,
      root: 60,
      scale: dorian,
      roots: [0, 0, 3, 4, 0, 5, 4, 0],
      voice: "brass",
      pattern: [0, 0, 2, 4, 3, 2, 1, 0, 4, 5, 7, 4, 2, 1, 4, 0],
      rhythm: [0, 2, 5, 8, 11, 14],
      color: "march",
    },
    army: {
      title: "Red Ribbon Signal",
      bpm: 123,
      root: 57,
      scale: minor,
      roots: [0, 5, 3, 4, 0, 2, 5, 4],
      voice: "reed",
      pattern: [0, 4, 3, 2, 0, -1, 2, 4, 1, 4, 6, 5, 4, 2, 1, -1],
      rhythm: [0, 3, 6, 8, 10, 14],
      color: "march",
    },
    namek: {
      title: "Under Three Suns",
      bpm: 101,
      root: 62,
      scale: dorian,
      roots: [0, 3, 0, 6, 3, 5, 6, 0],
      voice: "bell",
      pattern: [0, 4, 8, 7, 4, 2, 3, 5, 7, 8, 10, 8, 5, 4, 2, 0],
      rhythm: [0, 4, 7, 11, 14],
      color: "space",
    },
    crisis: {
      title: "The Last Five Minutes",
      bpm: 144,
      root: 53,
      scale: minor,
      roots: [0, 0, 5, 6, 3, 5, 4, 4],
      voice: "brass",
      pattern: [0, 2, 0, 4, 3, 2, 0, -1, 0, 3, 5, 7, 6, 5, 4, 2],
      rhythm: [0, 2, 4, 7, 10, 12, 14],
      color: "drive",
    },
    sea: {
      title: "A Flag in the Wind",
      bpm: 123,
      root: 65,
      scale: major,
      roots: [0, 4, 5, 3, 0, 5, 4, 0],
      voice: "reed",
      pattern: [0, 2, 4, 5, 4, 2, 1, 0, 4, 7, 6, 5, 4, 2, 1, 0],
      rhythm: [0, 3, 6, 8, 11, 14],
      color: "wood",
    },
    mist: {
      title: "Mist at First Light",
      bpm: 92,
      root: 57,
      scale: minor,
      roots: [0, 0, 5, 3, 0, 6, 4, 0],
      voice: "flute",
      pattern: [0, 1, 4, 3, 1, 0, -2, 0, 4, 6, 7, 6, 4, 3, 1, 0],
      rhythm: [0, 5, 8, 11, 14],
      color: "mist",
    },
  };
  const tones = {
    flute: ["sine", 0.26, 0.37],
    bell: ["sine", 0.25, 0.55],
    reed: ["triangle", 0.32, 0.27],
    brass: ["sawtooth", 0.11, 0.21],
  };
  let key = "cloud",
    beat = 0,
    phrase = 0;
  function choose(scene) {
    const next =
      typeof scene === "number"
        ? [
            "cloud",
            "ring",
            "army",
            "crisis",
            "ring",
            "crisis",
            "namek",
            "army",
            "crisis",
            "circuit",
            "circuit",
            "crisis",
          ][scene] || "ring"
        : {
            home: "cloud",
            cup: "ring",
            dojo: "cloud",
            versus: "ring",
            exhibition: "ring",
            voyage: "sea",
            waves: "mist",
            chronicle: "signal",
            breakwater:"signal",
            buu:"majin",
            "buu-final":"earth",
            trials: "ring",
            cinema: "namek",
          }[scene] || "cloud";
    if (next !== key) {
      key = next;
      beat = 0;
      phrase = 0;
    }
  }
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function pitch(t, i, octave = 0) {
    const index = ((i % 7) + 7) % 7;
    return hz(t.root + t.scale[index] + 12 * (Math.floor(i / 7) + octave));
  }
  function advance(voice, noise, when) {
    const t = tracks[key],
      step = beat % 16,
      bar = Math.floor(beat / 16) % 8,
      root = t.roots[bar],
      dt = 60 / t.bpm / 4;
    const player = (i, d, type, g, oct = 0, delay = 0) =>
      voice(pitch(t, i, oct), d, type, g, when + delay);
    if (t.color === "signal" && bar % 4 === 0 && (step === 0 || step === 3)) {
      player(step === 0 ? 7 : 9, dt * 2.35, "sine", .14, 1);
      player(step === 0 ? 7 : 9, dt * 1.7, "sine", .035, 1, dt * 1.6);
    }
    if (
      step === 0 ||
      step === 8 ||
      ((t.color === "drive" || t.color === "march") && step % 4 === 0)
    ) {
      player(root + (step === 8 ? 4 : 0), dt * 2.7, "triangle", 0.42, -2);
      voice(t.color === "mist" ? 88 : 123, dt * 1.5, "sine", 0.3, when, 41);
    }
    if (step % 4 === 2)
      noise(when, dt * 0.5, t.color === "drive" ? 0.085 : 0.036, 5500);
    if ((step === 4 || step === 12) && t.color !== "space") {
      noise(when, dt, t.color === "mist" ? 0.035 : 0.1, 1700);
      voice(152, dt * 0.8, "triangle", 0.12, when, 79);
    }
    if ((step === 2 || step === 10) && t.color !== "mist") {
      player(root + 2, dt * 1.25, "triangle", 0.1);
      player(root + 4, dt * 1.2, "triangle", 0.09);
    }
    if (step === 0 && ["space", "mist"].includes(t.color)) {
      player(root, dt * 12, "sine", 0.08);
      player(root + 4, dt * 12, "sine", 0.045);
    }
    if (t.rhythm.includes(step)) {
      const [type, gain, length] = tones[t.voice],
        n = root + t.pattern[(phrase + Math.floor(bar / 2)) % t.pattern.length];
      player(n, length, type, gain);
      if (t.voice === "bell") player(n + 7, 0.14, "sine", 0.065);
      if (t.voice === "flute" || t.color === "space")
        player(n, length * 0.65, "sine", gain * 0.16, 0, dt * 1.5);
      phrase++;
    }
    beat = (beat + 1) % 128;
    if (beat === 0) phrase = 0;
    return dt;
  }
  return { choose, advance, title: () => tracks[key].title };
})();
