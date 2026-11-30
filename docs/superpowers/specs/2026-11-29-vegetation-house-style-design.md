# Vegetation kit in the house-area style (design)

## Intent
The drafted V3 plant kit (`src/art/vegetation/kit.js`) will be spread across the whole planet. It must look like it
belongs beside her cottage: the yard's bushes, flowering bushes and grass sprouts are the reference. This step refines
and locks the look. Variation (random size, flower and leaf counts) and regional looks come in a later step, so this
step only leaves room for them.

## Goals
- Six plants that match the cottage props: short grass, tall grass, fern, bush, flowering bush, wildflower.
- Same colours, same soft round shapes with a creamy top sheen, same warm 3-step toon ramp, same chunky brown ink
  outline as `src/props/kit.js`.
- Drawable in bulk: one instanced body + one instanced outline per plant type, with wind sway (body and outline move together).
- Three detail tiers (0 close, 1 medium, 2 far), each cheaper than the last.
- Reviewable: in the prop studio next to her, and on a dev lineup page.

## Non-goals (this step)
- Placing plants in the world, or replacing the old roadside plants (`src/edgeveg.jsx`).
- Random variation and regional presets. (Seasons later still.)

## Anti-goals
- Plants that read darker, duller or more faceted than the yard props, or that lack the ink outline up close.
- Spiky blades (ART_DIRECTION: "No spiky blades").

## Approaches
- **A. Retune the draft's own geometry and shader by eye.** Keeps the draft, but the match is hand-copied and drifts if the
  house props change.
- **B. Build the plants with the house prop builder (`src/props/kit.js`) and extract the geometry for instancing.** Matches
  by construction; costs a second (outline) draw per plant type. **Chosen.**
- C. Instance the house props unchanged. Rejected: no grass/fern types and no detail tiers.

## Design
- **Recipes** use the builder (`k.ball`, `k.stick`, `k.leaves`) and are registered as catalog props (tag `vegetation`)
  so `/propstudio.html?id=<id>` shows each one next to her:
  - bush: the yard `bush`, in the brighter `flowerBush` greens.
  - flowering bush: the yard `flowerBush` (5-petal flowers with an orange eye).
  - short grass: the yard `sprout` (three plump leaves); tall grass: a taller five-leaf sprout.
  - fern: plump almond leaves arching outward, a deeper green.
  - wildflower: the yard 5-petal flower on a short stem with two small leaves; petals take a per-instance colour
    (the draft's six flower colours), stem, leaves and eye keep theirs.
- **Builder addition:** a method that returns the merged body geometry and outline geometry, instead of meshes.
- **Kit API** (`src/art/vegetation/kit.js`): one factory per plant, `xxxGeo(tier, opts)` returning `{ body, outline }`
  (outline is null at tier 2). `opts` already carries leaf / flower counts with today's defaults, so step 2 can vary them.
  `plantMaterial(sway, petals)` (the props' toon ramp + wind) and `plantOutline(sway)` (the props' outline, instanced, same wind).
- **Tiers:** 0 = full; 1 = low-poly spheres, same parts; 2 = low-poly, fewer parts, no outline.
- **Review page:** a dev `vegstudio.html` (lineup, flower colours, meadow, tiers, and the yard props beside them).
- **Tests:** update `tests/unit/world-vegetation.test.mjs` (finite attributes, tiers get cheaper, rooted at y=0, petal mask).

## Left to the builder
Exact leaf proportions and per-plant sizes, tuned by eye against the yard screenshots.
