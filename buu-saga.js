/* Late Dragon Ball Z incarnations and the nine operations of the Majin Buu saga. */
(() => {
  const cast = [
    [
      "adultgoku",
      "Goku · Super Saiyan 2",
      "Time-limited visitor",
      "Seven years of Other World training have raised Goku past his Cell Games strength. SSJ2 lets him meet Majin Vegeta head-on.",
      [940000, 900000, 960000, 98, 96, 73, 9],
      "Meteor Rush|Flash Feint|Kamehameha|Instant Kamehameha",
      "mark",
      "Instant Transmission",
    ],
    [
      "buubasegoku",
      "Goku · Gathering Earth’s Energy",
      "Exhausted Saiyan",
      "After Super Saiyan 3 exhausts his reserves, Goku gathers Earth's energy in his natural black-haired form. He relies on Vegeta to hold Kid Buu back.",
      [22000, 25000, 33000, 98, 96, 90, 4],
      "Defensive Palm|Feinting Step|Kamehameha|Meteor Combination",
      "ward",
      "Cover a Friend",
    ],
    [
      "buufinalgoku",
      "Goku · Super Saiyan",
      "Restored Saiyan",
      "Porunga restores Goku’s strength. He turns Super Saiyan for the final push. The Spirit Bomb’s destructive power comes from its donors.",
      [500000, 480000, 510000, 98, 97, 90, 10],
      "Meteor Rush|Energy Burst|Kamehameha|Instant Kamehameha",
      "ward",
      "Ready Stance",
    ],
    [
      "ssj2vegeta",
      "Vegeta · Super Saiyan 2",
      "Saiyan defender",
      "By the final battle, the prince can occupy Kid Buu briefly through skill and stubbornness. He cannot match Buu’s regeneration.",
      [900000, 880000, 925000, 97, 95, 72, 9],
      "Royal Combination|Energy Volley|Final Flash|Big Bang Attack",
      "ward",
      "Cover the Prince’s Flank",
    ],
    [
      "adultgohan",
      "Gohan · World Tournament",
      "Reluctant champion",
      "Gohan can still turn Super Saiyan 2. Years away from training have dulled his timing when he faces Dabura.",
      [570000, 545000, 563000, 84, 81, 85, 8],
      "Aerial Counter|Energy Burst|Kamehameha|Masenko",
      "mark",
      "Read the Opening",
    ],
    [
      "majinvegeta",
      "Majin Vegeta",
      "Possessed prince",
      "Vegeta accepts Babidi’s power to reach Goku’s level, then defies the wizard’s orders. Final Explosion costs his life.",
      [950000, 917000, 949000, 97, 94, 53, 9],
      "Royal Rush|Energy Rings|Atomic Blast|Final Flash",
      "mark",
      "Binding Rings",
    ],
    [
      "ssj3goku",
      "Goku · Super Saiyan 3",
      "Other World master",
      "The third transformation can occupy the original Buu and challenge Kid Buu. Its heavy energy expenditure limits sustained fighting.",
      [3600000, 3050000, 3350000, 98, 94, 70, 8],
      "Meteor Hammer|Instant Rush|Super Kamehameha|Twin Dragon Rush",
      "blind",
      "Afterimage",
    ],
    [
      "majinbuu",
      "Majin Buu",
      "Regenerating magician",
      "The round creature from Babidi’s shell survives catastrophic damage and rebuilds from scraps. He can overwhelm Majin Vegeta.",
      [2510000, 2850000, 1960000, 71, 83, 57, 10],
      "Elastic Haymaker|Body Crash|Innocence Cannon|Angry Explosion",
      "heal",
      "Majin Regeneration",
    ],
    [
      "superbuu",
      "Super Buu",
      "Predatory Majin",
      "After the evil Buu absorbs his good half, power and combat sense both rise. SSJ3 Gotenks can contest this body.",
      [8100000, 8480000, 7800000, 86, 90, 47, 10],
      "Stretching Pummel|Vanishing Volley|Assault Rain|Vice Shout",
      "heal",
      "Majin Regeneration",
    ],
    [
      "kidbuu",
      "Kid Buu",
      "Unrestrained Majin",
      "Purified of his absorptions, Buu is less powerful than Buuhan but strikes without restraint and recovers faster than Goku.",
      [3450000, 4100000, 3550000, 84, 77, 10, 10],
      "Wild Pummel|Elastic Assault|Planet Burst|Vanishing Ball",
      "heal",
      "Reassemble",
    ],
    [
      "buuhan",
      "Super Buu · Gohan Absorbed",
      "Absorbed champion",
      "Gohan’s power and Piccolo’s tactical knowledge put this Buu beyond either unfused Saiyan.",
      [23900000, 23200000, 21800000, 95, 92, 32, 10],
      "Stretching Uppercut|Guided Volley|Super Kamehameha|Ghost Kamikaze Attack",
      "heal",
      "Majin Regeneration",
    ],
    [
      "dabura",
      "Dabura",
      "Demon King",
      "Babidi’s servant can fight the rusty tournament Gohan and petrify others with his saliva. Goku compares his raw strength to Cell.",
      [560000, 552000, 554000, 90, 86, 35, 8],
      "Demon Blade|Flame Breath|Evil Impulse|Dark Sword Rush",
      "blind",
      "Stone Spit",
    ],
    [
      "babidi",
      "Babidi",
      "Possession wizard",
      "Babidi manipulates stronger fighters and feeds their stolen energy to Buu. His own body depends on barriers and attendants.",
      [95, 75, 66, 75, 99, 97, 8],
      "Staff Jab|Magic Shock|Barrier Pulse|Telekinetic Crush",
      "ward",
      "Wizard’s Barrier",
    ],
    [
      "gotenks",
      "Gotenks · Super Saiyan 3",
      "Metamoran fusion",
      "Goten and Trunks combine into a fighter who can match Super Buu and shout through dimensions. This form shortens their fusion time.",
      [8170000, 7600000, 8390000, 73, 72, 60, 8],
      "Rocket Kick|Galactic Donut|Victory Cannon|Super Ghost Kamikaze Attack",
      "mark",
      "Galactic Donut",
    ],
    [
      "ultimategohan",
      "Ultimate Gohan",
      "Awakened defender",
      "Elder Kai’s ritual releases Gohan’s dormant potential. He dominates unabsorbed Super Buu but is vulnerable to Buu’s stratagems.",
      [13500000, 12800000, 13300000, 94, 96, 86, 10],
      "Burst Rush|Explosive Wave|Super Kamehameha|Ultimate Masenko",
      "ward",
      "Protective Stance",
    ],
    [
      "vegito",
      "Super Vegito",
      "Potara fusion",
      "The joined Saiyans outclass Gohan-absorbed Buu, and use a barrier to enter his body deliberately.",
      [85000000, 79000000, 86000000, 100, 99, 92, 10],
      "Spirit Sword|Feinting Kick|Final Kamehameha|Big Bang Attack",
      "ward",
      "Energy Barrier",
    ],
    [
      "mrsatan",
      "Mr. Satan",
      "World champion",
      "A champion among ordinary people. His public credibility, courage and friendship with Buu accomplish what raw force cannot.",
      [4, 5, 5, 70, 12, 98, 3],
      "Dynamite Kick|Pocket Diversion|Megaton Punch|Champion’s Combination",
      "ward",
      "Shield a Bystander",
    ],
    [
      "buupiccolo",
      "Piccolo · Majin Crisis",
      "Lookout strategist",
      "Earth’s guardian trains the children and chooses whom to evacuate. He cannot overpower the new Majin.",
      [340000, 350000, 344000, 97, 96, 96, 9],
      "Demon Elbow|Hellzone Grenade|Special Beam Cannon|Light Grenade",
      "ward",
      "Escort Guard",
      "piccolo",
    ],
    [
      "spopovich",
      "Spopovich",
      "Majin enforcer",
      "The wizard’s spell lets a brutish tournament fighter ignore a broken neck. He remains far below a Super Saiyan.",
      [48, 80, 27, 39, 31, 16, 5],
      "Heavy Hook|Driving Shoulder|Energy Shock|Crushing Rush",
      "mark",
      "Corner the Target",
    ],
    [
      "yamu",
      "Yamu",
      "Energy thief",
      "Babidi’s other human servant carries the energy extractor. His flight and coordination make the theft possible.",
      [43, 45, 35, 55, 35, 53, 5],
      "Palm Strike|Low Feint|Diving Blow|Ambush Rush",
      "mark",
      "Scouter Signal",
    ],
  ];
  const typing = {
    buubasegoku: ["blunt", "blunt", "energy", "blunt"],
    mrsatan: ["blunt", "blunt", "blunt", "blunt"],
    spopovich: ["blunt", "blunt", "energy", "blunt"],
    yamu: ["blunt", "blunt", "blunt", "blunt"],
    dabura: ["slash", "energy", "energy", "slash"],
    vegito: ["energy", "blunt", "energy", "energy"],
    ssj3goku: ["blunt", "blunt", "energy", "blunt"],
    majinbuu: ["blunt", "blunt", "energy", "energy"],
    kidbuu: ["blunt", "blunt", "energy", "energy"],
    ultimategohan: ["blunt", "energy", "energy", "energy"],
  };
  const fighters = cast.map(
    ([
      id,
      name,
      role,
      description,
      stats,
      tech,
      utility,
      supportName,
      sprite,
    ]) => {
      const [strike, blast, beam, ultimate] = tech.split("|");
      const kit = {
        strike,
        blast,
        beam,
        ultimate,
        utility,
        supportName,
        resource: "Ki",
        range: 6,
      };
      if (typing[id]) kit.damageTypes = Object.freeze([...typing[id]]);
      if (["spopovich", "yamu", "mrsatan"].includes(id))
        Object.assign(kit, { range: 2, lunge: true, resource: "Stamina" });
      return { id, name, role, description, sprite: sprite || id, kit };
    },
  );
  DBEngine.registerPack({
    id: "majin-heroes",
    name: "Dragon Ball Z · Majin Buu",
    fighters,
  });
  SagaLore.registerSeries({
    domain: "dragon-ball-majin",
    series: "Dragon Ball",
    profiles: cast.map(
      ([id, name, role, why, stats, tech, utility, supportName, sprite]) => [
        id,
        "Majin Buu saga",
        role,
        stats,
        why,
        id === "mrsatan"
          ? "human civilian-support"
          : id.endsWith("buu") || id === "buuhan"
            ? "regenerate elastic majin"
            : "trained",
        sprite || id,
      ],
    ),
  });
  const pilot = (fighter, cell) => ({ fighter, cell });
  const hostile = (fighter, cell, role = "striker") => ({
    fighter,
    cell,
    role,
  });
  const point = (cell, label, sprite) => ({
    cell,
    label,
    ...(sprite ? { sprite } : {}),
  });
  function field(width, height, strokes) {
    const cells = Array.from({ length: height }, () => Array(width).fill("."));
    for (const [tile, x0, y0, x1, y1] of strokes) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) {
        const x = Math.round(x0 + ((x1 - x0) * i) / n),
          y = Math.round(y0 + ((y1 - y0) * i) / n);
        cells[y][x] = tile;
      }
    }
    return cells.map((row) => row.join(""));
  }
  const terrain = [
    [
      ["^", 4, 2, 11, 2],
      ["^", 4, 7, 11, 7],
      ["^", 4, 2, 4, 7],
      ["^", 11, 2, 11, 7],
      ["~", 0, 9, 15, 9],
    ],
    [
      ["^", 2, 2, 6, 0],
      ["^", 3, 8, 8, 5],
      ["^", 13, 1, 11, 7],
      ["~", 7, 9, 10, 4],
    ],
    [
      ["^", 3, 1, 6, 1],
      ["^", 4, 2, 7, 2],
      ["~", 1, 8, 9, 4],
      ["^", 9, 7, 15, 8],
      ["^", 11, 0, 14, 3],
    ],
    [
      ["^", 1, 2, 8, 1],
      ["^", 3, 5, 9, 7],
      ["^", 11, 7, 15, 4],
      ["~", 11, 0, 15, 2],
    ],
    [
      ["~", 0, 6, 6, 8],
      ["~", 0, 7, 5, 9],
      ["^", 4, 2, 9, 1],
      ["^", 9, 6, 13, 3],
      ["^", 13, 8, 15, 8],
    ],
    [
      ["^", 3, 1, 3, 8],
      ["^", 12, 1, 12, 8],
      ["^", 4, 1, 11, 1],
      ["^", 4, 8, 11, 8],
    ],
    [
      ["^", 1, 1, 5, 3],
      ["^", 11, 3, 14, 0],
      ["~", 0, 8, 9, 9],
      ["^", 8, 7, 15, 6],
    ],
    [
      ["^", 3, 1, 6, 1],
      ["^", 3, 8, 6, 8],
      ["~", 11, 0, 9, 9],
      ["~", 12, 0, 10, 9],
      ["^", 15, 2, 14, 5],
    ],
    [
      ["~", 0, 10, 7, 13],
      ["~", 0, 11, 5, 13],
      ["^", 3, 3, 8, 1],
      ["^", 6, 8, 12, 10],
      ["^", 13, 4, 16, 1],
      ["^", 13, 11, 18, 8],
      ["~", 18, 3, 19, 5],
    ],
  ];
  const stages = [];
  function mission(
    id,
    title,
    location,
    objective,
    heroes,
    enemies,
    story,
    points = [],
    goal = { type: "clear" },
  ) {
    const i = stages.length,
      width = i === 8 ? 20 : i > 4 ? 18 : 16,
      height = i === 8 ? 14 : i > 4 ? 12 : 10;
    const [intro, tactic, outro] = story;
    const operation = {
      id,
      title,
      location,
      width,
      height,
      arena: 47,
      field:
        "fields/" +
        [
          "buu-ring",
          "buu-chamber",
          "cell3",
          "cell5",
          "cell6",
          "buu-time",
          "cell7",
          "cell8",
          "buu-kai",
        ][i] +
        ".webp",
      limit: i === 8 ? 16 : 12,
      map: field(width, height, terrain[i]),
      heroes,
      waves: [
        {
          name:
            enemies[0].fighter === "kidbuu"
              ? "The last Majin"
              : "Opposing force",
          enemies,
        },
      ],
      goal,
    };
    stages.push({
      ...operation,
      operation,
      heroes: heroes.map((h) => h.displayFighter || h.fighter),
      objective,
      points,
      intro,
      tactic,
      outro,
      index: i,
    });
  }
  mission(
    "buu-broken-ring",
    "After the Bell",
    "25th World Tournament · Medical tunnel",
    "escort",
    [pilot("adultgohan", "2,5"), pilot("mrsatan", "4,7")],
    [hostile("spopovich", "10,5"), hostile("yamu", "12,4", "gunner")],
    [
      "The bell has rung, but Videl still hasn’t stood up. Gohan watches her father climb down past the ropes. Across the ring, Yamu closes his hand around a strange pointed vessel.",
      "Reach Videl’s stretcher and carry it to the medical tunnel. Gohan can cover the route. Mr. Satan is vulnerable if the enforcers catch him alone.",
      "A senzu bean brings the color back to Videl’s face. At the next bout, the Supreme Kai holds Gohan still. Yamu takes his energy and flies straight to his master, with the search party behind him.",
    ],
    [],
    {
      type: "rescue",
      passenger: point("6,5", "Videl’s stretcher"),
      extraction: point("1,7", "Medical tunnel"),
    },
  );
  mission(
    "buu-demon-king",
    "The Demon King’s Pause",
    "Babidi’s ship · Third level",
    "duel",
    [pilot("adultgohan", "3,4"), pilot("adultgoku", "2,7")],
    [hostile("dabura", "10,4")],
    [
      "Two stone figures stand at the ship entrance. Inside, Dabura lays a sword across his palm and waits. Gohan steps forward. Goku notices that Vegeta is watching him instead.",
      "Gohan must land a damaging attack against Dabura and survive his first response. Once Dabura falls to 70% HP, the Demon King withdraws to tell Babidi what he sensed in Vegeta.",
      "Dabura lowers his sword in the middle of Gohan’s advance. For an instant Gohan thinks he has won. Then Babidi’s voice enters Vegeta’s mind.",
    ],
  );
  mission(
    "buu-energy-debt",
    "Every Blow Wakes Him",
    "Mountain arena · Sealed chamber",
    "meter",
    [pilot("adultgoku", "3,3"), pilot("adultgohan", "3,7")],
    [hostile("majinvegeta", "8,3"), hostile("babidi", "12,7", "gunner")],
    [
      "Vegeta’s forehead now carries Babidi’s mark. Goku meets him on empty ground while Gohan races toward the shell. Deep below them, a needle creeps across a brass dial.",
      "The shell starts at 62 energy. Goku must occupy Vegeta with Hold the Duel within 3 hexes. Gohan must reach the hatch and Warn the Supreme Kai. Each 4 HP dealt or taken adds 1 energy. At 100, Buu wakes before the warning.",
      "The Supreme Kai gets the warning. It buys him enough time to reach the chamber, but the energy from the duel keeps coming. Steam curls from the shell.",
    ],
    [point("10,7", "Shell hatch")],
  );
  mission(
    "buu-final-atonement",
    "For the First Time",
    "The wasteland · Impact basin",
    "sacrifice",
    [pilot("majinvegeta", "5,4"), pilot("buupiccolo", "3,7")],
    [hostile("majinbuu", "10,4")],
    [
      "Vegeta pulls Trunks close. Piccolo understands what the prince means to do before he sees Vegeta raise his hand. There are two unconscious boys to carry and one very small window to get away.",
      "Piccolo must pick up the boys and reach the ridge. Once they are clear, use Vegeta’s Final Explosion within 4 hexes of Buu.",
      "The light reaches the horizon. Vegeta’s body turns to stone and crumbles. Piccolo sets the boys down beyond the ridge. Far behind him, pieces of pink flesh begin crawling together.",
    ],
    [point("5,7", "Goten and Trunks"), point("1,8", "Sheltered ridge")],
  );
  mission(
    "buu-borrowed-minute",
    "The Time a Child Needs",
    "Western approaches · Capsule road",
    "ascend",
    [pilot("adultgoku", "3,5"), pilot("buupiccolo", "1,7")],
    [hostile("majinbuu", "10,4"), hostile("babidi", "13,3", "gunner")],
    [
      "Trunks is halfway to the Dragon Radar. Babidi orders Buu to destroy West City. Goku puts himself between the pink giant and the road and asks if Buu has ever seen the next level.",
      "Use Show Super Saiyan 3, then keep Goku standing through two enemy phases. The form drains 2 Ki per enemy phase. Piccolo can cover him while Trunks retrieves the radar.",
      "Goku feels the cost before his hair falls back into place. Trunks has the radar. On the way home, Buu asks his master a question that Babidi should answer more carefully.",
    ],
  );
  mission(
    "buu-through-the-wall",
    "A Hole in Forever",
    "Hyperbolic Time Chamber",
    "escape",
    [pilot("gotenks", "5,4"), pilot("buupiccolo", "3,6")],
    [hostile("superbuu", "11,4")],
    [
      "Piccolo brings his hand down. The door vanishes. For a moment the chamber is a white world without an exit. Then Buu screams, and the wall of the world itself tears.",
      "Move Piccolo to the door seal and destroy it. Bring Gotenks to the dimensional scar and use Vice Shout to cut a way home.",
      "A second rip opens onto the Lookout. Gotenks tumbles through with Piccolo at his heels. The world outside is terribly quiet.",
    ],
    [point("5,7", "Door seal"), point("12,5", "Dimensional scar")],
  );
  mission(
    "buu-awakened-son",
    "A Different Gohan",
    "Earth · Crater country",
    "overpower",
    [pilot("ultimategohan", "3,5"), pilot("buupiccolo", "2,8")],
    [hostile("superbuu", "11,5")],
    [
      "A familiar ki touches down beside Piccolo. No golden hair, no roar. Gohan takes off the wristbands Kibito gave him and asks Buu to step away from the children.",
      "Force Super Buu below 50% HP with Ultimate Gohan still standing. Piccolo can shield Gohan or help attack.",
      "Buu answers with a blast of his own body. An hour later he returns with a plan for the fusion’s short clock. Gotenks, Piccolo, then Gohan disappear into the pink mass.",
    ],
  );
  mission(
    "buu-potara",
    "One Earring Each",
    "Earth · Last battlefield",
    "fusion",
    [pilot("adultgoku", "3,6"), pilot("ssj2vegeta", "5,7")],
    [hostile("buuhan", "12,5")],
    [
      "Goku catches the second earring before it hits the dirt. Vegeta wants an explanation. Goku points at the face that used to belong to his son. Vegeta takes the earring.",
      "Bring Goku beside Vegeta, both with actions remaining, and select Potara Fusion. As Super Vegito, weaken Buuhan to 70% and use Enter Behind a Barrier within 3 hexes.",
      "Buu shouts in triumph. Inside him, a small shield still shines. The fusion separates. Goku and Vegeta cut their friends loose, then tear the good Buu from his pod. Outside, a much smaller Majin opens its eyes.",
    ],
  );
  mission(
    "buu-earth-answers",
    "Raise Your Hands",
    "Sacred World of the Kais",
    "earth",
    [
      { ...pilot("adultgoku", "4,7"), displayFighter: "buubasegoku" },
      pilot("ssj2vegeta", "8,6"),
      pilot("mrsatan", "3,10"),
    ],
    [hostile("kidbuu", "13,6")],
    [
      "Earth is back. Its people are alive. The voice in the sky asks for their energy, and most hands stay down. On the Kai world Vegeta steps forward again. Mr. Satan recognizes a silence he once heard before every title fight.",
      "Vegeta buys time twice within 4 hexes of Kid Buu. Goku gathers the Spirit Bomb twice in base form. Reach the speaking point with Mr. Satan and Call to Earth. Launch within 9 hexes: Porunga restores Goku’s energy for the final Super Saiyan push.",
      "For once Mr. Satan hears the whole Earth cheer from somewhere else. Vegeta lowers two fingers. Goku gives Buu a quiet farewell and pushes. When the light clears, the grass on the Kai world is still moving.",
    ],
    [point("9,12", "Earth speaking point")],
  );
  const route = {
    key: "buu",
    id: "majin-buu",
    title: "Majin Buu Saga",
    region: "Dragon Ball Z",
    chapter: "Episode",
    log: "Saga journal",
    levels: "The Majin crisis",
    entry: "Enter saga",
    finish: "Earth answers",
    retry: "Regroup",
    team: "DRAGON TEAM",
    blurb:
      "From the tournament ring to the Sacred World of the Kais. Nine battles follow the energy that wakes Buu, the people he absorbs, and the voices that finally stop him.",
    banner: "fields/buu-kai.webp",
    stages,
    storage: "buuClears",
    slot: "buuBattle",
    create(stage, i, profile) {
      const defaults = Object.fromEntries(
        stage.operation.heroes
          .map((h) => h.fighter)
          .filter((id) => profile.defenseDefaults?.[id])
          .map((id) => [id, profile.defenseDefaults[id]]),
      );
      return DBEngine.createOperation(stage.operation, {
        routeKey: "buu",
        routeIndex: i,
        profile,
        reactions: profile.defenseMode || "ask",
        defaults,
      });
    },
  };
  window.SAGA_BUU = stages;
  SagaRoutes.register(route);
})();
