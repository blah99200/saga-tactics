/* Append after Namek (episodes 1–36), before the Dragon Ball fighter pack is built. */
(() => {
  const first = SAGA_STAGES.length;
  const firstArc = SAGA_ARCS.length;
  const arcs = [
    [
      "The Android Warning",
      "A MESSAGE FROM TOMORROW",
      "AGES 764–767",
      "A visitor brings a sword, a small bottle of medicine, and the date the world ends. Three years later, two strangers walk into an island city without making a sound on anyone’s scouter.",
    ],
    [
      "The Hunt for Perfection",
      "TWO STOLEN FUTURES",
      "AGE 767",
      "A second time machine lies under the moss. Whatever rode inside has spent years underground. Now the androids are on the road, and somewhere ahead of them a whole town falls silent.",
    ],
    [
      "The Cell Games",
      "THE BOY IN THE RING",
      "AGE 767",
      "Cell gives Earth ten days. At the end of them Goku brings his son to a white stone ring. Gohan can follow every movement his father makes. He hasn't yet understood what that means.",
    ],
  ];
  SAGA_ARCS.push(...arcs);
  const wing = (name, sprite, role, technique) => ({
    name,
    sprite,
    role,
    technique,
  });
  const echo = (sprite, name, technique) =>
    wing(name, sprite, "striker", technique);
  const rows = [
    {
      arc: 0,
      enemy: "mechafrieza",
      foe: "Mecha Frieza",
      title: "The Stranger with a Sword",
      location: "Northern Wasteland · Landing Site",
      rule: "rush",
      party: ["futuretrunks", "krillin", "piccolo", "gohan"],
      required: ["futuretrunks"],
      wings: [wing("King Cold", "kingcold", "gunner", "Cold Family Cannon")],
      skills: ["Mechanical Death Beam", "Supernova Burst", "Steel Tail"],
      intro:
        "The saucer settles into the dirt two hours before Goku is due home. Frieza is already looking toward the nearest city when a boy in a blue jacket walks past Krillin and sets his sword against his shoulder.",
      outro:
        "Frieza’s metal body and his father’s ship fall silent. The boy opens a capsule of cold drinks and asks the others to wait with him. When Goku arrives, Trunks takes him aside and places a small bottle in his hand.",
      line: "I rebuilt this body for Goku. I suppose I can spare a minute for you.",
    },
    {
      arc: 0,
      enemy: "android19",
      foe: "Android 19",
      title: "Hands That Drink Light",
      location: "Island West of South City",
      rule: "absorption",
      party: ["ssjvegeta", "piccolo", "krillin", "tien"],
      required: ["ssjvegeta"],
      wings: [wing("Dr. Gero", "android20", "gunner", "Eye Lasers")],
      skills: ["Eye Lasers", "Energy Siphon", "Piston Punch"],
      intro:
        "Goku’s Kamehameha disappears into a red disk in 19’s palm. His hands go to his chest. Yamcha carries him home for the medicine while Vegeta steps into the clearing and shows the others what three years of training have done.",
      outro:
        "Vegeta gets both of the android’s wrists in his grip. When he lets go, the absorbers are gone. The blast leaves a single black hat rolling across the dust. Dr. Gero is already in the rocks.",
      line: "Your previous attack was excellent. Another would be most welcome.",
    },
    {
      arc: 0,
      enemy: "android20",
      foe: "Dr. Gero",
      title: "A Signal Without Ki",
      location: "North City · Laboratory Ravine",
      rule: "ambush",
      party: ["piccolo", "krillin", "ssjvegeta", "gohan"],
      required: ["piccolo"],
      wings: [wing("Spy Drone", "gerodrone", "gunner", "Tracking Pulse")],
      skills: ["Eye Laser", "Mountain Ambush", "Absorbing Grip"],
      intro:
        "Nothing registers in the ravine. Piccolo searches by sight until a hand closes over his mouth from behind. His warning reaches Gohan before the android can drain the last of his strength.",
      outro:
        "A Senzu bean puts Piccolo back on his feet. Gero flees without an arm, reaches the laboratory, and wakes the twins he had once been afraid to leave running.",
      line: "All those years watching you. How could my figures be this far off?",
    },
    {
      arc: 0,
      enemy: "android18",
      foe: "Android 18",
      title: "A Detour Through the Mountains",
      location: "Northern Mountain Highway",
      rule: "hold",
      party: ["ssjvegeta", "ssjtrunks", "krillin", "tien"],
      required: ["ssjvegeta"],
      wings: [echo("android17", "Android 17", "Intercepting Kick")],
      skills: ["Infinity Bullet", "Roadside Barrage", "Breaker Kick"],
      intro:
        "A delivery truck has stopped across the road. Eighteen steps over the guardrail, studies the dust on her boots and offers Vegeta the first move. Trunks has seen what an android can do to a city. He cannot make his father listen.",
      outro:
        "Vegeta runs short of breath. Eighteen still has plenty to spare. The androids let the fallen fighters live and carry on down the highway. Krillin unwraps his Senzu beans. Piccolo leaves for the Lookout.",
      line: "Are you finished? I’d like to find another jacket before the shops close.",
    },
    {
      arc: 1,
      enemy: "imperfectcell",
      foe: "Cell · First Form",
      title: "The Coats in Ginger Town",
      location: "Ginger Town · Market Street",
      rule: "regenerate",
      party: ["kamiccolo", "krillin", "ssjtrunks"],
      required: ["kamiccolo"],
      wings: [wing("Recon Bug", "gerodrone", "gunner", "Cell Sample Scan")],
      skills: ["Borrowed Kamehameha", "Solar Flare", "Life Drain"],
      intro:
        "Clothes lie empty beside a stalled bus. Piccolo lands in the market square with Kami’s memories still new in his mind. The creature at the corner knows his fighting stance. Then it puts its hands together exactly as Goku would.",
      outro:
        "Piccolo lets the creature talk while the strength gathers in his arm. Cell reveals what it needs to become perfect. A flash blinds the street, and by the time Trunks arrives the creature has joined the shadows again.",
      line: "You know this technique. Part of me remembers you learning it.",
    },
    {
      arc: 1,
      enemy: "android17",
      foe: "Android 17",
      title: "Nothing Left in Reserve",
      location: "Southern Islands · Palm Shelf",
      rule: "counter",
      party: ["kamiccolo", "piccoloecho"],
      required: ["kamiccolo", "piccoloecho"],
      wings: [wing("Barrier Echo", "android17", "gunner", "Barrier Pulse")],
      skills: ["Power Blitz", "Android Barrier", "Accel Driver"],
      intro:
        "Piccolo leads 17 away from the house to a bare shelf of island rock. He scatters spheres of light behind the android. From the shore they look like missed shots. Then Piccolo closes his hand.",
      outro:
        "Seventeen’s barrier holds. The fight costs Piccolo a little more with every exchange, while the android’s breathing never changes. On the ridge behind them stands the thing Piccolo lost in Ginger Town.",
      line: "A whole island to ourselves. Shall we see which of us gets tired first?",
    },
    {
      arc: 1,
      enemy: "imperfectcell",
      foe: "Cell · The Hunter",
      title: "The Giant Who Loves Birds",
      location: "Southern Islands · Broken Shore",
      rule: "armor",
      party: ["android16", "android17", "android18"],
      required: ["android16"],
      wings: [echo("imperfectcell", "Cell Afterimage", "Tail Feint")],
      skills: ["Life Needle", "Wing Burst", "Tail Sweep"],
      intro:
        "A bird lifts from 16’s shoulder. For the first time since the laboratory opened, the giant steps forward to fight. He has measured Cell’s power and found a narrow chance for the three of them to leave this island together.",
      outro:
        "The great blast tears up the shore. Cell is still moving beneath the smoke. Seventeen sees his sister shouting a warning, then the tail closes. When the smoke clears, 16’s calculations are already out of date.",
      line: "A machine with no life force. I wonder why the doctor bothered with you.",
    },
    {
      arc: 1,
      enemy: "semicell",
      foe: "Cell · Second Form",
      title: "One More Tri-Beam",
      location: "Island Chain · Impact Crater",
      rule: "evacuate",
      party: ["tien", "android18", "android16"],
      required: ["tien", "android18"],
      wings: [echo("semicell", "Cell Afterimage", "Decoy Lunge")],
      skills: ["Big Bang Crash", "Island Breaker", "Hammer Blow"],
      intro:
        "Sixteen’s head casing is cracked, and Cell’s new voice carries all the way across the water. Tien makes a triangle with his hands. The earth drops into a square crater. He shouts for Eighteen to get moving before he has to fire again.",
      outro:
        "The last Tri-Beam buys the androids another island. Goku takes Tien and Piccolo home. Later, Vegeta has Cell beaten. He lets him rise to see what perfection looks like. Trunks tries to stop him and gets there a moment too late.",
      line: "Those blasts can keep me down. How many of them can your body afford?",
    },
    {
      arc: 1,
      enemy: "perfectcell",
      foe: "Perfect Cell",
      title: "The Cost of More Power",
      location: "Cell’s Island · Scorched Plateau",
      rule: "hold",
      party: ["grade3trunks", "krillin", "ssjvegeta"],
      required: ["grade3trunks"],
      wings: [echo("perfectcell", "Cell Afterimage", "Vanish Counter")],
      skills: ["Perfect Attack", "Death Beam Volley", "Vanish Counter"],
      intro:
        "Vegeta’s Final Flash has carved a line across the sea. Cell’s missing arm grows back. As Krillin gets the prince clear, Trunks pours everything into his muscles. For a moment his power is enormous. Then Cell takes one small step to the side.",
      outro:
        "Trunks watches his fist pass the place where Cell had been. Now he understands why his father never used this form. Cell asks a different question: how strong could these people become if he gave them ten more days?",
      line: "All that power. Hit me once and I’ll be impressed.",
    },
    {
      arc: 2,
      enemy: "perfectcell",
      foe: "Cell · Games Champion",
      title: "The Champion Steps Aside",
      location: "Cell Games · Tournament Ring",
      rule: "tournament",
      party: ["ssjgoku", "gokuecho"],
      required: ["ssjgoku", "gokuecho"],
      wings: [echo("perfectcell", "Perfect Afterimage", "Ring Flank")],
      skills: ["Perfect Kamehameha", "Split-Second Rush", "Ring Sweep"],
      intro:
        "Goku steps onto the white tiles. For a heartbeat his afterimage stands on the chalk line after he has already moved. Beyond the low wall, Gohan follows every feint. The adults beside him are having trouble seeing them at all.",
      outro:
        "Goku appears directly beneath Cell and fires. Even that blast cannot finish him. When Goku calls the match, the whole field goes quiet. Then he turns toward the boy who understood how fast they were moving.",
      line: "I built this ring for you. Do try to make it last.",
    },
    {
      arc: 2,
      enemy: "celljr",
      foe: "Cell Junior",
      title: "The Sound of a Bird",
      location: "Cell Games · Broken Ring",
      rule: "awakening",
      party: ["teengohan", "piccolo", "ssjvegeta", "armoredtrunks"],
      required: ["teengohan"],
      awakeningForm: "Super Saiyan 2",
      wings: [
        echo("celljr", "Cell Junior · Flanker", "Blue Meteor"),
        wing("Cell Junior · Gunner", "celljr", "gunner", "Junior Kamehameha"),
      ],
      skills: ["Junior Kamehameha", "Blue Swarm", "Meteor Kick"],
      intro:
        "The little blue fighters fan out toward Gohan’s friends. On the broken tiles, 16’s severed head speaks quietly about the living things he loves. Cell cuts the voice short. Gohan remembers the birds that flew when the fighting began.",
      outro:
        "The Juniors fall. Gohan’s counterattack forces Cell to spit out Eighteen. Cornered, Cell starts to swell. Goku takes him to King Kai’s planet before he bursts. For a moment Earth is quiet. Then a needle of light passes through Trunks.",
      line: "If you need a reason to fight, Gohan, look around you. I made you seven.",
    },
    {
      arc: 2,
      enemy: "superperfectcell",
      foe: "Super Perfect Cell",
      title: "One Hand Is Enough",
      location: "Cell Games · Final Fault Line",
      rule: "laststand",
      party: ["ssj2gohan", "ssjvegeta"],
      required: ["ssj2gohan", "ssjvegeta"],
      finisher: "ssj2gohan",
      disruptor: "ssjvegeta",
      wings: [echo("superperfectcell", "Cell Afterimage", "Electric Flank")],
      skills: ["Solar Kamehameha", "Perfect Barrage", "Lightning Rush"],
      intro:
        "Cell returns with lightning around his shoulders. Vegeta’s charge ends with Gohan shielding him, one arm hanging useless. From far beyond the field, his father’s voice asks him to try with the hand he has left.",
      outro:
        "Vegeta fires from the blind side. Gohan steps forward into the light and gives it everything. When the dust settles there is no trace of Cell. A boy in a torn purple gi opens his eyes to see his friends running toward him.",
      line: "Go ahead. Gather what strength you have left. I want to see it.",
    },
  ];
  rows.forEach((r, n) => {
    const index = first + n,
      arcIndex = firstArc + r.arc;
    const field = [0, 4, 9].includes(n)
      ? "fields/arc" + arcIndex + ".webp"
      : "fields/cell" + n + ".webp";
    SAGA_STAGES.push({
      index,
      id: "episode-" + (index + 1),
      arcIndex,
      arc: SAGA_ARCS[arcIndex][0],
      base: 7,
      enemy: r.enemy,
      foe: r.foe,
      title: r.title,
      location: r.location,
      ruleType: r.rule,
      techniques: r.skills,
      intro: r.intro,
      outro: r.outro,
      field,
      heroes: r.party.slice(0, 2),
      ...(r.awakeningForm ? { awakeningForm: r.awakeningForm } : {}),
      squad: {
        party: r.party,
        required: r.required,
        wings: r.wings,
        ...(r.finisher ? { finisher: r.finisher, disruptor: r.disruptor } : {}),
      },
    });
    SAGA_LINES.push([r.line]);
  });
  SAGA_ENDINGS.push(
    "The androids stop for a vehicle even though flying would be faster. Seventeen wants to enjoy the drive. While the others treat their wounds, Piccolo climbs toward a home he and Kami once shared.",
    "Television sets blink on across the world. Cell looks into the lens and invites everyone to his ring. At the Lookout, the door of the Time Chamber opens. Goku asks his son where he would like to eat.",
    "At the Lookout, Gohan learns that his father wants to stay in the other world. Tomorrow there will be a house to go home to and schoolwork waiting on a desk. For today, Piccolo sits beside him and lets the silence last.",
  );
})();
