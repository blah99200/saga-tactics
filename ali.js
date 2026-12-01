/* An original guest for the crossover simulator. */
DBEngine.registerPack({
  id: "guest-pilots",
  name: "Original Guests",
  fighters: [{
    id: "ali",
    name: "Ali",
    role: "Power Pole Adept",
    description: "Hook a rival toward a teammate with a two-hex sweep. Vault to the far side and finish with a flying kick that leaves a ribbon of blue digits.",
    kit: {
      strike: "Meridian Sweep", blast: "Crossing Vault", beam: "Red Comet Kick",
      ultimate: "Binary Comet", utility: "mark", supportName: "Blue Trace",
      resource: "Stamina", reach: 2, range: 2, lunge: true, poleFootwork: true,
    },
  }],
  links: [{
    fighters: ["ali", "kidgoku"], name: "Twin-Pole Relay",
    formation: "pincer", effect: "break", strength: 51,
  }],
});
SagaLore.registerSeries({
  domain: "guest-pilots", series: "Original Guests",
  profiles: [[
    "ali", "Twin-Pole Trials", "Power Pole Adept", [34, 30, 52, 78, 62, 72, 5],
    "An original guest trained for close-range tournament bouts. Ali uses his staff to turn a rival toward a teammate. His blue trail follows the path of a strike, and his strongest hit comes from a running vault.",
    "mobility reach teamwork",
  ]],
});
