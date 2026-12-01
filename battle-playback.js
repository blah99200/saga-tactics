/* Group one cinematic per resolved exchange. Child strikes remain separate in the combat log. */
window.SagaPlayback = {
  groups(events, mode) {
    const headers = new Map(),
      children = new Set(),
      attacks = new Set(["strike", "beam", "blast"]);
    if (mode === "map") return { headers, children };
    for (let i = 0; i < events.length; i++) {
      const e = events[i],
        solo = e.type === "solo",
        team = e.type === "team",
        form = e.type === "transform";
      const dramatic = solo || team || form || e.type === "beam";
      if (
        (!attacks.has(e.type) && !solo && !team && !form) ||
        (mode === "special" && !dramatic)
      )
        continue;
      let j = i + 1,
        childAttacks = 0;
      while (j < events.length) {
        const n = events[j];
        if (
          [
            "round",
            "move",
            "pass",
            "win",
            "lose",
            "team",
            "solo",
            "transform",
            "charge",
            "guard",
            "heal",
          ].includes(n.type)
        )
          break;
        if (attacks.has(n.type)) {
          if (
            !solo ||
            n.actor !== e.actor ||
            childAttacks >= (e.steps?.length || 0)
          )
            break;
          childAttacks++;
        } else if (!["hit", "ko", "miss", "objective"].includes(n.type)) break;
        j++;
      }
      headers.set(e, events.slice(i + 1, j));
      for (let k = i + 1; k < j; k++) children.add(events[k]);
      i = j - 1;
    }
    return { headers, children };
  },
};
