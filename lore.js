/* Saga Tactics combat indices. Relative combat tuning is authored for this game.
   The evidence is the depicted incarnation, its demonstrated techniques, and
   the story encounters in the bundled packs. The indices are not scouter readings. */
(function (root) {
  "use strict";
  const db = "dragon-ball", op = "one-piece", nn = "naruto";
  const series = { [db]: "Dragon Ball", [op]: "One Piece", [nn]: "Naruto" };
  const eraNames = {
    hunt:"First Dragon Ball hunt", turtle:"21st World Tournament", ribbon:"Red Ribbon campaign",
    korin:"After Karin Tower", crane:"22nd World Tournament", king:"King Piccolo conflict",
    junior:"23rd World Tournament", raditz:"Arrival of Raditz", invasion:"Saiyan invasion",
    namek:"Search for Namek", ginyu:"Ginyu Force on Namek", frieza:"Battle with Frieza",
    trunks:"Future Trunks’s arrival", android:"Android conflict", huntcell:"Cell’s pursuit",
    chamber:"After the Time Chamber", games:"Cell Games", finale:"Final battle with Cell",
    "ginyu-swap":"Ginyu’s body exchange", "namek-recovered":"Namek · after Zarbon’s first victory",
    "android-fed":"After feeding on the cities",
    "east-blue":"East Blue", "land-of-waves":"Land of Waves", "early-shippuden":"Shippuden · early team reunion",
  };
  const statNames = ["power","durability","speed","skill","control","support","reserve"];
  const staticProfiles = new Map(), histories = new Map(), defaults = new Map();
  const cuts = [0,7,18,41,85,160,300,800,4200,14000,56000,140000,320000,640000];
  const aliases = {
    kidgoku:["goku","hunt"], kidturtle:["goku","korin"], tournamentgoku:["goku","junior"],
    namekgoku:["goku","ginyu"], kaioken:["goku","invasion","Kaio-ken"], bandityamcha:["yamcha","hunt"],
    namekgohan:["gohan","ginyu"], namekkrillin:["krillin","ginyu"], namekvegeta:["vegeta","namek-recovered"],
    ssj2awakened:["teengohan","games","Super Saiyan 2"],
  };

  function profile(id,domain,eraKey,role,stats,rationale,traits="",sprite=id) {
    if (stats.length!==7 || stats.some(n=>!Number.isFinite(n)||n<0)) throw Error("Invalid lore ratings for "+id);
    const row={id,domain,series:series[domain],eraKey,era:eraNames[eraKey]||eraKey,role,sprite,
      rationale,traits:Object.freeze(traits.split(" ").filter(Boolean)),known:true,ratingSystem:"Saga Tactics combat index"};
    statNames.forEach((key,i)=>{row[key]=stats[i];});
    row.tier=cuts.filter(n=>row.power>=n).length-1;
    row.profileId=id+"@"+eraKey;
    return Object.freeze(row);
  }
  function fixed(domain,rows) {
    for(const [id,era,role,stats,why,tags,sprite] of rows){
      staticProfiles.set(id,profile(id,domain,era,role,stats,why,tags,sprite));
    }
  }
  function growth(id,defaultEra,role,rows) {
    defaults.set(id,defaultEra);
    histories.set(id,rows.map(([chapter,era,stats,why,tags,sprite])=>({
      chapter,row:profile(id,db,era,role,stats,why,tags,sprite),
    })));
  }
  growth("goku","invasion","martial artist",[
    [0,"hunt",[18,24,20,46,22,18,3],"His tail, staff and extraordinary strength carry him through the desert. He still needs food and room to swing the Power Pole.","reach stamina","kidgoku"],
    [3,"turtle",[39,41,49,70,48,22,4],"Turtle School training lets him exchange blows with Jackie Chun and reproduce the Kamehameha after seeing it.","mobility ki","kidturtle"],
    [6,"ribbon",[48,51,57,72,53,26,4],"His speed and staff carry him through Muscle Tower. Tao can still catch him with the Dodon Ray.","mobility reach","kidturtle"],
    [10,"korin",[71,72,82,79,62,28,5],"Karin’s training lets him read Tao’s movements and reverse their first encounter.","perception ki","kidturtle"],
    [13,"crane",[89,87,99,83,72,29,5],"He can keep pace with Tien in the tournament final and change direction in the air with a burst of ki.","mobility technique","kidturtle"],
    [15,"king",[121,117,128,85,78,32,5],"After the Sacred Water, he breaks through Drum and challenges the restored Demon King, even with injured limbs.","resolve ki","kidturtle"],
    [17,"junior",[151,149,163,89,84,38,6],"Kami’s training adds flight and precise ki control. He survives Piccolo Junior’s explosive tournament attack.","flight control"],
    [19,"raditz",[156,150,167,90,85,42,6],"Raditz outclasses him head-on. Goku’s restraint gives Piccolo the opening for a charged piercing beam.","grapple teamwork"],
    [21,"invasion",[386,335,449,93,89,47,7],"King Kai’s training puts him decisively above Nappa. The prince still forces him to use Kaio-ken at a cost.","mobility kaio-ken"],
    [24,"namek",[400,349,465,93,90,49,7],"His Earth battle is behind him. The long trip to Namek gives him a chance to train under heavier gravity.","gravity-training ki"],
    [29,"ginyu",[1610,1410,1960,94,92,51,8],"Gravity training lets him drop Recoome with one clean strike and track Burter’s approach.","speed precision"],
    [30,"ginyu-swap",[1610,1410,1960,94,92,51,8],"Ginyu covets Goku’s trained body. The threat is body exchange; the borrowed body takes practice to control.","body-exchange precision"],
    [34,"frieza",[16400,14600,19000,95,94,55,9],"After the healing tank, his base speed and strength surpass Nail-fused Piccolo’s. Final-form Frieza forces him to draw on Kaio-ken and the Spirit Bomb.","spirit-bomb kaio-ken"],
    [36,"trunks",[18400,16300,21200,95,95,57,9],"He returns to Earth with instant transmission and control of the golden form he awakened on Namek.","teleport transformation"],
    [37,"android",[20400,17900,22700,95,95,59,9],"Three years of preparation improve his base, but the heart virus makes sustained combat against Android 19 unsafe.","teleport heart-virus"],
    [45,"games",[50400,46500,55200,98,98,64,10],"He and Gohan emerge from the Time Chamber able to maintain Super Saiyan calmly. Goku relies on teleportation and timing against Cell.","teleport mastered-form"],
  ]);
  growth("yamcha","invasion","skirmisher",[
    [0,"hunt",[16,15,21,60,30,29,3],"The desert bandit threatens a hungry Goku with a mobile Wolf Fang Fist. His ambush is his advantage.","lunge feint"],
    [3,"turtle",[25,25,32,65,39,32,4],"Tournament opponents test the wolf stance against trained martial artists.","lunge martial-arts"],
    [13,"crane",[58,55,65,73,61,39,5],"He can fire a Kamehameha and pressure ordinary tournament fighters. Tien is a major step above him.","ki lunge"],
    [17,"junior",[88,79,96,80,79,44,5],"His guided Spirit Ball rewards fine control and an attack from an unexpected angle.","guided-ki precision"],
    [20,"invasion",[170,153,180,83,83,50,6],"Training for the invasion lets him beat a Saibaman in the exchange. Its self-destruct remains lethal.","lunge guided-ki"],
    [37,"android",[677,521,722,85,85,58,6],"He can help search South City and carry Goku to safety. Gero’s energy drain leaves him badly hurt.","rescue guided-ki"],
  ]);
  growth("krillin","invasion","tactician",[
    [0,"turtle",[24,24,29,64,37,38,3],"The Turtle School student wins exchanges with feints and quick footwork early in his training.","feint mobility"],
    [13,"crane",[63,57,75,77,60,48,5],"Years of training have developed his ki technique. His cleverness still matters against a stronger opponent.","feint ki"],
    [17,"junior",[95,83,110,84,76,55,5],"At the twenty-third tournament his flight and creative combinations can surprise Piccolo Junior.","flight precision"],
    [20,"invasion",[178,163,198,89,87,74,6],"Scattering Bullet can clear Saibamen. The Destructo Disc threatens much tougher targets if its thin edge lands.","cut blind teamwork"],
    [24,"namek",[192,175,215,90,89,80,6],"He uses Solar Flare and concealment to save Dende and Gohan from Frieza’s search parties.","blind rescue","namekkrillin"],
    [27,"ginyu",[334,277,369,91,91,81,7],"The Grand Elder unlocks his potential. Guldo’s psychic restraint still forces the team to coordinate.","potential blind cut","namekkrillin"],
    [32,"frieza",[369,298,407,92,93,83,7],"A cutting disc can sever Frieza’s tail despite the overwhelming difference in sustained power.","cut precision rescue","namekkrillin"],
    [36,"android",[808,639,932,92,93,89,7],"He uses Senzu beans, scouting and precise techniques to keep allies alive during the android hunt.","cut rescue blind"],
  ]);
  growth("tien","invasion","controller",[
    [0,"crane",[88,89,98,86,82,44,5],"The Crane School finalist uses the Tri-Beam, flight and extra arms to control the tournament ring.","control tri-beam"],
    [15,"king",[100,93,105,87,84,49,5],"He survives the Demon King’s campaign through technique and determination. Drum overwhelms him at the gates.","resolve tri-beam"],
    [20,"invasion",[188,177,206,90,88,58,6],"Training for the Saiyans improves his base. The Tri-Beam can spend his own life to exceed his usual output.","sacrifice tri-beam"],
    [37,"android",[1030,826,1120,93,96,78,7],"Repeated Neo Tri-Beams pin second-form Cell in the crater long enough for the androids to escape; the exertion drains him.","suppression tri-beam sacrifice"],
  ]);
  growth("gohan","invasion","burst fighter",[
    [0,"raditz",[48,32,33,17,13,15,3],"As a frightened child his sustained output is low. A sudden rage burst can stagger Raditz and create a fleeting opening.","latent-rage"],
    [20,"invasion",[149,137,157,52,48,46,5],"Piccolo’s training makes him a useful fighter against the Saiyans, with brief angry surges beyond his reliable base.","latent-rage masenko"],
    [24,"namek",[190,164,207,60,57,59,5],"He chooses to rescue Dende even while the adults try to conceal the party. Anger fuels his hardest bursts.","rescue latent-rage","namekgohan"],
    [27,"ginyu",[365,282,384,67,69,62,6],"The Grand Elder unlocks his potential. He attacks alongside Krillin against the Ginyu Force.","potential teamwork","namekgohan"],
    [32,"frieza",[2260,1420,1690,73,72,67,7],"A sudden furious Masenko can drive Frieza back long enough to rescue Piccolo, but he cannot sustain that output.","latent-rage rescue","namekgohan"],
    [36,"android",[2880,2320,2730,79,77,69,7],"The young Gohan training for the androids is stronger than his Namek self. His later Time Chamber incarnation has its own profile.","potential teamwork"],
  ]);
  growth("piccolo","invasion","artillery",[
    [0,"junior",[146,143,153,87,86,30,6],"Piccolo Junior threatens the tournament with reach, size and explosive ki; his isolated firing posture can leave an opening.","regenerate precision","piccolojr"],
    [19,"raditz",[153,148,161,89,89,55,6],"The Special Beam Cannon pierces Raditz only after Goku restrains him and Piccolo has time to charge.","pierce teamwork"],
    [20,"invasion",[220,208,248,92,91,75,7],"He trains Gohan and trades blows with Nappa before putting his body between the boy and a lethal attack.","pierce protect"],
    [32,"frieza",[10900,10100,11500,94,94,83,8],"Fusing with Nail lets him challenge Frieza’s second form. The third form’s rapid beams overwhelm him.","nail-fusion regenerate pierce"],
    [36,"trunks",[12900,11300,13800,94,94,85,8],"He recognizes the danger of the approaching Cold family. His strength here still includes Nail, before the reunion with Kami.","nail-fusion sensing"],
    [37,"android",[74900,66600,79600,95,95,86,8],"He outmaneuvers Gero after a Senzu restores his strength. Reunion with Kami is a later distinct build.","regenerate precision"],
    [40,"huntcell",[147000,138000,152000,97,97,88,9],"Reunion with Kami gives him the power and insight to duel Android 17. Unlimited android stamina makes prolonged exchanges costly.","kami-fusion regenerate control","kamiccolo"],
  ]);
  growth("vegeta","invasion","duelist",[
    [0,"invasion",[478,447,482,88,84,24,7],"The Saiyan prince forces Goku to exceed a sustainable Kaio-ken and can deploy an artificial moon.","galick-gun great-ape"],
    [24,"namek",[495,460,507,90,88,36,7],"After recovering on Earth he hunts Frieza’s officers, relies on ambush, and defeats Dodoria.","ambush sensing"],
    [26,"namek-recovered",[528,500,559,91,89,40,7],"Recovery from Zarbon’s first victory lets Vegeta reverse their rematch.","recovery ambush"],
    [27,"ginyu",[551,525,580,91,90,44,7],"He can intervene against Guldo but Recoome takes his heaviest barrage and keeps advancing.","ambush burst"],
    [31,"frieza",[2180,1740,2180,92,90,43,8],"Recovery makes him dangerous to Frieza’s earlier forces. Frieza’s later forms expose the limit of his claim to supremacy.","recovery burst"],
    [36,"trunks",[4390,3910,4710,92,91,50,8],"He witnesses another Super Saiyan defeat the Cold family. The golden Vegeta that fights the androids is a distinct build.","pride precision"],
    [37,"android",[17600,15100,18200,93,91,53,8],"The prince has trained for three years. His ordinary body and his golden android-era form have distinct offensive ceilings.","pride transformation"],
  ]);

  fixed(db,[
    ["bulma","hunt","engineer",[4,4,6,76,72,97,6],"Her tracking radar, capsules and field repairs solve problems the strongest fighters cannot. Her offensive reach comes from equipment.","engineer equipment rescue"],
    ["roshi","turtle","master",[43,39,47,98,96,76,7],"Turtle School’s master combines deception, Kamehameha control and instruction. His greatest beam takes preparation.","mentor beam technique"],
    ["carrot","hunt","transmuter",[5,5,7,40,78,27,3],"Monster Carrot’s touch transfigures an opponent. Keeping him at Power Pole range denies his signature threat.","contact transmutation"],
    ["pilaf","hunt","mechanized commander",[19,23,12,59,66,49,5],"Pilaf fights from a weaponized walker. Castle relays and rockets provide the protection his body lacks.","engineer equipment shield"],
    ["giran","turtle","heavyweight",[33,38,22,57,56,18,4],"His tough hide and gum restraint make him difficult to throw out of a tournament ring.","restraint armor"],
    ["nam","turtle","striker",[31,26,45,77,60,32,4],"The Cross-Arm Dive uses enormous height and an unusual angle. Nam relies on precision once he lands.","aerial precision"],
    ["jackie","turtle","master",[43,39,47,98,96,73,7],"Roshi’s disguise conceals a master. His carefully aimed Kamehameha ends the moon-driven giant-ape danger at a steep energy cost.","mentor beam restraint"],
    ["silver","ribbon","boxer",[15,13,21,66,44,30,3],"Colonel Silver uses a rocket launcher and boxing technique. His weapons threaten a pursuit more than his fists threaten Goku.","equipment boxing"],
    ["metallitron","ribbon","android",[43,51,17,45,47,14,5],"The tower android keeps fighting after damage that would stop a human. Its mechanical power source limits its endurance.","armor machine"],
    ["murasaki","ribbon","infiltrator",[16,13,27,68,66,40,4],"The ninja relies on misdirection, hiding and lookalike brothers in the tower garden.","stealth decoy"],
    ["blue","ribbon","psychic officer",[36,33,41,79,84,28,4],"General Blue can paralyze an opponent with his stare. Distraction can break the advantage.","psychic restraint"],
    ["tao","korin","assassin",[66,60,80,91,87,18,5],"Mercenary Tao's finger-fired Dodon Ray and quick execution decisively beat Goku before his Karin training.","precision assassin"],
    ["black","ribbon","mechanized commander",[44,57,25,58,61,33,5],"The Battle Jacket supplies Staff Officer Black’s strength, reach and rockets. The machine is his fighting platform.","equipment armor"],
    ["grandpagohan","crane","martial master",[61,57,69,92,83,61,5],"The masked fighter knows Goku’s footwork and tail weakness from raising him. Familiarity is his decisive asset.","mentor counter"],
    ["tambourine","king","demon hunter",[91,85,102,72,62,15,5],"His flight and lethal pursuit overwhelm exhausted tournament fighters. A rested Goku can confront him.","flight pursuit"],
    ["drum","king","demon heavyweight",[112,118,86,65,51,14,5],"Drum overpowers Tien with brute force. Goku’s Sacred Water power ends their encounter quickly.","brute armor"],
    ["kingpiccolo","king","demon king",[121,115,117,83,88,25,6],"Restored youth lets the Demon King devastate the city and battle Sacred Water Goku. His control of hostages creates additional leverage.","regenerate blast"],
    ["chichi","junior","martial artist",[40,33,46,74,46,45,4],"Chi-Chi has the Ox-King’s martial training and reaches the tournament. Goku handles her without a prolonged power struggle.","martial-arts mobility"],
    ["piccolojr","junior","demon challenger",[146,143,153,87,86,30,6],"Piccolo’s young incarnation can enlarge and destroy the ring with an explosive wave, before the later fusions with Nail or Kami.","giant regenerate blast"],
    ["raditz","raditz","Saiyan scout",[241,232,258,74,63,19,6],"He overwhelms Goku and Piccolo separately. A grapple and a charged piercing attack are needed to stop him.","scouter speed"],
    ["saibaman","invasion","grown fighter",[169,145,175,42,29,10,3],"The planted creature can fight a trained Earthling, and its self-destruct remains dangerous even after it loses a straight exchange.","self-destruct swarm"],
    ["nappa","invasion","Saiyan elite",[282,275,251,69,61,21,6],"His durability breaks through Earth’s defenders. Goku’s King Kai training lets him read Nappa’s rushes.","brute area"],
    ["greatape","invasion","transformed giant",[860,885,350,72,66,13,8],"The artificial moon magnifies Vegeta's physical strength. Cutting his tail is the team’s way past that overwhelming advantage.","giant tail-weakness artificial-moon"],
    ["appule","namek","force scout",[229,206,236,57,49,26,5],"A Frieza Force soldier is a danger to a newly landed exploration party. A scouter and the squad's numbers support the hunt.","scouter patrol"],
    ["dodoria","namek","enforcer",[436,448,414,60,49,12,6],"His violent charge can overwhelm the rescue party. Krillin escapes by exploiting the momentary blindness from Solar Flare.","brute pursuit"],
    ["zarbon","namek","officer",[487,479,505,79,75,24,7],"Zarbon’s monstrous transformation defeats Vegeta in their first clash. The recovered prince overturns that result.","transform armor"],
    ["guldo","ginyu","psychic specialist",[284,212,244,74,96,74,6],"Breath-limited time stop and psychic restraint threaten Krillin and Gohan even when Guldo cannot match their sustained movement.","time-stop restraint"],
    ["recoome","ginyu","force heavyweight",[971,1080,752,72,69,20,7],"Recoome absorbs Vegeta’s barrage and overwhelms Gohan and Krillin. Goku ends the exchange with a single precise blow.","brute armor"],
    ["burter","ginyu","speed specialist",[930,850,1450,78,65,49,7],"Burter's aerial pace powers the Purple Comet combination. The newly arrived Goku can still track his movement.","speed formation"],
    ["jeice","ginyu","flanker",[891,804,996,79,78,73,7],"Crusher Ball and coordinated attacks make Jeice an effective wingman for both Burter and his captain.","ranged formation"],
    ["ginyu","ginyu","body exchanger",[1490,1340,1460,88,91,49,8],"Ginyu is an elite fighter in his own body. Body Change can take a stronger body, but learning its ki control is a separate problem.","body-exchange command"],
    ["nail","frieza","guardian",[570,599,607,84,86,79,7],"Nail holds Frieza in place long enough for Dende’s mission. He cannot win that duel through force alone.","protect endurance"],
    ["dende","namek","healer",[4,8,18,25,98,100,9],"Dende restores experienced fighters who would otherwise be lost. He survives by positioning and protection, without a comparable offensive technique.","healer rescue support-only"],
    ["frieza1","frieza","imperial tyrant",[5900,6400,5120,82,90,17,8],"Even in his suppressed first form, Frieza defeats Nail while the Namekian is buying Dende time.","precision telekinesis"],
    ["frieza2","frieza","transformed tyrant",[10500,10300,9340,79,77,12,8],"The larger horned form overpowers the defenders before Nail-fused Piccolo fights it on near-even terms.","giant power"],
    ["frieza3","frieza","rapid-fire tyrant",[19800,16900,21200,84,86,12,9],"Rapid finger beams pin the same Piccolo who could challenge the second form.","speed precision"],
    ["frieza4","frieza","final-form tyrant",[36500,32800,36200,88,92,13,9],"The compact final body brings far greater power and speed. Goku needs the Spirit Bomb and then a transformation to turn the battle.","precision endurance"],
    ["fullfrieza","frieza","full-power tyrant",[55200,49100,47700,83,74,11,10],"Frieza commits his full strength against Super Saiyan Goku. The exertion and his own tracking saucers become liabilities.","full-power strain"],
    ["mechafrieza","trunks","rebuilt tyrant",[57200,50600,43100,84,82,12,9],"Cold’s surgeons restore Frieza after Namek. The rebuilt tyrant is dangerous to Earth but cannot keep up with Super Saiyan Trunks.","cybernetics beam"],
    ["kingcold","trunks","fleet commander",[41200,39900,32800,72,63,51,8],"His imposing presence accompanies Mecha Frieza; taking Trunks’s sword fails because the weapon was never the source of the boy’s power.","command reach"],
    ["android19","android","energy absorber",[68300,65900,53400,64,77,26,7],"His palms absorb energy fire and drain on contact. Super Saiyan Vegeta exploits the hands’ mechanical vulnerability.","absorption machine"],
    ["android20","android","energy absorber",[67700,59100,62200,88,84,55,7],"Gero’s concealed energy signature and palm drains let him ambush Yamcha. A restored Piccolo outmaneuvers him.","absorption stealth engineer"],
    ["android18","android","perpetual fighter",[132000,136000,138000,86,88,54,10],"Eighteen lets Vegeta tire on the highway and breaks his arm. Her inexhaustible energy separates her from a straining Super Saiyan.","perpetual-energy precision"],
    ["android17","android","barrier fighter",[146000,142000,151000,87,89,57,10],"Seventeen’s barrier withstands Piccolo’s trap on the island. His stamina remains steady as Piccolo’s falls.","perpetual-energy barrier"],
    ["android16","huntcell","protector",[170000,187000,142000,83,85,94,9],"Sixteen can match first-form Cell at the shore, sever his tail and cover the twins. Cell's second form badly damages his casing.","machine protect rocket"],
    ["semicell","huntcell","second-form hunter",[228000,202000,193000,82,80,18,9],"Absorbing Seventeen transforms Cell into a fighter beyond Sixteen. Super Vegeta can dominate him until Eighteen is absorbed.","absorb regenerate"],
    ["celljr","games","bio-android offspring",[260000,239000,254000,79,75,28,8],"A Junior can threaten veteran Super Saiyans during the Games. Its childlike body conceals the strength inherited from Cell.","swarm burst"],
    ["superperfectcell","finale","regenerated champion",[603000,576000,587000,95,96,20,10],"Cell returns from self-destruction stronger and faster, with a beam only the awakened Gohan can overcome after Vegeta’s distraction.","regenerate teleport beam"],
  ]);

  growth("ssjgoku","frieza","Super Saiyan",[
    [0,"frieza",[71800,63700,72200,95,92,52,9],"The Namek awakening puts Goku ahead of full-power Frieza, whose peak output fades during their fight.","super-saiyan flight"],
    [36,"trunks",[133000,122000,137000,96,96,56,9],"Goku returns with instant transmission and blocks Trunks’s sword with a finger while both are transformed.","super-saiyan teleport"],
    [37,"android",[75200,58200,66500,95,89,55,8],"The golden form can challenge 19, but the heart virus disrupts Goku's output and breathing. The android absorbs his beam.","super-saiyan heart-virus"],
    [45,"games",[326000,302000,338000,98,99,70,10],"Goku keeps the form calm after the Time Chamber and uses an instant-transmission Kamehameha at point-blank range. Cell still has reserves.","super-saiyan mastered-form teleport"],
  ]);
  growth("ssjvegeta","android","Super Saiyan",[
    [0,"android",[108000,93500,110000,92,90,48,8],"Android-era Vegeta dismantles 19’s absorbers and finishes him with Big Bang Attack. Eighteen outlasts him on the highway.","super-saiyan precision"],
    [44,"chamber",[287000,261000,242000,93,92,48,9],"After the chamber he overpowers second-form Cell. The heavier Super Vegeta build gives Final Flash exceptional output.","grade-two beam pride"],
    [45,"games",[294000,270000,255000,94,93,62,9],"He stands up to a Cell Junior but cannot defeat the returned Cell. His shot from the flank creates Gohan’s decisive opening.","super-saiyan opening-shot"],
  ]);
  growth("imperfectcell","huntcell","absorbing hunter",[
    [0,"huntcell",[114000,104000,123000,88,83,16,8],"At Ginger Town the creature steals energy, knows familiar techniques, and escapes fused Piccolo with Solar Flare.","absorb regenerate disguise"],
    [42,"android-fed",[176000,168000,174000,89,86,19,9],"After feeding, Cell can challenge Sixteen at the shore. He absorbs Seventeen by exploiting a momentary opening.","absorb regenerate ambush"],
  ]);
  growth("perfectcell","games","bio-android champion",[
    [0,"chamber",[405000,362000,426000,95,93,19,10],"The complete body overwhelms Vegeta and easily evades Trunks’s Grade Three punches. Regeneration repairs Final Flash damage.","regenerate speed"],
    [45,"games",[458000,414000,451000,96,96,22,10],"Cell survives Goku's close-range Kamehameha and has enough strength left for Gohan. SSJ2 Gohan forces him to disgorge Eighteen.","regenerate technique beam"],
  ]);
  fixed(db,[
    ["futuretrunks","trunks","swordfighter",[4650,4200,5750,84,83,71,7],"Trunks arrives from the devastated future carrying a sword, medicine and a warning. The Cold-family victory comes after he turns Super Saiyan.","sword transformation rescue"],
    ["ssjtrunks","trunks","Super Saiyan swordsman",[127000,103000,154000,86,86,61,8],"His golden form combines a swift sword attack with Burning Attack to dispatch the rebuilt Frieza and King Cold.","super-saiyan sword precision"],
    ["armoredtrunks","chamber","Super Saiyan vanguard",[251000,235000,252000,89,89,67,9],"Time Chamber training gives Trunks enough strength to contest Cell’s pursuit. This mobile armored form retains more speed than Grade Three.","super-saiyan teamwork"],
    ["grade3trunks","chamber","heavy Super Saiyan",[419000,304000,146000,83,71,51,9],"Grade Three supplies enormous raw force at the expense of speed. Perfect Cell can step away before Trunks connects.","grade-three heavy speed-cost"],
    ["kamiccolo","huntcell","Namekian tactician",[147000,138000,152000,97,97,88,9],"Merged with Kami, Piccolo can duel Seventeen and place Hellzone Grenade around him. The android’s barrier and stamina can still defeat the trap.","kami-fusion regenerate formation"],
    ["piccoloecho","huntcell","feint",[20000,98,128000,95,95,92,5],"A second tactical position depicts Piccolo’s own feint and scattered ki. It sets a firing angle for the original rather than adding another fused warrior.","afterimage formation mark"],
    ["gokuecho","games","feint",[31500,83,310000,96,96,91,5],"Goku’s afterimage represents speed and misdirection in the Cell Games ring. Its opening belongs to the same fighter’s follow-through.","afterimage formation mark"],
    ["teengohan","games","mastered Super Saiyan",[366000,322000,349000,83,90,73,9],"Time Chamber Gohan tracks the fight between Goku and Cell with ease. Fright and restraint keep his exceptional reserves in check until he awakens.","super-saiyan latent-rage protect"],
    ["ssj2gohan","finale","injured Super Saiyan 2",[514000,446000,498000,91,89,78,9],"With one arm injured protecting Vegeta, Gohan cannot freely deploy his full awakened strength. His father's encouragement and Vegeta's distraction open the final beam struggle.","super-saiyan-two injured-arm beam"],
    ["puar","hunt","shapeshifting support",[2,3,10,63,81,75,4],"Yamcha’s companion distracts or assists through shapeshifting; the support action represents clever positioning.","shapeshift support"],
    ["grunt","ribbon","soldier",[7,6,9,44,28,26,3],"The Red Ribbon trooper relies on equipment, cover and coordinated fire. It has ordinary human durability.","equipment infantry"],
    ["robot","ribbon","machine",[19,24,12,43,41,38,4],"The basic Red Ribbon machine trades agility for a metal chassis, mechanical attacks and a clear vulnerable mechanism.","machine equipment"],
    ["pirate","ribbon","guardian robot",[40,46,26,47,44,16,5],"The pirate-cave guardian threatens intruders with a mounted cannon and armored body.","machine armor"],
    ["demon","king","demon attendant",[77,72,79,55,46,28,4],"A lesser spawn of the Demon King can harry trained martial artists or aid its master, with less power than Drum or Tambourine.","demon support"],
    ["turtlepupil","turtle","ring student",[17,16,23,53,34,39,3],"A tournament sparring partner has trained footwork and timing, at a scale suited to the early Turtle School ring.","martial-arts"],
    ["powerball","invasion","artificial moon",[1,20,1,4,90,99,1],"Vegeta’s Power Ball sustains the Great Ape transformation. Its importance is maintaining moonlight rather than striking a fighter.","objective artificial-moon"],
    ["gerodrone","android","reconnaissance drone",[3,3,36,53,82,89,4],"Gero’s spy bug gathers combat samples and tracks signatures. It enables the lab’s work without matching its androids in a fight.","machine reconnaissance"],
  ]);

  /* Sprites are reused for several campaign wings. The authored name is the best
     authority here: a scouter relay and Shu do not inherit a tower robot's power. */
  const wingNames = new Map();
  function wing(names,key,era,role,nums,why,traits,sprite){
    const b=profile(key,db,era,role,nums,why,traits,sprite);
    for(const n of names)wingNames.set(n,b);
  }
  wing(["Shu"],"shu","hunt","ninja retainer",[9,8,13,52,50,58,3],"Pilaf's retainer supplies tricks and covering fire while the machine’s relays are active.","equipment support","shu");
  wing(["Rabbit Mob Lookout"],"rabbitlookout","hunt","lookout",[6,5,8,40,30,40,3],"Monster Carrot’s lookout covers a street with capsule equipment; the boss supplies the transformation threat.","equipment support","rabbitlookout");
  wing(["Ring Partner"],"ringpartner","turtle","ring partner",[19,19,26,53,39,43,3],"A supporting tournament student keeps a lane occupied while the featured competitor leads the exchange.","martial-arts support","turtlepupil");
  wing(["Crane Pupil"],"cranepupil","crane","Crane student",[31,25,33,61,54,40,4],"The Crane School pupil contributes ranged interference during Tien’s tournament match.","precision support","cranepupil");
  wing(["Ninja Brother"],"ninjabrother","ribbon","ninja decoy",[16,12,25,60,46,42,3],"Murasaki’s brothers use lookalike ambushes rather than multiplying his actual fighting power.","decoy stealth","murasaki");
  wing(["Baba’s Sparring Ghost"],"babasghost","crane","ring support",[23,18,32,55,57,53,3],"A sparring spirit at Baba’s palace helps the masked fighter maintain pressure in the ring.","support","babasghost");
  wing(["Red Ribbon Scout","Signal Trooper","Recon Trooper"],"recon","ribbon","scout",[9,7,11,50,45,40,3],"A military scout uses ranged gear to harass a fighter from behind the leader.","scout equipment","grunt");
  wing(["Tower Technician","HQ Mechanic"],"rrmechanic","ribbon","repair unit",[6,7,8,55,71,82,5],"The army technician repairs or supports a machine. Its team value comes from the repair action and its position.","repair support","rrmechanic");
  wing(["Scouter Relay"],"scouterrelay","raditz","relay",[4,13,8,28,71,79,3],"Raditz's relay supports targeting. Its physical performance is that of technical equipment.","machine reconnaissance","scouterrelay");
  wing(["Frieza Force Scout"],"forcescout","namek","force scout",[205,170,203,55,45,35,4],"A member of Frieza’s armed landing force pressures the arriving team with a beam rifle. It is distinct from an Earth infantryman.","scouter equipment","forcescout");
  wing(["Field Technician"],"forcetech","namek","field technician",[87,102,112,54,76,84,6],"An alien field technician maintains the formation’s combat effectiveness through a recovery beam.","repair support","forcetech");
  wing(["Saiyan Afterimage"],"saiyanecho","invasion","feint",[141,19,395,84,78,80,4],"Vegeta’s echo marks the angle of his rush. It is an image of his movement with very little independent durability.","afterimage support","vegeta");
  wing(["Afterimage","Frieza Afterimage"],"friezaecho","frieza","feint",[2410,32,17600,78,83,79,5],"Frieza’s swift movement creates a dangerous secondary attack line. Only one physical Frieza occupies the field.","afterimage support","frieza4");
  wing(["Cell Afterimage","Perfect Afterimage"],"cellecho","huntcell","feint",[10900,70,142000,87,86,84,5],"Cell’s feint indicates a second attack angle. Powerful pressure comes from the original fighter.","afterimage support","perfectcell");
  wing(["Barrier Echo"],"barrierecho","android","barrier projection",[8820,50,119000,77,92,88,5],"Seventeen’s projection indicates pressure from his barrier, with no second android behind it.","barrier afterimage","android17");
  wing(["Ox-King Disciple"],"oxpupil","junior","ring support",[26,28,27,57,44,37,3],"A trained ring assistant supports Chi-Chi’s close-range tournament pressure.","martial-arts support","turtlepupil");
  wing(["Saibaman Straggler","Saibaman Sprout","Saibaman Flanker"],"saibasupport","invasion","grown fighter",[150,134,153,39,25,13,3],"A member of Nappa’s planted squad adds a second claw attack or blast and can sacrifice itself.","self-destruct swarm","saibaman");

  const formRows = {
    "goku:earth-kai":profile("goku",db,"invasion","Kaio-ken fighter",[665,378,688,92,83,45,7],
      "Kaio-ken raises Goku’s output and movement enough to press Vegeta; the strain makes it a short burst rather than lasting durability.","kaio-ken strain","kaioken"),
    "goku:ginyu-kai":profile("goku",db,"ginyu","Kaio-ken fighter",[3230,1580,3390,94,89,50,8],
      "After gravity training Goku can briefly raise his displayed output against Ginyu. The multiplier technique still taxes his body.","kaio-ken strain","kaioken"),
    "goku:frieza-kai":profile("goku",db,"frieza","Kaio-ken fighter",[30200,16500,31500,95,87,55,9],
      "Even an extreme Kaio-ken surge against Frieza cannot secure a lasting win. The burst is distinct from the later golden awakening.","kaio-ken strain","kaioken"),
    "gohan:ssj2":profile("teengohan",db,"games","awakened Super Saiyan 2",[724000,649000,731000,94,93,80,10],
      "After Android 16’s destruction, Gohan destroys the Juniors and forces Cell to lose Eighteen. This is his healthy awakened state before the arm injury.","super-saiyan-two speed lightning","ssj2awakened"),
    "ginyu:goku-body":profile("ginyu",db,"ginyu","borrowed body",[430,1140,616,84,36,30,5],
      "Ginyu takes Goku’s body but cannot access its trained coordination or ki output on command. Retaining its physique does not grant the owner’s mastery.","body-exchange poor-control","goku"),
    "goku:ginyu-body":profile("goku",db,"ginyu","wounded borrowed body",[143,119,211,92,56,37,3],
      "Goku in Ginyu's deliberately wounded body keeps his judgment but lacks the physical condition and reserves of his own body.","body-exchange injured","ginyu"),
    "zarbon:monster":profile("zarbon",db,"namek","transformed enforcer",[570,590,521,72,64,20,7],
      "Zarbon trades his graceful appearance for a bulkier monster form and defeats Vegeta in their first encounter. Vegeta's recovery changes the rematch.","transform brute","monsterzarbon"),
  };

  fixed(op,[
    ["luffy","east-blue","rubber brawler",[40,42,35,77,64,62,7],"At Arlong Park, his kicks bring down the building. His rubber body cushions ordinary impacts and resists electrical shock, but blades, fangs and piercing attacks can still injure him.","rubber blunt-resistance electric-resistance reach fruit-user"],
    ["zoro","east-blue","three-sword duelist",[34,35,33,91,73,57,6],"He cuts through trained pirates and fish-men with three blades and keeps fighting through a severe wound. This is his early close-range sword style.","sword slash precision endurance"],
    ["nami","east-blue","navigator",[7,6,14,75,68,96,5],"Nami reads wind, tides and opponents. Her wooden staff, evasive movement and guile support much stronger crewmates at close range.","staff navigation mark support"],
    ["sanji","east-blue","combat cook",[32,31,38,87,73,78,6],"Zeff’s student defeats Kuroobi with a succession of targeted kicks. His hands remain free for cooking and helping his crew.","kicker blunt mobility rescue"],
    ["buggy","east-blue","separating fighter",[16,16,25,67,74,48,5],"His separated body frustrates clean sword cuts, while the feet remain his movement anchor. The Buggy Ball’s explosive threat comes from artillery.","split-body slash-resistance artillery fruit-user"],
    ["kuro","east-blue","claw assassin",[23,19,49,83,56,25,5],"His clawed burst movement can outpace the eye, but his fastest indiscriminate rush compromises precision and threatens his own crew.","slash burst-speed stealth"],
    ["krieg","east-blue","armored commander",[29,37,19,72,73,56,6],"Golden armor, hidden guns and the explosive battle spear make Krieg dangerous on a fighting deck. His weapons can be broken and his armor breached.","armor equipment explosive"],
    ["arlong","east-blue","fish-man captain",[39,36,34,76,64,47,6],"Arlong’s jaws, serrated nose and Kiribachi can injure rubber. Aquatic pursuit favors his fish-man body, while Luffy can overpower him on land.","fish-man aquatic bite slash"],
    ["raidgunner","east-blue","pirate gunner",[8,6,7,54,44,40,3],"A boarding gunner covers an approach with a firearm and calls targets for a stronger captain. The gun supplies his reach.","equipment gunner"],
    ["reefbrawler","east-blue","fish-man boarder",[22,22,21,58,37,42,4],"A fish-man deck fighter’s webbed fists and strength exceed an ordinary deckhand’s. The captain remains the stronger fighter.","fish-man aquatic blunt"],
  ]);
  fixed(nn,[
    ["geninnaruto","land-of-waves","genin decoy",[17,24,23,45,31,64,9],"Young Naruto uses clones, transformation and an improvised shuriken deception to free Kakashi. Large chakra reserves coexist with erratic control.","shadow-clones deception teamwork"],
    ["geninsasuke","land-of-waves","genin duelist",[24,21,32,74,67,61,5],"Fireball Jutsu and shuriken skill make him the strongest technician among his classmates. His emerging Sharingan reads Haku’s needles before his body can consistently evade them.","fire shuriken perception teamwork"],
    ["sakura","land-of-waves","escort guard",[8,9,17,59,86,88,4],"Sakura guards Tazuna, reads the developing fight and shows fine chakra control during tree training. Her ability here is escort defense and observation.","escort precision protect"],
    ["kakashi","land-of-waves","copy ninja",[77,56,77,95,94,85,7],"Kakashi can read and copy Zabuza's hand signs, locate him with tracking hounds and threaten with Lightning Blade. Using the Sharingan for a long battle exhausts him.","lightning-pierce tracking copy stamina-limit"],
    ["zabuza","land-of-waves","mist swordsman",[74,67,70,91,88,51,7],"The Hidden Mist technique, water prison and executioner’s blade let a veteran threaten Kakashi and divide Team 7. He depends on position and concealment.","sword water mist restraint"],
    ["haku","land-of-waves","mirror specialist",[36,33,52,89,95,68,7],"Haku’s base speed describes movement outside the mirrors. Near a live allied mirror image or his Mirror Feint field, he moves through the reflections to deliver precise senbon attacks.","ice-mirrors precision senbon"],
    ["waterclone","land-of-waves","water double",[28,13,38,64,58,67,3],"Zabuza's water double occupies a lane while the original holds the Water Prison. A double has a fraction of its creator’s fighting capability.","water decoy guard"],
    ["iceimage","land-of-waves","mirror projection",[16,9,49,79,81,75,3],"The image presents another line of senbon from the mirror ring. It represents Haku’s position and pressure rather than another independent Haku.","ice-mirrors projection senbon"],
    ["gozu","land-of-waves","chain ambusher",[20,17,27,69,52,62,4],"Gōzu uses a bladed gauntlet and linked chain to close one side of a planned ambush. Coordinating with his brother magnifies the threat.","chain ambush pincer"],
    ["meizu","land-of-waves","chain partner",[19,17,26,68,54,63,4],"Meizu takes the other side of the Demon Brothers’ chain. Their surprise attack threatens an escort, but Kakashi reads their setup.","chain ambush pincer"],
    ["naruto","early-shippuden","clone skirmisher",[71,66,63,78,74,75,9],"At the early Shippuden reunion, Naruto combines coordinated clones with a trained Rasengan and larger Rasengan. He has better control than at the bridge.","shadow-clones rasengan teamwork"],
    ["sasuke","early-shippuden","sword and lightning duelist",[84,64,94,93,90,47,7],"The reunion-era Sasuke pairs marked speed gains and a sword with Chidori variants. His eye techniques create openings alongside that mobility.","sword lightning-pierce sharingan speed"],
  ]);

  /* Typed contact describes what actually reaches the defender. A mixed
     attack retains components other than a protected material's resistance. */
  const types = {
    ali:["blunt","blunt","blunt","blunt"],
    puar:["blunt","blunt","blunt","blunt"],
    luffy:["blunt","blunt","blunt","blunt"], zoro:["slash","slash","slash","slash"],
    nami:["blunt","blunt","blunt","blunt"], sanji:["blunt","blunt","blunt","blunt"],
    buggy:["pierce","pierce","mixed","mixed"], kuro:["slash","slash","slash","slash"],
    krieg:["pierce","mixed","mixed","mixed"], arlong:["slash","pierce","pierce","pierce"],
    raidgunner:["blunt","pierce","pierce","mixed"], reefbrawler:["blunt","blunt","blunt","blunt"],
    geninnaruto:["pierce","blunt","blunt","blunt"],geninsasuke:["pierce","pierce","energy","pierce"],
    sakura:["pierce","pierce","pierce","mixed"],kakashi:["blunt","mixed","lightning-pierce","mixed"],
    zabuza:["slash","slash","mixed","slash"],haku:["pierce","pierce","pierce","pierce"],
    gozu:["slash","slash","slash","slash"],meizu:["slash","slash","slash","slash"],
    waterclone:["slash","blunt","slash","mixed"],iceimage:["pierce","pierce","pierce","pierce"],
    naruto:["blunt","blunt","mixed","mixed"],sasuke:["slash","energy","lightning-pierce","lightning"],
    futuretrunks:["slash","slash","energy","energy"],ssjtrunks:["slash","slash","energy","energy"],
    krillin:["blunt","energy","slash","energy"],tao:["blunt","pierce","energy","energy"],
    android19:["blunt","energy","energy","energy"],android20:["blunt","energy","energy","energy"],
    piccolo:["blunt","energy","energy","energy"],kamiccolo:["blunt","energy","energy","energy"],
    bulma:["blunt","mixed","mixed","mixed"],roshi:["blunt","blunt","energy","energy"],
  };
  const typeNames=["strike","blast","beam","ultimate"];
  const namedTypes={
    "Power Pole":"blunt","Pole Vault":"blunt","Power Pole Rush":"blunt","Janken Rush":"blunt",
    "Meteor Rush":"blunt","Turtle Rush":"blunt","Wolf Fang Rush":"blunt","Wolf Fang Fist":"blunt",
    "Destructo Disc":"slash","Death Saucer":"slash","Sword Flurry":"slash","Shining Slash":"slash",
    "Shining Sword Rush":"slash","Brave Sword":"slash","Oni Giri":"slash","Three Thousand Worlds":"slash",
    "Special Beam Cannon":"energy","Dodon Ray":"energy","Kamehameha":"energy","Super Kamehameha":"energy",
    "Thunder Shock":"lightning","Lightning Blade":"lightning-pierce","Chidori":"lightning-pierce","Chidori Stream":"lightning",
    "Fireball Jutsu":"energy","Rasengan":"mixed","Giant Rasengan":"mixed","Senbon Counter":"pierce","Reflected Senbon":"pierce",
    "Buggy Ball":"mixed","Battle Spear":"pierce","Exploding Spear":"mixed","Shark Tooth Drill":"pierce","Kiribachi":"slash",
  };
  function techniqueTypes(id,ctx,era,wanted=id){
    const f=getFighter(wanted)||getFighter(id),declared=f?.kit?.damageTypes;
    const commands=Array.isArray(declared)&&declared.length===4&&declared.every(t=>["blunt","slash","pierce","mixed","energy","lightning","lightning-pierce"].includes(t))
      ?declared:types[id]||["blunt","energy","energy","energy"];
    const values=Object.fromEntries(typeNames.map((name,i)=>[name,commands[i]]));
    if(id==="goku" && era==="hunt" && (contextChapter(ctx)??0)<2){values.blast="blunt";values.beam="blunt";values.ultimate="blunt";}
    if(id==="krillin" && contextChapter(ctx)!=null && contextChapter(ctx)<13)values.beam="blunt";
    if(f){
      let kit=f.kit;
      const chapter=contextChapter(ctx)??((ctx.era||ctx.eraKey)&&histories.get(id)?.find(x=>x.row.eraKey===era)?.chapter);
      if(chapter!=null && f.packId===db && root.SAGA_DRAGONBALL?.kit && root.SAGA_STAGES?.[chapter]){
        kit=root.SAGA_DRAGONBALL.kit(f,root.SAGA_STAGES[chapter],false);
      }
      for(const command of typeNames){
        const label=kit[command];
        if(!label)continue;
        const kind=namedTypes[label]||values[command];
        values[command]=kind;
        values[label]=kind;
      }
    }
    return values;
  }

  // Guest specialists can supply amendments through registerSeries; explicit
  // profile IDs keep their eras separate from the Dragon Ball chapter counter.
  function registerSeries({domain,series:label,profiles}) {
    if(!domain || domain===db || !Array.isArray(profiles) || !label)throw Error("Invalid guest lore pack");
    series[domain]=label;
    fixed(domain,profiles);
  }
  function contextChapter(ctx) {
    if (ctx.exhibition || ctx.versus || ctx.mode==="exhibition" || ctx.mode==="versus") return null;
    const i=ctx.chapter??ctx.stage?.index;
    return Number.isInteger(i)&&i>=0?i:null;
  }
  function historical(id,ctx,forcedEra) {
    const rows=histories.get(id);
    if(!rows)return staticProfiles.get(id)||null;
    const explicit=forcedEra||ctx.eraKey||ctx.era;
    if(explicit){
      const exact=rows.find(x=>x.row.eraKey===explicit||x.row.era===explicit);
      if(exact)return exact.row;
    }
    const chapter=contextChapter(ctx);
    if(chapter!=null)return rows.filter(x=>x.chapter<=chapter).at(-1)?.row||rows[0].row;
    return rows.find(x=>x.row.eraKey===defaults.get(id)).row;
  }
  function resolveForm(base,form,ctx) {
    if(!form)return base;
    const f=String(form).toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑–—]/g,"-").replace(/\s+/g," ").trim();
    if(base.id==="goku"){
      if(["ginyu's body","ginyu body","body change"].includes(f) && ["ginyu","ginyu-swap"].includes(base.eraKey))return formRows["goku:ginyu-body"];
      if((f==="kaio-ken"||f==="kaioken")&&["invasion","namek","ginyu","ginyu-swap","frieza"].includes(base.eraKey))
        return formRows[base.eraKey==="frieza"?"goku:frieza-kai":["ginyu","ginyu-swap"].includes(base.eraKey)?"goku:ginyu-kai":"goku:earth-kai"];
      if((f==="super saiyan"||f==="ssj")&&["frieza","trunks","android","games"].includes(base.eraKey)){
        // The golden transformation first occurs in episode 36.
        const chapter=contextChapter(ctx);
        if(chapter!=null&&chapter<35)return base;
        return historical("ssjgoku",{...ctx,era:base.eraKey},base.eraKey);
      }
    }
    if(base.id==="ginyu"&&["goku's body","goku body","body change"].includes(f))return formRows["ginyu:goku-body"];
    if(base.id==="zarbon"&&["monster","monster form","monstrous form"].includes(f))return formRows["zarbon:monster"];
    if(base.id==="futuretrunks"&&["super saiyan","ssj"].includes(f))return staticProfiles.get("ssjtrunks");
    if(base.id==="teengohan"&&["super saiyan 2","ssj2"].includes(f))return formRows["gohan:ssj2"];
    if(base.id==="vegeta"&&["great ape","oozaru"].includes(f)&&base.eraKey==="invasion")return staticProfiles.get("greatape");
    if(base.id==="vegeta"&&["super saiyan","ssj"].includes(f)&&base.eraKey==="android")return historical("ssjvegeta",ctx);
    return base;
  }
  const supportedNames = {
    goku:"Goku",kidgoku:"Kid Goku",kidturtle:"Goku · Turtle School",tournamentgoku:"Goku · 23rd Tournament",namekgoku:"Goku · Namek",
    bandityamcha:"Yamcha · Desert Bandit",namekvegeta:"Vegeta · Namek",namekgohan:"Gohan · Namek",namekkrillin:"Krillin · Namek",
    kaioken:"Goku · Kaio-ken",ssj2awakened:"Gohan · Super Saiyan 2",puar:"Puar",grunt:"Red Ribbon Trooper",
    robot:"Army Robot",pirate:"Pirate Robot",demon:"Demon Attendant",turtlepupil:"Tournament Pupil",powerball:"Power Ball",
    gerodrone:"Spy Drone",
  };
  let fighters=null, stageCount=-1;
  function getFighter(id) {
    if(!root.DBEngine?.fighters)return null;
    const count=root.SAGA_STAGES?.length||0;
    if(!fighters || count!==stageCount || !fighters.has(id)){
      fighters=new Map(root.DBEngine.fighters().map(f=>[f.id,f]));
      stageCount=count;
    }
    return fighters.get(id)||null;
  }
  function nameOf(id,ctx) {
    if(ctx.name)return ctx.name;
    return getFighter(id)?.name||supportedNames[id]||id;
  }
  function build(id,ctx={}) {
    ctx=ctx||{};
    const wanted=String(id??"");
    const fixedEra=aliases[wanted];
    let found=ctx.name?wingNames.get(ctx.name):null;
    if(!found)found=historical(fixedEra?.[0]||wanted,ctx,fixedEra?.[1]);
    if(!found){
      const fallback=profile(wanted||"unassigned","unknown","Unspecified","unrated",[5,5,7,40,35,25,3],
        "This fighter has no authored lore profile. The game supplies a provisional basic combatant rating.","provisional",ctx.sprite||wanted);
      return {...fallback,known:false,name:nameOf(wanted,ctx),series:"Unassigned",reason:fallback.rationale,techniqueTypes:techniqueTypes(wanted,ctx,"")};
    }
    const base=found;
    found=resolveForm(base,fixedEra?.[2]||ctx.form,ctx);
    const formChanged=found!==base;
    let sprite=found.sprite;
    if(!formChanged&&ctx.sprite&&wingNames.has(ctx.name))sprite=wingSprite(ctx)||ctx.sprite;
    const profileId=formChanged?found.profileId+"#"+(fixedEra?.[2]||ctx.form):found.profileId;
    return {...found,id:wanted,profileId,name:nameOf(wanted,ctx),sprite,reason:found.rationale,techniqueTypes:techniqueTypes(base.id,ctx,base.eraKey,wanted)};
  }
  function eras(id) {
    if(aliases[id]){const b=build(id,{exhibition:true});return [{key:b.eraKey,label:b.era,profileId:b.profileId,sprite:b.sprite}];}
    const list=histories.get(id)?.map(x=>x.row) || (staticProfiles.has(id)?[staticProfiles.get(id)]:[]);
    return list.map(b=>({key:b.eraKey,label:b.era,profileId:b.profileId,sprite:b.sprite}));
  }
  // Old battle saves predate several explicit transformation sprite names.
  function formSprite(u) {
    if (!u?.form) return null;
    const id = u.fighterId || u.id;
    if (id === "zarbon" && u.form === "Monster Form") return "monsterzarbon";
    if (u.kit?.transformSprite) return u.kit.transformSprite;
    if (id === "goku" && u.form === "Super Saiyan") return "ssjgoku";
    if (id === "goku" && u.form === "Kaio-ken") return "kaioken";
    return null;
  }
  // Named campaign wings keep their original combat ID in old checkpoints.
  const wingArtIds=new Set(["shu","rabbitlookout","cranepupil","ninjabrother","babasghost","rrmechanic","scouterrelay","forcescout","forcetech"]);
  function wingSprite(u) {
    const profile=wingNames.get(u?.name);
    return wingArtIds.has(profile?.id) ? profile.sprite : null;
  }
  root.SagaLore = Object.freeze({build,eras,registerSeries,formSprite,wingSprite,knownIds:()=>[...new Set([...staticProfiles.keys(),...histories.keys(),...Object.keys(aliases)])]});
})(typeof window==="undefined"?globalThis:window);
