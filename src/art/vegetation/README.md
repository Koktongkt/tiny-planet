# Outdoor vegetation kit (house-area style)

Six plants built with the chibi prop builder (`src/props/kit.js`), so they share the cottage yard's colours, soft round
parts, creamy top sheen, toon ramp and ink outline: short grass, tall grass, fern, bush, flowering bush, wildflower.

- `recipes.js`: the plants as catalog props (`vegGrass`, `vegTallGrass`, `vegFern`, `vegBush`, `vegFlowerBush`,
  `vegFlower`; tag `vegetation`), in room units. Review one next to her at `/propstudio.html?id=vegBush`.
- `kit.js`: `grassGeo`, `tallGrassGeo`, `fernGeo`, `bushGeo`, `floweringBushGeo`, `flowerGeo` (`tier`, `opts`) return
  `{ body, outline }` in world units (x1.25, her house scale), y up, rooted at 0. Tiers: 0 close, 1 medium (low-poly
  parts), 2 far (coarser, fewer parts, no outline).
- `plantGeo(id, tier, opts)` (and the named factories) return shared, cached geometry: do not dispose it.
- Draw each with `THREE.InstancedMesh`: `body` with `plantMaterial(sway, petals, kind)` and `outline` with `plantOutline(sway, kind)`;
  `kind` is `PLANT_KIND[id]` (`grass`, `leaf`, `flower`), which the season patch uses. Keep instance scale uniform.
  Two draws per plant type, one at tier 2. Both share the world's wind (`wind.time`), so outlines sway with their plant.
- Wildflower petals are white and take the instance colour (`PLANT_PALETTE.flower`) with `plantMaterial(sway, true)`;
  stem, leaves and eye keep their colours. On other plants the instance colour multiplies the whole plant (use white).
- Counts are options, ready for the variation step: `leaves` (grass, tall grass, fern, wildflower), `lumps` (bushes),
  `flowers` (flowering bush).
- Review page: `/vegstudio.html` (`?mode=lineup|flowers|meadow|tiers|yard`).
- Not wired into the world yet: placement, variation and regional looks are later steps.
