/* Campaign content and playable techniques. Add-on fighter packs use the same kit format. */
(() => {
  const root = typeof window === "undefined" ? globalThis : window;
  function fighter(
    id,
    name,
    role,
    description,
    strike,
    blast,
    beam,
    ultimate,
    utility,
    supportName,
    extra = {},
  ) {
    return {
      id,
      name,
      role,
      description,
      sprite: id,
      kit: { strike, blast, beam, ultimate, utility, supportName, ...extra },
    };
  }
  const fighters = [
    fighter(
      "goku",
      "Goku",
      "Vanguard",
      "A mobile striker with long staff reach as a child and overwhelming power as an adult.",
      "Meteor Rush",
      "Ki Blast",
      "Kamehameha",
      "Meteor Combination",
      "rally",
      "Fighting Spirit",
      { childKit: true, transform: "Kaio-ken", strain: 5 },
    ),
    fighter(
      "bulma",
      "Bulma",
      "Field medic",
      "Remote capsules restore an ally’s health. Her compact launchers keep her behind the front line.",
      "Spanner Swing",
      "Capsule Flare",
      "Rocket Capsule",
      "Capsule Barrage",
      "heal",
      "Medical Capsule",
      { ranged: true, medic: true },
    ),
    fighter(
      "yamcha",
      "Yamcha",
      "Skirmisher",
      "Wolf Fang techniques close the gap. Set a teammate up with a tracking feint.",
      "Wolf Fang Fist",
      "Pouncing Palm",
      "Wolf Fang Rush",
      "Wolf Fang Barrage",
      "mark",
      "Wolf Feint",
      { lunge: true },
    ),
    fighter(
      "krillin",
      "Krillin",
      "Tactician",
      "Blinds enemies with Solar Flare, letting the team reposition under pressure.",
      "Rising Kick",
      "Scattering Bullet",
      "Destructo Disc",
      "Scatter Kamehameha",
      "blind",
      "Solar Flare",
      { tailCutter: true },
    ),
    fighter(
      "roshi",
      "Master Roshi",
      "Mentor",
      "Protects endangered students and fires a devastating Kamehameha from range.",
      "Turtle Palm",
      "Afterimage Strike",
      "Kamehameha",
      "Max Power",
      "ward",
      "Turtle Guard",
    ),
    fighter(
      "tien",
      "Tien Shinhan",
      "Controller",
      "Marks a vulnerable opponent to amplify the next hit from a teammate.",
      "Crane Fist",
      "Dodon Ray",
      "Tri-Beam",
      "Four Witches",
      "mark",
      "Third Eye",
    ),
    fighter(
      "piccolo",
      "Piccolo",
      "Artillery",
      "Long-range attacks pierce armor. A barrier can protect an ally caught by a beam.",
      "Demon Assault",
      "Demon Blast",
      "Special Beam Cannon",
      "Explosive Demon Wave",
      "ward",
      "Demon Barrier",
      { range: 6 },
    ),
    fighter(
      "gohan",
      "Gohan",
      "Burst fighter",
      "Channels a teammate’s Ki and unleashes a powerful Masenko.",
      "Rising Kick",
      "Ki Blast",
      "Masenko",
      "Rage Burst",
      "rally",
      "Hidden Potential",
    ),
  ];
  // Leader kits are also available as exhibition fighters.
  for (const s of root.SAGA_STAGES) {
    if (fighters.some((f) => f.id === s.enemy)) continue;
    const [beam, blast, strike] = s.techniques;
    fighters.push(
      fighter(
        s.enemy,
        s.foe,
        "Challenger",
        "A campaign rival with three signature techniques.",
        strike,
        blast,
        beam,
        beam + " Barrage",
        "mark",
        "Battle Feint",
      ),
    );
    if (s.foeSprite) fighters.at(-1).sprite = s.foeSprite;
  }
  const allies = [
    ["Puar", "puar", "medic", "Shapeshift Feint"],
    ["Rabbit Mob Lookout", "grunt", "gunner", "Capsule Slinger"],
    ["Shu", "robot", "gunner", "Ninja Rocket"],
    ["Ring Partner", "turtlepupil", "striker", "Tag Rush"],
    ["Ring Partner", "turtlepupil", "striker", "Flying Kick"],
    ["Ring Partner", "turtlepupil", "medic", "Second Wind"],
    ["Recon Trooper", "grunt", "gunner", "Signal Shot"],
    ["Tower Technician", "robot", "medic", "Repair Pulse"],
    ["Ninja Brother", "turtlepupil", "striker", "Ambush Slash"],
    ["Pirate Robot", "pirate", "gunner", "Harpoon Shot"],
    ["Red Ribbon Scout", "grunt", "gunner", "Covering Fire"],
    ["HQ Mechanic", "robot", "medic", "Repair Capsule"],
    ["Baba’s Sparring Ghost", "turtlepupil", "striker", "Ghost Feint"],
    ["Crane Pupil", "turtlepupil", "gunner", "Crane Dart"],
    ["Demon Scout", "demon", "striker", "Wing Slash"],
    ["Demon Attendant", "demon", "medic", "Demon Renewal"],
    ["Demon Sentinel", "demon", "gunner", "Demon Ray"],
    ["Ring Partner", "turtlepupil", "striker", "Ox Rush"],
    ["Demon Double", "demon", "striker", "Echo Rush"],
    ["Scouter Relay", "robot", "gunner", "Scouter Lock"],
    ["Saibaman Sprout", "saibaman", "striker", "Acid Spit"],
    ["Saibaman Straggler", "saibaman", "striker", "Claw Rush"],
    ["Saiyan Afterimage", "vegeta", "gunner", "Ki Crossfire"],
    ["Power Ball", "powerball", "medic", "Lunar Pulse"],
  ];
  const party = (i) => {
    if (i === 0) return ["goku", "bulma"];
    if (i < 3) return ["goku", "bulma", "yamcha"];
    if (i < 13)
      return [
        "goku",
        "krillin",
        "yamcha",
        "bulma",
        ...(i === 5 ? [] : ["roshi"]),
      ];
    if (i < 19)
      return [
        "goku",
        "krillin",
        "yamcha",
        "bulma",
        ...(i > 13 ? ["tien"] : []),
      ];
    if (i === 19) return ["goku", "piccolo", "gohan"];
    if (i === 20) return ["krillin", "gohan", "piccolo", "tien", "yamcha"];
    if (i === 23) return ["gohan", "krillin", "goku"];
    return ["goku", "krillin", "gohan"];
  };
  const lessons = [
    {
      id: "trailblazer",
      name: "Trailblazer",
      description: "Each fighter’s first Move travels up to 4 hexes.",
      unlockAfter: 2,
    },
    {
      id: "turtle-breath",
      name: "Turtle Breathing",
      description: "Each fighter starts the battle with 2 extra Ki.",
      unlockAfter: 5,
    },
    {
      id: "karin-timing",
      name: "Karin’s Timing",
      description:
        "Your team’s first close strike each round deals 5 extra damage.",
      unlockAfter: 12,
    },
  ];
  function scenario(i) {
    const m = root.SAGA_STAGES[i];
    if (m.squad)
      return { ...m.squad, orbName: "Senzu bean", tailAssist: "Yajirobe" };
    const [name, sprite, role, technique] = allies[i];
    const wings = [{ name, sprite, role, technique }];
    if ([7, 11, 15, 16, 20, 21].includes(i))
      wings.push({
        ...wings[0],
        name:
          i >= 20
            ? "Saibaman Flanker"
            : "Reserve " + (role === "medic" ? "Guard" : "Scout"),
        role: "gunner",
        technique: i >= 20 ? "Acid Volley" : "Flanking Fire",
      });
    return {
      party: party(i).filter((id) => id !== m.enemy),
      required: i === 19 ? ["goku", "piccolo"] : i === 23 ? ["gohan"] : [],
      wings,
      restrainer: "goku",
      finisher: "piccolo",
      tailAssist: "Yajirobe",
      orbName: "Senzu bean",
      transformFrom: 21,
    };
  }
  function kit(f, stage, exhibition) {
    const k = { ...f.kit },
      i = stage.index;
    if (f.id === "goku") {
      if (i < 17) {
        k.strike = "Power Pole";
        k.reach = 2;
        k.ultimate = "Janken Rush";
      }
      if (i < 2) {
        k.blast = "Pole Vault";
        k.beam = "Power Pole Rush";
        k.lunge = true;
        k.range = 3;
      }
      if (i < 21 && !exhibition) delete k.transform;
      if (stage.ruleType === "awakening") {
        k.transform = "Super Saiyan";
        k.strain = 0;
      }
    }
    if (f.id === "krillin" && i < 20 && !exhibition) {
      k.beam = i >= 13 ? "Kamehameha" : "Turtle Rush";
      k.blast = "Leaping Kick";
      k.utility = "ward";
      k.supportName = "Turtle Guard";
    }
    if (f.id === "yamcha" && i >= 13) {
      k.beam = "Kamehameha";
      k.range = 5;
    }
    return k;
  }
  root.SAGA_DRAGONBALL = {
    id: "dragon-ball",
    name: "Dragon Ball",
    fighters,
    links: [
      {
        fighters: ["goku", "bulma"],
        name: "Capsule Slingshot",
        formation: "tandem",
        effect: "splash",
        strength: 50,
      },
      {
        fighters: ["goku", "krillin"],
        name: "Turtle School Rush",
        formation: "pincer",
        effect: "ward",
        strength: 53,
        minStage: 3,
      },
      {
        fighters: ["goku", "piccolo"],
        name: "Diversion Cannon",
        formation: "pincer",
        effect: "break",
        strength: 55,
        minStage: 19,
      },
      {
        fighters: ["gohan", "piccolo"],
        name: "Demon Crossfire",
        formation: "crossfire",
        effect: "splash",
        strength: 54,
        minStage: 20,
      },
    ],
    scenario,
    kit,
    lessons,
    stages: root.SAGA_STAGES,
    tailTechniques: ["Saiyan Rush", "Ki Volley", "Last Stand"],
  };
  root.SAGA_ACTIVE_CAMPAIGN ||= root.SAGA_DRAGONBALL;
})();
