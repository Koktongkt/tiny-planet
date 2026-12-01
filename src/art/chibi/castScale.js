// How big each villager is drawn in the game, one place for the game (App.jsx, routines.js) and the studio lineup
// (?view=charstudio&dev=chibi-drafts&cast=all). Heights are head tops (hair, hats and buns included) relative to hers,
// taking hers as 0.51, measured standing side by side in that lineup (the game's __heights() catches some of them
// seated: Fuku spends the day on her bench, which read her far too short).
export const CAST_SCALE = {
  hana: 1.093, //     0.48 (KT)
  fuku: 0.99, //      0.50 (KT)
  ishi: 1.014, //     0.51: her height (KT)
  hoshino: 1.1, //    0.545
  kiko: 1.006, //     0.53 (KT; the baker, still the old look. Her absolute scale: the other old villagers are drawn at 0.8)
  daikichi: 1.095, // 0.55 (KT)
  gonta: 1.06, //     0.60
}
