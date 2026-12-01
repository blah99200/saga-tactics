/* Optional field exercises. Every trial has its own first-clear receipt. */
SagaRoutes.register({
  key: "trials", id: "pilot-qualifications", openSelection: true,
  title: "Pilot Qualification Trials", region: "Operations simulator",
  chapter: "Trial", log: "Trial room", levels: "Select a qualification",
  entry: "Enter trial room", finish: "Qualification earned", retry: "Reset the simulation", team: "DEPLOYED PILOTS",
  blurb: "Choose a field exercise for a specialist. Each pilot earns 100 XP on their first win in that exercise.",
  banner: "fields/cell2.webp", storage: "pilotTrialClears", slot: "pilotTrialBattle",
  stages: [
    {
      id: "chart-room", title: "The Stolen Chart", location: "Syrup Village · Eastern Headland",
      heroes: ["nami","zoro"], enemyIds: ["kuro","raidgunner"], arena: 11, field: "fields/voyage1.webp",
      intro: "In this exercise, Kuro has the chart. Nami can read his route and give Zoro an opening before the gunner catches up.",
      tactic: "Use Nami’s support on the target. Zoro’s blades give him a clean follow-up against Kuro.",
      outro: "Nami marks the shoals and folds the recovered chart into her logbook."
    },
    {
      id: "chain-break", title: "Break the Ambush", location: "Land of Fire · Border Road",
      heroes: ["kakashi","geninsasuke"], enemyIds: ["gozu","meizu"], arena: 1, field: "fields/waves0.webp",
      intro: "Replay an ambush from the escort mission. Kakashi draws the chain into the open while Sasuke moves to the far flank.",
      tactic: "Interrupt a threat with Tracking Hounds or take the opposite flank for Fireball Jutsu.",
      outro: "Kakashi calls the exercise as Sasuke clears the chain and secures the road."
    },
    {
      id: "guardian-line", title: "The Guardian’s Line", location: "Namek · Village Approach",
      heroes: ["nail","dende"], enemyIds: ["zarbon","dodoria"], arena: 25, field: "fields/arc6.webp",
      intro: "A field exercise places two Frieza Force officers outside the village. Nail holds the approach while Dende tends to the wounded.",
      tactic: "Keep Dende within healing range of Nail. Concentrate Nail’s attacks on the enemy commander.",
      outro: "Nail lowers his guard as Dende checks the last defender."
    },
    {
      id: "barrier-test", title: "Barrier Stress Test", location: "Mountain Road · Testing Ground",
      heroes: ["android17","android18"], enemyIds: ["android16","android19"], arena: 39, field: "fields/cell2.webp",
      intro: "Android 17 and his sister test their coordination against a simulation of 16 and 19 on the mountain road.",
      tactic: "Check 19’s absorption forecast before firing energy. Move both fighters into position for a joint attack on 16.",
      outro: "Android 17 cuts the barrier and the simulator records the twins’ performance."
    },
    {
      id: "mirror-step", title: "Between Reflections", location: "Land of Waves · Unfinished Bridge",
      heroes: ["haku","sakura"], enemyIds: ["geninsasuke","geninnaruto"], arena: 9, field: "fields/waves2.webp",
      intro: "The simulator places Haku beside Sakura on a fogbound bridge. Sasuke and Naruto approach from different angles.",
      tactic: "Place Haku’s Mirror Feint field and keep him within three hexes of it for higher speed. Sakura can guard his position.",
      outro: "A senbon pins the last decoy to the bridge. Sakura steps clear, and Haku lets the mirrors melt."
    },
    {
      id: "twin-poles", title: "Two Poles at Dawn", location: "Training simulator · Diablo Desert",
      heroes: ["ali","kidgoku"], enemyIds: ["bandityamcha","puar"], arena: 0, field: "fields/arc0.webp",
      briefArt:"episodes/twin-poles.webp",
      layout:{
        map:["...^^.......","....^....^^.",".........^..","..^.........","............","..^^........","..........^.","........^^.."],
        positions:["5,4","9,4"], rivals:["7,4","8,2"], enemies:["striker","medic"], spirit:70,
      },
      intro: "Yamcha scratches a line in the sand. “You have to get past both of us.” Puar turns into a copy of his partner. Goku glances at Ali’s red staff and grins. “Bet you can get there first!”",
      tactic: "You start with 70 Spirit and Yamcha between two red poles. Open Team and use Twin-Pole Relay, or break formation and rebuild it with Crossing Vault and Meridian Sweep.",
      outro: "Two red poles cross over the line at once. Puar turns back into himself just in time to hear Goku insist it was a tie."
    },
    {
      id: "blue-footprints", title: "The Footprints Vanish", location: "Training simulator · East Blue docks",
      heroes: ["ali","nami"], enemyIds: ["raidgunner","reefbrawler"], arena: 11, field: "fields/voyage1.webp",
      briefArt:"episodes/blue-footprints.webp",
      layout:{
        map:["~~~~....^...~~","~~~....^^...~~","~~..........~~","~..^^........~","..............","...~~.......~~","...~~~...^..~~","..~~~~...^^.~~","~~~~~~....~~~~"],
        positions:["4,4","3,5"], rivals:["7,4","9,2"], enemies:["gunner","striker"], spirit:35,
      },
      intro: "A gunner watches the gangway. Nami looks down at the drag marks from a stolen dinghy. Ali taps the wet boards with his pole. For an instant, blue digits show her exactly where his next step will land.",
      tactic: "Crossing Vault can clear the gunner on the first turn. Use Blue Trace to set up Nami, or land Red Comet Kick from two hexes away.",
      outro: "The crew recovers the dinghy. Nami asks how long Ali’s blue tracks last. By the time she uncaps her pen, the last digit has faded."
    }
  ]
});
