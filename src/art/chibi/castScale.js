// How big each villager is drawn in the game, one place for the game (App.jsx, routines.js) and the studio lineup
// (?view=charstudio&dev=chibi-drafts&cast=all). Heights are head tops (hair, hats and buns included) relative to hers,
// taking hers as 0.51, measured standing side by side in that lineup (the game's __heights() catches some of them
// seated: Fuku spends the day on her bench, which read her far too short).
// Kiko the baker is not here: her size is BAKER_SIZE in world/bakeryTables.js, since her tables are built for it.
export const CAST_SCALE = {
  genji: 1.055,
  suzu: 1.071,
  shizuka: 1.06,
  momo: 1.03, //     0.436: shorter than Hana (0.89 of her height, as on KT's cast sheet; 1.03 after the pass-3 lower cap)
  natsu: 1.127, //    0.51: her height (KT); head drawn at her head size, the height in Natsu's longer body
  hana: 1.093, //     0.48 (KT)
  fuku: 0.99, //      0.50 (KT)
  ishi: 1.014, //     0.51: her height (KT)
  hoshino: 1.1, //    0.545
  daikichi: 1.095, // 0.55 (KT)
  gonta: 1.06, //     0.60
  tanabe: 1.122, //  0.60: Gonta's height, cap top to his pom-pom top (KT); re-measured after the pass-2 cap
}
