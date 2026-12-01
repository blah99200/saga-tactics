/* Team 7's first escort outside the Leaf. These are the original genin-era kits. */
DBEngine.registerPack({
  id: "team-seven-waves",
  name: "Team 7 · Land of Waves",
  links: [
    {fighters: ["geninnaruto", "geninsasuke"], name: "Shadow Windmill Shuriken", formation: "pincer", effect: "break", strength: 54},
    {fighters: ["sakura", "geninsasuke"], name: "Escort Crossfire", formation: "crossfire", effect: "ward", strength: 46},
    {fighters: ["sakura", "kakashi"], name: "Guard the Bridge", formation: "tandem", effect: "ward", strength: 49},
    {fighters: ["geninnaruto", "kakashi"], name: "Decoy and Lightning", formation: "crossfire", effect: "mark", strength: 51},
  ],
  fighters: [
    {
      id: "geninnaruto", name: "Naruto · Genin", role: "Decoy",
      description: "Send a shadow clone around the flank. A feint draws eyes off Sasuke’s second shuriken.",
      kit: {
        strike: "Kunai Rush", blast: "Shadow Clone Feint", beam: "Shadow Clone Assault", ultimate: "Multi Shadow Clone Swarm",
        utility: "mark", supportName: "Transformation Decoy", resource: "Chakra", lunge: true, range: 3,
      },
    },
    {
      id: "geninsasuke", name: "Sasuke · Genin", role: "Fire Style",
      description: "Throw from the opposite flank. Fireball Jutsu can reach a target six hexes away, leaving room for Naruto’s decoy.",
      kit: {
        strike: "Kunai Counter", blast: "Shuriken Volley", beam: "Fireball Jutsu", ultimate: "Shadow Shuriken",
        utility: "mark", supportName: "Find the Blind Side", resource: "Chakra", ranged: true, range: 6,
      },
    },
    {
      id: "sakura", name: "Sakura Haruno", role: "Escort Guard",
      description: "Stand between the enemy and a teammate. Escort Guard cuts the damage they take during the enemy phase.",
      kit: {
        strike: "Kunai Parry", blast: "Intercepting Step", beam: "Crossed Kunai", ultimate: "Guard Break Rush",
        utility: "ward", supportName: "Escort Guard", resource: "Chakra", lunge: true, range: 2,
      },
    },
    {
      id: "kakashi", name: "Kakashi Hatake", role: "Copy Ninja",
      description: "Send the tracking hounds after a dangerous target to interrupt its forecast. Lightning Blade closes the next exchange.",
      kit: {
        strike: "Silent Takedown", blast: "Water Dragon Jutsu", beam: "Lightning Blade", ultimate: "Copy Ninja Assault",
        utility: "blind", supportName: "Tracking Hounds", resource: "Chakra", range: 4,
      },
    },
  ],
});

DBEngine.registerPack({
  id: "mist-waves",
  name: "Rogue Ninja · Land of Waves",
  links: [
    {fighters: ["gozu", "meizu"], name: "Demon Brothers’ Chain", formation: "pincer", effect: "break", strength: 51},
    {fighters: ["zabuza", "haku"], name: "Mist and Needles", formation: "crossfire", effect: "mark", strength: 54},
  ],
  fighters: [
    {
      id: "gozu", name: "Gōzu", role: "Chain Ambusher",
      description: "Strike from one side while Meizu takes the other. The serrated chain reaches a second hex.",
      kit: {
        strike: "Gauntlet Sweep", blast: "Chain Hook", beam: "Crossing Chain", ultimate: "Demon Claw Rush",
        utility: "mark", supportName: "Catch the Sleeve", resource: "Chakra", reach: 2, lunge: true, range: 3,
      },
    },
    {
      id: "meizu", name: "Meizu", role: "Chain Partner",
      description: "Pick a firing line through the enemy formation. Gōzu can punish anyone drawn into that line.",
      kit: {
        strike: "Claw Check", blast: "Chain Sweep", beam: "Chain Snap", ultimate: "Twin Gauntlet Strike",
        utility: "mark", supportName: "Draw the Chain Tight", resource: "Chakra", reach: 2, range: 4,
      },
    },
    {
      id: "zabuza", name: "Zabuza Momochi", role: "Demon of the Mist",
      description: "Vanish into the fog to cancel one enemy forecast. The Executioner’s Blade sweeps a target up to two hexes away.",
      kit: {
        strike: "Executioner’s Sweep", blast: "Hidden Mist Assault", beam: "Water Dragon Jutsu", ultimate: "Silent Killing",
        utility: "blind", supportName: "Hidden Mist Jutsu", resource: "Chakra", reach: 2, range: 5,
      },
    },
    {
      id: "haku", name: "Haku", role: "Ice Mirror",
      description: "Fight at the edge of senbon range. A mirror feint interrupts the enemy long enough to change position.",
      kit: {
        strike: "Senbon Counter", blast: "Needle Volley", beam: "Crystal Ice Mirrors", ultimate: "A Thousand Needles",
        utility: "blind", supportName: "Mirror Feint", resource: "Chakra", ranged: true, range: 6,
      },
    },
    {
      id: "waterclone", name: "Water Clone", role: "Mist Decoy",
      description: "A water double takes the open lane while Zabuza approaches. It can protect an ally through the enemy phase.",
      kit: {
        strike: "Water Blade", blast: "Breaking Wave", beam: "Clone Ambush", ultimate: "Riptide Rush",
        utility: "ward", supportName: "Liquid Screen", resource: "Chakra", lunge: true, range: 2,
      },
    },
    {
      id: "iceimage", name: "Mirror Image", role: "Ice Reflection",
      description: "Haku’s reflection attacks from another angle. Its narrow lines of senbon punish teammates who stand together.",
      kit: {
        strike: "Frozen Needle", blast: "Mirror Volley", beam: "Reflected Senbon", ultimate: "Needle Lattice",
        utility: "mark", supportName: "Catch the Reflection", resource: "Chakra", ranged: true, range: 6,
      },
    },
  ],
});

window.SAGA_WAVES = [
  {
    id: "dry-road", title: "The Puddle on a Dry Road", location: "Land of Fire · Border Road",
    enemyIds: ["gozu", "meizu"], heroes: ["geninsasuke", "sakura"], arena: 1,
    intro: "It hasn’t rained for days. The puddle beside Tazuna’s cart ripples anyway. A chain whips across the road, Kakashi vanishes from sight, and the two figures turn toward the bridge builder. Sakura draws her kunai.",
    outro: "Kakashi steps out from the trees, and the brothers’ chain goes slack. Tazuna admits a shipping magnate wants him dead. The team could turn back. Naruto wraps his shaking hand and asks to keep walking.",
    tactic: "Sakura can guard Sasuke before the chain comes tight. Spread out to open Escort Crossfire, which shields both partners.",
    field: "fields/waves0.webp",
  },
  {
    id: "the-water-prison", title: "The Second Shuriken", location: "Land of Waves · Reed Shore",
    enemyIds: ["zabuza", "waterclone"], heroes: ["geninnaruto", "geninsasuke"], arena: 4,
    intro: "Zabuza stands on the lake with one hand inside a sphere of water. Kakashi cannot move. A second Zabuza steps onto shore. Naruto puts a folded windmill shuriken in Sasuke’s palm. For once, Sasuke understands the plan without a word.",
    outro: "The first blade passes Zabuza. The shadow behind it changes shape. He lets go of the prison, and Kakashi takes over. At the edge of the reeds, a masked tracker collects the fallen swordsman with surprising care.",
    tactic: "Free Kakashi while the water clone pursues. Move Naruto beside Sasuke and choose Support · Become the Second Shuriken. On this round or the next, bring Sasuke within four hexes of Zabuza and choose Attack · Double Shuriken Throw.",
    field: "fields/waves1.webp",
  },
  {
    id: "inside-the-mirrors", title: "Two Shadows in the Ice", location: "Unfinished Bridge · Mirror Circle",
    enemyIds: ["haku", "iceimage"], heroes: ["geninsasuke", "geninnaruto"], arena: 9,
    intro: "Sasuke sees the masked hunter reflected in every slab of ice. Help arrives in the form of an orange jacket, landing inside the ring. Outside, Kakashi’s voice disappears into the mist. The first senbon touches the stone.",
    outro: "The last reflection falls away. Behind the broken mask is the gentle stranger Naruto met in the woods. When Haku asks him to finish the fight, Naruto lowers his hand.",
    tactic: "Break the Mirror Image. When Haku aims at Naruto’s tile, adjacent Sasuke can choose Support · Intercept the Senbon. It costs a quarter of Sasuke’s maximum HP and awakens Naruto’s red chakra for two rounds. Once the ice breaks, bring Naruto within two hexes of Haku and choose Support · Lower Your Kunai.",
    field: "fields/waves2.webp",
  },
  {
    id: "when-the-snow-falls", title: "What a Shinobi Leaves Behind", location: "Tazuna’s Bridge · Eastern Span",
    enemyIds: ["zabuza", "waterclone"], heroes: ["kakashi", "sakura"], arena: 17,
    intro: "On the other side of the mist, Sakura can hear Tazuna breathing behind her. Somewhere close, metal scrapes stone. Kakashi presses his palm to the bridge. A pack of tracking hounds races under the fog.",
    outro: "Haku reaches Zabuza first and takes the blow meant for him. After Gatō arrives, Zabuza turns on the man who hired them. His last request is to lie beside Haku. Later, the team leaves flowers on the hill. Below them, the people of Waves finish their bridge.",
    tactic: "Use Tracking Hounds to interrupt Zabuza’s forecast and Sakura’s guard to cover the next exchange. Staying within two hexes of one another opens their tandem technique.",
    field: "fields/waves3.webp",
  },
];
