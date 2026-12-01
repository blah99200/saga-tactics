DBEngine.registerPack({
  id: "namek-allies",
  name: "Planet Namek",
  fighters: [
    {
      id: "dende",
      name: "Dende",
      sprite: "dende",
      role: "Healer",
      description:
        "A young Namekian healer keeps stronger teammates on their feet from behind cover.",
      kit: {
        strike: "Palm Feint",
        blast: "Diversion Flash",
        beam: "Spirit Flare",
        ultimate: "Namekian Light",
        utility: "heal",
        supportName: "Healing Hands",
        medic: true,
      },
    },
    {
      id: "nail",
      name: "Nail",
      sprite: "nail",
      role: "Guardian",
      description:
        "The Grand Elder’s protector draws enemy attention and guards an exposed teammate.",
      kit: {
        strike: "Guardian Palm",
        blast: "Namekian Burst",
        beam: "Mystic Flash",
        ultimate: "Guardian’s Resolve",
        utility: "ward",
        supportName: "Elder’s Guard",
      },
    },
    {
      id: "jeice",
      name: "Jeice",
      sprite: "jeice",
      role: "Gunner",
      description:
        "The Ginyu Force’s red flanker marks a target and follows up with Crusher Ball.",
      kit: {
        strike: "Red Rush",
        blast: "Crusher Ball",
        beam: "Red Magma",
        ultimate: "Space Mach Attack",
        utility: "mark",
        supportName: "Scouter Lock",
        ranged: true,
      },
    },
    {
      id: "ssjgoku",
      name: "Super Saiyan Goku",
      sprite: "ssjgoku",
      role: "Power fighter",
      description:
        "The warrior awakened on Namek brings a powerful close-range finisher to Exhibition.",
      kit: {
        strike: "Meteor Smash",
        blast: "Flash Burst",
        beam: "Super Kamehameha",
        ultimate: "Furious Kamehameha",
        utility: "rally",
        supportName: "Golden Spirit",
      },
    },
  ],
});
