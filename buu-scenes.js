/* Original pre-battle dialogue, staged with the same character art as the battle. */
(() => {
  const scenes = [
    [
      [
        "Mr. Satan",
        "mrsatan",
        "They rang the bell. Why is everybody still sitting down? Somebody bring my girl a stretcher!",
      ],
      [
        "Gohan",
        "adultgohan",
        "I can keep them away. You know the way to the medical tunnel.",
      ],
    ],
    [
      [
        "Dabura",
        "dabura",
        "There are three warriors outside the door. Only one of you has stopped watching it.",
      ],
      [
        "Gohan",
        "adultgohan",
        "His sword hasn't moved. His eyes followed Vegeta.",
      ],
    ],
    [
      ["Majin Vegeta", "majinvegeta", "Keep your eyes on me, Kakarot."],
      [
        "Gohan",
        "adultgohan",
        "I can hear something knocking inside the shell. Every time you two hit each other, it gets louder.",
      ],
    ],
    [
      [
        "Piccolo",
        "buupiccolo",
        "The little one is breathing. Give me the other boy.",
      ],
      [
        "Vegeta",
        "majinvegeta",
        "If either wakes up before you reach the ridge, keep flying.",
      ],
    ],
    [
      [
        "Goku",
        "adultgoku",
        "Keep your head down, Trunks. I'll get him looking up.",
      ],
      ["Majin Buu", "majinbuu", "Buu will watch. Show Buu something good."],
    ],
    [
      [
        "Piccolo",
        "buupiccolo",
        "There's no sky here. No sea. Just this floor and the door behind me.",
      ],
      [
        "Gotenks",
        "gotenks",
        "You could've mentioned the door before you blew it up.",
      ],
    ],
    [
      [
        "Gohan",
        "ultimategohan",
        "I left this gi folded on a bench. I didn't think there'd be a world to wear it in.",
      ],
      [
        "Super Buu",
        "superbuu",
        "You looked up before you landed. You're still counting who is missing.",
      ],
    ],
    [
      [
        "Goku",
        "adultgoku",
        "Take the earring. We can finish arguing after we get our boys out.",
      ],
      [
        "Vegeta",
        "ssj2vegeta",
        "The left ear? Kakarot, if you've got that wrong...",
      ],
    ],
    [
      [
        "Vegeta",
        "ssj2vegeta",
        "He's looking at me again. That's another few seconds. Use them.",
      ],
      [
        "Mr. Satan",
        "mrsatan",
        "A billion people at home, and nobody recognizes your voices. Give me a turn.",
      ],
      [
        "Goku",
        "buubasegoku",
        "I can feel the first hand go up. Now another one. Keep talking.",
      ],
    ],
  ];
  for (const [i, stage] of (window.SAGA_BUU || []).entries()) {
    stage.dialogue = scenes[i].map(([who, sprite, line]) => ({
      who,
      sprite: sprite === "buupiccolo" ? "piccolo" : sprite,
      line,
    }));
  }
})();
