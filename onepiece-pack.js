/* The Straw Hats as they leave East Blue, before the Grand Line. */
DBEngine.registerPack({
  id: "straw-hats",
  name: "One Piece",
  links: [
    {
      fighters: ["luffy", "zoro"],
      name: "Gum-Gum Crosscut",
      formation: "pincer",
      effect: "break",
      strength: 53,
    },
  ],
  fighters: [
    {
      id: "luffy",
      name: "Monkey D. Luffy",
      role: "Brawler",
      description:
        "Stretch across three hexes with Gum-Gum Pistol. Rocket into position beside a rival, or rally a crewmate for the next exchange.",
      kit: {
        strike: "Gum-Gum Pistol",
        blast: "Gum-Gum Rocket",
        beam: "Gum-Gum Bazooka",
        ultimate: "Gum-Gum Gatling",
        utility: "rally",
        supportName: "Captain’s Call",
        resource: "Stamina",
        reach: 3,
        range: 4,
        lunge: true,
      },
    },
    {
      id: "zoro",
      name: "Roronoa Zoro",
      role: "Swordsman",
      description:
        "Close the gap with Three-Sword Rush and break armor with Oni Giri. Turn a blade aside to protect a crewmate under pressure.",
      kit: {
        strike: "Cross Slash",
        blast: "Three-Sword Rush",
        beam: "Oni Giri",
        ultimate: "Three Thousand Worlds",
        utility: "ward",
        supportName: "Sword Parry",
        resource: "Stamina",
        range: 2,
        lunge: true,
      },
    },
    {
      id: "nami",
      name: "Nami",
      role: "Navigator",
      description:
        "Keep rivals two hexes away with a staff sweep. Read an opening from the back line so a crewmate can land the decisive hit.",
      kit: {
        strike: "Staff Sweep",
        blast: "Vaulting Strike",
        beam: "Three-Section Staff",
        ultimate: "Spinning Staff Flurry",
        utility: "mark",
        supportName: "Read the Opening",
        resource: "Stamina",
        reach: 2,
        range: 3,
        lunge: true,
      },
    },
    {
      id: "sanji",
      name: "Sanji",
      role: "Combat Cook",
      description:
        "Spring beside a rival with Épaule, then finish with Mouton Shot. A Baratie ration restores a wounded crewmate between kicks.",
      kit: {
        strike: "Collier",
        blast: "Épaule",
        beam: "Flanchet",
        ultimate: "Mouton Shot",
        utility: "heal",
        supportName: "Baratie Ration",
        resource: "Stamina",
        range: 3,
        lunge: true,
      },
    },
  ],
});
