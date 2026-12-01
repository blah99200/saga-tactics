/* Authored legal opening formations for a quick introduction to the combat system. */
window.SagaShowcase = (() => {
  const entries = [
    {
      id: "solo",
      name: "One fighter, three strikes",
      group: "solo",
      heroes: ["goku", "krillin"],
      enemies: ["nappa", "saibaman"],
      arena: 22,
      opening: ["3,3", "2,5", "4,3", "7,5"],
      tip: "Select Solo combo, choose a chain, then target Nappa. Each strike gets its own hit roll.",
    },
    {
      id: "pincer",
      name: "Diversion Cannon",
      group: "team",
      heroes: ["goku", "piccolo"],
      enemies: ["vegeta", "nappa"],
      arena: 33,
      opening: ["3,3", "5,3", "4,3", "7,5"],
      tip: "Goku and Piccolo have Vegeta flanked. Choose Diversion Cannon, then select Vegeta and execute the forecast.",
    },
    {
      id: "relay",
      name: "Shadow Clone Relay",
      group: "team",
      heroes: ["naruto", "goku"],
      enemies: ["vegeta", "sasuke"],
      arena: 5,
      opening: ["3,3", "3,4", "5,3", "7,5"],
      tip: "Naruto and Goku start in tandem formation. Select Shadow Clone Relay to see their crossover attack.",
    },
  ];
  function create(id) {
    const m = entries.find((v) => v.id === id);
    if (!m) return null;
    const s = DBEngine.sortie(DBEngine.createExhibition(m));
    DBEngine.applyLore(s);s.rage = 90;
    DBEngine.deploy(s, m.opening);
    for (const u of s.units.filter((x) => x.team === "hero")) u.ki = u.maxKi;
    s.showcase = id;
    s.mission.title = m.name;
    s.mission.objective = m.tip;
    return s;
  }
  return { entries, create };
})();
