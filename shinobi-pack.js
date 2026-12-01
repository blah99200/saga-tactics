/* An independent roster pack. Both fighters are available in Exhibition. */
DBEngine.registerPack({
  id: "hidden-leaf",
  name: "Naruto",
  links:[
    {fighters:["naruto","sasuke"],name:"Hidden Leaf Pincer",formation:"pincer",effect:"break",strength:55},
    {fighters:["goku","naruto"],name:"Shadow Clone Relay",formation:"tandem",effect:"mark",strength:52}
  ],
  fighters: [
    {
      id: "naruto",
      name: "Naruto Uzumaki",
      role: "Skirmisher",
      sprite: "naruto",
      description:
        "Use shadow clones to expose a target, then follow through with a Rasengan.",
      kit: {
        strike: "Uzumaki Barrage",
        blast: "Shadow Clone Rush",
        beam: "Rasengan",
        ultimate: "Giant Rasengan",
        utility: "mark",
        supportName: "Shadow Clone Feint",
        resource: "Chakra",
        lunge: true,
      },
    },
    {
      id: "sasuke",
      name: "Sasuke Uchiha",
      role: "Duelist",
      sprite: "sasuke",
      description:
        "Pressure a target with Fire Style, then use the Sharingan to create an opening for a teammate.",
      kit: {
        strike: "Sword Flurry",
        blast: "Fireball Jutsu",
        beam: "Chidori",
        ultimate: "Chidori Stream",
        utility: "blind",
        supportName: "Sharingan Genjutsu",
        resource: "Chakra",
      },
    },
  ],
});
