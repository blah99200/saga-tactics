/* An original crossover operation. All fighter and field IDs belong to the shipped local catalog. */
(() => {
  "use strict";
  const hero = (fighter, cell) => ({ fighter, cell });
  const foe = (fighter, cell, role, name, hp, damage, technique) =>
    ({ fighter, cell, role, name, hp, damage, technique });
  const line = (who, sprite, text) => ({ who, sprite, line: text });
  const relay = (cell, label) => ({ cell, label });
  const rescue = (cell, label, extractionCell, extractionLabel, sprite) => ({
    type: "rescue", passenger: { cell, label, ...(sprite ? { sprite } : {}) },
    extraction: { cell: extractionCell, label: extractionLabel },
  });
  const chapters = [
    {
      id: "chronicle-dry-dock", title: "The Second Whistle", location: "South City · Dry dock",
      arena:37, field:"fields/cell1.webp", limit:11, goal:{type:"clear"},
      heroes:[hero("bulma","1,4"),hero("goku","2,5"),hero("krillin","1,2")],
      map:[
        "....~~~~~~..","...^..~~~.^.","..^^......^.","..........^.",
        ".^^...^.....","....^^......","...^....^^..","..~~~~......",
      ],
      waves:[
        {name:"Bridge guard • disarm",enemies:[
          foe("kakashi","7,2","gunner","Kakashi · Bridge Guard",52,11,"Warning Kunai"),
          foe("geninsasuke","6,5","striker","Sasuke · Bridge Guard",47,12,"Intercepting Step"),
        ]},
        {name:"Figures behind the crane",enemies:[
          foe("metallitron","10,4","striker","Crane-Yard Double",64,13,"Borrowed Rocket Punch"),
          foe("raidgunner","9,1","gunner","Raider Double",45,11,"Dockside Volley"),
        ]},
      ],
      intro:"Bulma connects a Capsule Corp transceiver salvaged from the second time machine. A bridge whistle sounds. The dry dock fills with fog, and an unfinished bridge cuts clean through the crane shed. On its far side, Kakashi sees Goku in the same orange clothes as the figure that just attacked Tazuna.",
      dialogue:[
        line("Kakashi","kakashi","Hands where I can see them. Our client saw that shirt at the winch."),
        line("Goku","goku","My shirt? I just got here. Hey, that guy behind you has one too."),
        line("Bulma","bulma","Easy. Get the knives down, then give me five seconds with the set."),
      ],
      tactic:"Hold the raised loading bays while you disarm the bridge guard. A second group approaches from the far end of the quay.",
      outro:"Krillin catches the blade by its ring. Before either side can explain, the figure behind the crane repeats Sasuke’s last move, down to the stumble on loose gravel. Kakashi calls his pupils off. The radio whistles again. This time the sound comes from the sea.",
    },
    {
      id:"chronicle-tide-marks",title:"The Tide Is on the Wrong Side",location:"Orange Town · Harbor square",
      arena:4,field:"fields/voyage0.webp",limit:9,
      goal:{type:"relays",relays:[relay("3,2","Quay receiver"),relay("8,5","Market receiver")]},
      heroes:[hero("nami","1,3"),hero("zoro","3,6"),hero("sakura","1,5")],
      map:[
        "~~~~~~......","~~~....^^...","~~.^...^^.^.","....^^......",
        ".^......~~..",".^....~.^~..",".....~~...^.","....~~~...^.",
      ],
      waves:[
        {name:"A hunter follows a voice",enemies:[
          foe("haku","7,3","gunner","Haku · Searching the Quay",75,13,"Senbon Warning"),
          foe("iceimage","9,6","striker","Hunter’s Reflection",48,11,"Mirror Pass"),
        ]},
        {name:"The false heading",arrivalRound:2,enemies:[
          foe("raidgunner","10,1","gunner","Lookout Double",45,12,"Signal Flare"),
        ]},
      ],
      intro:"A boy in an orange jacket runs off with Nami’s chart. Sakura swears Naruto is back at the bridge. Nami watches the streamers over the harbor. The thief’s jacket is blowing inland. The real wind is blowing out. Two receivers are transmitting two different mornings into the same square.",
      dialogue:[
        line("Nami","nami","Zoro, take the market mast. Follow the blue rope. Yes, all the way."),
        line("Sakura","sakura","The masked hunter heard his captain calling. He thinks we’re the ones jamming it."),
        line("Nami","nami","Then get me both readings at once. I’ll show him where the voice starts."),
      ],
      tactic:"Put two fighters on the quay and market receivers and keep both standing through an enemy phase. The third can screen the exposed operator.",
      outro:"The two readings cross on Nami’s chart, nowhere near Zabuza. Haku lowers his needles. His captain’s voice calls again with exactly the same catch in its throat. Nami draws a line from the false signal to a floating restaurant.",
    },
    {
      id:"chronicle-empty-chair",title:"A Table Set for the Builder",location:"Baratie · Starboard platform",
      arena:9,field:"fields/voyage2.webp",limit:11,
      goal:rescue("6,2","Tazuna","1,6","Kitchen gangway"),
      heroes:[hero("sakura","2,4"),hero("sanji","2,6"),hero("bulma","3,3")],
      map:[
        "~~~~~~~~~~~~","~~~......~~~","~.^...^.^..~","~.^...^....~",
        "~.....^..^.~","~..^^....^.~",".^..^......~","~~~~~~~~~~~~",
      ],
      waves:[
        {name:"False boarding party",enemies:[
          foe("kuro","8,1","striker","Black-Claw Double",68,14,"Rail Slash"),
          foe("raidgunner","8,5","gunner","Boarding Gunner",51,12,"Rigging Shot"),
        ]},
        {name:"Starboard crossfire",arrivalRound:3,enemies:[
          foe("murasaki","10,4","gunner","Smoke Double",46,12,"Smoke Needle"),
        ]},
      ],
      intro:"Tazuna cut the power to his winch when the corridor opened underneath him. He landed on the Baratie. Now his ankle is pinned and three voices below the deck are calling for Sakura. She kneels and knocks on the boards. Only one voice knocks back.",
      dialogue:[
        line("Sakura","sakura","Listen. Two taps. He can hear us through the timber."),
        line("Sanji","sanji","I’ve got a way into the kitchen. Tell your builder he’s eating there tonight."),
        line("Bulma","bulma","Take him off the deck first. I’ll take the transmitter apart second."),
      ],
      tactic:"Reach Tazuna near the raised winch and return him to the kitchen gangway. The central ridge gives the escort a covered way back.",
      outro:"Sanji finds Tazuna a chair. Sakura splints the ankle while Bulma opens the receiver. Behind the Capsule Corp plate sits a tiny Red Ribbon spy bug. It has Cell’s combat library, three open frequencies, and a fresh recording of everyone who has answered the whistle.",
    },
    {
      id:"chronicle-wrong-answer",title:"The Order That Never Came",location:"Land of Waves · Reed shore",
      arena:12,field:"fields/waves1.webp",limit:11,goal:{type:"clear"},
      heroes:[hero("haku","1,2"),hero("geninnaruto","2,4"),hero("luffy","1,6")],
      map:[
        "~~~~~~..^^..","~~~~....^^..","~~.^........","~..^..~~~...",
        "...^..~.^...","....^^..^...","..~~...^^...","~~~~........",
      ],
      waves:[
        {name:"The captain’s voice",enemies:[
          foe("zabuza","8,2","striker","False Zabuza",72,15,"Recorded Sword Arc"),
          foe("waterclone","7,5","gunner","Borrowed Water Clone",50,12,"Reed Volley"),
        ]},
        {name:"The second take",enemies:[
          foe("geninnaruto","10,5","striker","Orange-Jacket Double",58,12,"Repeated Clone Rush"),
          foe("luffy","9,1","striker","Rubber Double",68,13,"Borrowed Gum-Gum Pistol"),
        ]},
      ],
      intro:"On the reed shore, a perfect Zabuza tells Haku to cut the bridge cable. Haku asks which bank to cut first. The order starts over from the beginning. He turns his mask toward Naruto and asks, very softly, for help getting rid of the voice.",
      dialogue:[
        line("Haku","haku","He always waits for my answer."),
        line("Naruto","geninnaruto","My clones can change their minds. Let’s see if his can."),
        line("Luffy","luffy","That one copied my punch. I want another look at it."),
      ],
      tactic:"The first pair covers the reed bank from two directions. Save enough energy for the doubles arriving on opposite sides of the water.",
      outro:"Naruto breaks off a charge to pull Haku away from the water. His double runs on into empty space. Bulma hears the same seven seconds play twice through her earpiece. The bug can repeat a choice. It cannot make the next one.",
    },
    {
      id:"chronicle-blank-square",title:"The Blank Square",location:"Signal interior · Ginger Town",
      arena:40,field:"fields/arc10.webp",limit:9,
      goal:{type:"relays",relays:[relay("4,1","North return"),relay("8,6","South return")]},
      heroes:[hero("bulma","1,3"),hero("nami","2,5"),hero("sakura","2,2")],
      map:[
        "....^^......","...^^...~~..",".^......~^..",".^..~~~..^..",
        "...^~~~.....","...^....^...","..~~...^^...","..~~........",
      ],
      waves:[
        {name:"Familiar faces",enemies:[
          foe("android20","8,2","gunner","Laboratory Memory",72,14,"Tracking Laser"),
          foe("iceimage","7,5","gunner","Mirrored Lookout",55,11,"Reflected Senbon"),
        ]},
        {name:"Signal correction",arrivalRound:2,enemies:[
          foe("celljr","9,4","striker","Correction Pulse",49,12,"Blue Rush"),
        ]},
      ],
      intro:"They step through the receiver into an empty copy of Ginger Town. Bulma recognizes the streets. Nami notices that the map has no shoreline. She leaves one square blank and asks Sakura to tap the bridge cable when she hears the real surf. That sound will place them more precisely than any compass.",
      dialogue:[
        line("Nami","nami","It can borrow my map after I draw it. That square stays blank until you’re ready."),
        line("Sakura","sakura","I’ve got the real cable. The copies don't tremble when Tazuna taps."),
        line("Bulma","bulma","Hold both returns. I’m switching the receiver out of transmit."),
      ],
      tactic:"Hold the north and south returns through the same enemy phase. Focus in the flooded street to regain energy before moving onto a raised pad.",
      outro:"Nami fills in the last square as Sakura taps. Real surf pours through a street that has never had a harbor. Bulma reverses the two signals, and the copies all turn the wrong way. The broken machine starts pulling its own aerial underground.",
    },
    {
      id:"chronicle-ground-wire",title:"The Ground Wire",location:"Gero’s Ravine · Service ledge",
      arena:38,field:"fields/cell2.webp",limit:12,
      goal:rescue("8,2","Bulma","2,6","Grounded cable","bulma"),
      heroes:[hero("nami","2,4"),hero("kakashi","3,2"),hero("sanji","1,6")],
      map:[
        "..^^^^....^^","..^..^....^.",".^^..^..^...",".....~~~^...",
        "....^~~~....","....^..^....","..^....^.^^.","....^^......",
      ],
      waves:[
        {name:"Inside the safety circuit",enemies:[
          foe("android19","9,3","striker","Absorber Double",70,13,"Open-Palm Rush"),
          foe("metallitron","6,1","gunner","Service Sentinel",60,13,"Rivet Volley"),
        ]},
        {name:"The aerial retracts",arrivalRound:3,enemies:[
          foe("android17","9,6","gunner","Return Pulse",60,11,"Crossing Fire"),
        ]},
      ],
      intro:"Bulma ties the ground wire around her waist and climbs into the service hatch. She can free the aerial or hold the door. She cannot do both. When the latch falls, Nami marks the length of wire left on the spool and tells Kakashi exactly where the far end must be.",
      dialogue:[
        line("Bulma","bulma","When the cable goes slack, come get me. It means I got the pins out."),
        line("Nami","nami","Nine turns around the spool. She’s under the east ledge."),
        line("Kakashi","kakashi","I’ll draw their eyes. Cook, you take the engineer."),
      ],
      tactic:"One fighter must reach Bulma at the east ledge and get her back to the grounded cable. Send another ahead to draw fire from the return path.",
      outro:"{escort} brings Bulma back over the ledge. Both bent pins are still in her fist. The three real shores separate. One last piece of Cell’s signal stays behind at the unfinished bridge, calling in every fighting voice it owns.",
    },
    {
      id:"chronicle-third-beat",title:"After the Whistle",location:"Tazuna’s Bridge · Morning span",
      arena:46,field:"fields/waves3.webp",limit:13,goal:{type:"relays",opensRound:3,relays:[relay("4,1","North cable clamp"),relay("5,5","South cable clamp")]},
      heroes:[hero("goku","1,3"),hero("geninnaruto","2,5"),hero("luffy","1,6")],
      map:[
        "~~~~~~~~~~~~","~..^^......~","~..^....^^.~","~....^..^..~",
        "~....^.....~","~.^^....^..~","~..^....^..~","~~~~~~~~~~~~",
      ],
      waves:[
        {name:"Seven seconds ago",enemies:[
          foe("gokuecho","8,2","gunner","Borrowed Goku",59,12,"Recorded Kamehameha"),
          foe("geninnaruto","7,4","striker","Borrowed Naruto",51,12,"Recorded Clone Rush"),
          foe("luffy","9,6","striker","Borrowed Luffy",58,13,"Recorded Gum-Gum Pistol"),
        ]},
        {name:"The imitation signal",arrivalRound:3,enemies:[
          foe("perfectcell","10,3","gunner","Cell · Imitation Signal",120,16,"Composite Wave"),
          foe("celljr","9,1","striker","Feedback Double",45,12,"Blue Return"),
        ]},
      ],
      intro:"Bulma has one clean channel left. Nami times it to a wave breaking under the bridge. Sakura takes a hammer to the real cable clamp and waits for the third beat. Out on the span, Goku hears his own voice insisting that everyone fire together. He grins and steps aside.",
      dialogue:[
        line("Goku","goku","It knows where I’m going to punch. Naruto, you take my spot."),
        line("Naruto","geninnaruto","Sure. Which one of me?"),
        line("Luffy","luffy","I'll get the far clamp. Give me the whistle when you're ready!"),
      ],
      tactic:"On the third whistle the signal restores Cell’s full force. Get two fighters to the north and south cable clamps and hold them through one enemy phase to give Sakura time to cut the feed.",
      outro:"Sakura knocks the clamp free. From the kitchen, Tazuna blows the real whistle once. No second note follows. Nami rolls up her chart with a new island pencilled in the margin. Haku leaves a dry blanket on the rail. Back at Capsule Corp, Bulma keeps the transceiver and takes the bug apart with a very small screwdriver.",
    },
  ];
  window.SAGA_CHRONICLE = chapters;
  window.SAGA_CHRONICLE_INFO = {
    key:"chronicle",id:"the-second-whistle",title:"Crossover Chronicle",region:"The Second Whistle",
    chapter:"Operation",log:"Field journal",levels:"The signal trail",entry:"Answer the signal",
    finish:"Three shores at dawn",retry:"Regroup",team:"OPERATION SQUAD",
    blurb:"A Capsule Corp distress call links three shores. Bulma, Nami and Sakura must separate the real voices from a signal that has learned to fight back.",
    banner:"waves.webp",stages:chapters,storage:"chronicleClears",slot:"chronicleBattle",
  };
})();
