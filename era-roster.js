/* Explicit Exhibition incarnations. Campaign appearances still use their episode-specific kits. */
DBEngine.registerPack({
  id:"dragon-ball-eras",name:"Dragon Ball · Incarnations",
  fighters:[
    {id:"puar",name:"Puar",role:"Shapeshifting partner",description:"Yamcha’s flying companion takes a new shape to draw attention away from a teammate.",
      kit:{strike:"Pouncing Feint",blast:"Tumbling Decoy",beam:"Shapeshift Rush",ultimate:"Double Take",utility:"blind",supportName:"Shapeshift Feint",resource:"Stamina",range:2,lunge:true}},
    {id:"kidgoku",sprite:"kidgoku",name:"Kid Goku · First Quest",role:"Staff fighter",description:"The mountain boy Bulma meets carries a Power Pole and relies on strength and reflexes.",
      kit:{strike:"Power Pole",blast:"Pole Vault",beam:"Power Pole Rush",ultimate:"Janken Rush",utility:"rally",supportName:"Fighting Spirit",lunge:true,reach:2,range:3}},
    {id:"kidturtle",sprite:"kidturtle",name:"Kid Goku · Karin’s Student",role:"Martial artist",description:"After his climb, Goku can read Tao’s movements, fight with the staff and project a Kamehameha.",
      kit:{strike:"Power Pole",blast:"Leaping Kick",beam:"Kamehameha",ultimate:"Janken Combination",utility:"rally",supportName:"Turtle Spirit",reach:2}},
    {id:"tournamentgoku",sprite:"goku",name:"Goku · 23rd Tournament",role:"Tournament champion",description:"Kami’s student enters the final against Piccolo Jr. with flight, afterimages and a full-power Kamehameha.",
      kit:{strike:"Meteor Combination",blast:"Foot Kamehameha",beam:"Super Kamehameha",ultimate:"Flying Headbutt",utility:"mark",supportName:"Afterimage Feint"}},
    {id:"namekgoku",sprite:"goku",name:"Goku · Namek Arrival",role:"Gravity-trained striker",description:"Goku steps out of the gravity ship with precise energy control, formidable speed and Kaio-ken.",
      kit:{strike:"Meteor Rush",blast:"Ki Blast",beam:"Kamehameha",ultimate:"Meteor Combination",utility:"rally",supportName:"Senzu Rally",transform:"Kaio-ken",transformSprite:"kaioken",strain:5}},
    {id:"namekgohan",sprite:"namekgohan",name:"Gohan · Namek",role:"Latent-power fighter",description:"Guru has unlocked some of Gohan’s potential. His power still flares under emotional pressure.",
      kit:{strike:"Rising Kick",blast:"Rapid Volley",beam:"Masenko",ultimate:"Rage Burst",utility:"rally",supportName:"Hidden Potential"}},
    {id:"namekkrillin",sprite:"namekkrillin",name:"Krillin · Namek",role:"Precision specialist",description:"Guru’s awakening complements Krillin’s control. Solar Flare buys time and the Destructo Disc cuts far above its ordinary impact.",
      kit:{strike:"Turtle Strike",blast:"Scattering Bullet",beam:"Destructo Disc",ultimate:"Scatter Kamehameha",utility:"blind",supportName:"Solar Flare",tailCutter:true}},
    {id:"bandityamcha",sprite:"yamcha",name:"Yamcha · Desert Bandit",role:"Close-range bandit",description:"With Puar at his side, Yamcha fights by ambush and the Wolf Fang Fist in the Diablo Desert.",
      kit:{strike:"Wolf Fang Fist",blast:"Pouncing Palm",beam:"Wolf Fang Rush",ultimate:"Wolf Fang Barrage",utility:"mark",supportName:"Wolf Feint",lunge:true,range:2}},
    {id:"namekvegeta",sprite:"vegeta",name:"Vegeta · Namek",role:"Saiyan hunter",description:"After the Zarbon rematch the prince is stronger and can sense energy, but the Ginyu Force still threatens him.",
      kit:{strike:"Royal Rush",blast:"Energy Volley",beam:"Galick Gun",ultimate:"Dirty Fireworks",utility:"mark",supportName:"Ki Sense"}}
  ]
});
