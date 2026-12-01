/* An East Blue side story. Chapter order is independent of the Dragon Ball campaign. */
DBEngine.registerPack({
  id: "east-blue-rivals",
  name: "East Blue Pirates",
  fighters: [
    {
      id: "buggy",
      name: "Buggy the Clown",
      role: "Trickster",
      description:
        "Throw a detached knife hand past the front line. The Chop-Chop feint makes an opponent waste its next attack.",
      kit: {
        strike: "Four-Knife Fan",
        blast: "Chop-Chop Cannon",
        beam: "Buggy Ball",
        ultimate: "Chop-Chop Festival",
        utility: "blind",
        supportName: "Chop-Chop Feint",
        reach: 2,
        ranged: true,
        resource: "Stamina",
      },
    },
    {
      id: "kuro",
      name: "Captain Kuro",
      role: "Assassin",
      description:
        "Slip around the front line with Pussyfoot Maneuver. Black Cat Claws can then strike from the new position.",
      kit: {
        strike: "Black Cat Claws",
        blast: "Pussyfoot Maneuver",
        beam: "Silent Slash",
        ultimate: "Out of the Bag",
        utility: "mark",
        supportName: "Perfect Plan",
        lunge: true,
        range: 3,
        resource: "Stamina",
      },
    },
    {
      id: "krieg",
      name: "Don Krieg",
      role: "Siege Captain",
      description:
        "Keep opponents under fire with the shoulder cannons. Reinforce a crewmate with the plated shield before the counterattack.",
      kit: {
        strike: "Battle Spear",
        blast: "Shoulder Cannons",
        beam: "Great Battle Spear",
        ultimate: "Exploding Spear",
        utility: "ward",
        supportName: "Plated Shield",
        ranged: true,
        range: 5,
        resource: "Stamina",
      },
    },
    {
      id: "arlong",
      name: "Arlong",
      role: "Fish-Man Captain",
      description:
        "Shark on Darts closes the gap in a single rush. Kiribachi reaches across two hexes once the prey is cornered.",
      kit: {
        strike: "Kiribachi",
        blast: "Shark on Darts",
        beam: "Shark Tooth Drill",
        ultimate: "Shark on Tooth",
        utility: "rally",
        supportName: "Arlong’s Command",
        reach: 2,
        lunge: true,
        range: 3,
        resource: "Stamina",
      },
    },
    {
      id: "raidgunner",
      name: "Pirate Gunner",
      role: "Sharpshooter",
      description:
        "Call out a target for the boarding party and cover the approach with a long-range shot.",
      kit: {
        strike: "Stock Bash",
        blast: "Warning Shot",
        beam: "Deck Volley",
        ultimate: "Broadside",
        utility: "mark",
        supportName: "Call the Shot",
        ranged: true,
        resource: "Stamina",
      },
    },
    {
      id: "reefbrawler",
      name: "Fish-Man Bruiser",
      role: "Boarder",
      description:
        "Launch into a shoulder check from three hexes out. Brace an ally against the next enemy phase.",
      kit: {
        strike: "Reefbreaker",
        blast: "Shoulder Check",
        beam: "Tidal Uppercut",
        ultimate: "Breaker Rush",
        utility: "ward",
        supportName: "Reef Guard",
        lunge: true,
        range: 2,
        resource: "Stamina",
      },
    },
  ],
});

window.SAGA_VOYAGE = [
  {
    id: "orange-town",
    title: "The Clown’s Last Laugh",
    location: "Orange Town",
    enemyIds: ["buggy", "raidgunner"],
    heroes: ["luffy", "zoro"],
    intro:
      "A fuse hisses on the roof above the square. Nami turns Buggy’s cannon away from the town while Luffy and Zoro keep the clown busy. His knife hand scuttles over a cobblestone all by itself.",
    outro:
      "Buggy disappears over the rooftops. A little white dog stands watch beside the ruins of a pet shop. Before they sail, Luffy leaves the town a bag heavy enough to help it rebuild.",
    tactic:
      "Send the two fighters down different approaches. Once they surround Buggy, check the opening for Gum-Gum Crosscut.",
    field: "fields/voyage0.webp",
    arena: 0,
  },
  {
    id: "syrup-village",
    title: "Claws at First Light",
    location: "Syrup Village",
    enemyIds: ["kuro", "raidgunner"],
    heroes: ["nami", "luffy"],
    intro:
      "Usopp runs uphill to get Kaya to safety. At the bottom of the slope, her butler straightens his glasses with the heel of a hand. Then ten steel blades slide out in the morning light.",
    outro:
      "Kuro’s men carry their captain back to sea. By breakfast, the village has another tall tale to laugh off. At the shore waits a sheep-headed ship and a boy with a very full pack.",
    tactic:
      "Nami can mark Kuro from six hexes out. Keep Luffy close enough to collect the bonus before Kuro shifts the fight.",
    field: "fields/voyage1.webp",
    arena: 2,
  },
  {
    id: "baratie",
    title: "Dinner Service Is Over",
    location: "Baratie",
    enemyIds: ["krieg", "raidgunner"],
    heroes: ["sanji", "luffy"],
    intro:
      "Sanji fed the starving men who now level their guns at his restaurant. The cooks wheel the last table indoors. On the fighting deck, Krieg drives the butt of a gold spear through a floorboard.",
    outro:
      "The Baratie still floats. Later, its cooks make a great fuss over an allegedly terrible soup. Sanji knows exactly what they are doing. He bows to Zeff before he boards the little ship.",
    tactic:
      "Keep a path open between your fighters. Sanji’s ration buys Luffy another exchange when Krieg and the gunner line up their shots.",
    field: "fields/voyage2.webp",
    arena: 9,
  },
  {
    id: "arlong-park",
    title: "The Room Above the Water",
    location: "Arlong Park",
    enemyIds: ["arlong", "reefbrawler"],
    heroes: ["luffy", "zoro", "sanji"],
    intro:
      "Nami sits in the dust with Luffy’s straw hat pressed to her head. Across the water, Arlong’s men hear the front gate break. Three strangers step onto the courtyard tiles.",
    outro:
      "The tower collapses, taking the little map room with it. When the dust clears, Nami hears Luffy calling her his crewmate. That night the village dances beneath its tangerine trees.",
    tactic:
      "Keep Sanji behind the first exchange. Zoro can ward a threatened ally while Luffy swings into position on the other side of Arlong.",
    field: "fields/voyage3.webp",
    arena: 15,
  },
];
