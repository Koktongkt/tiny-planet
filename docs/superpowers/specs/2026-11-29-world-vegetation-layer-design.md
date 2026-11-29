# World vegetation layer (design)

## Intent
Every wild plant on the planet should look like it belongs beside her cottage. The house-style plant kit
(`src/art/vegetation/`, design `2026-11-29-vegetation-house-style-design.md`) is locked; this step puts it into the
world, replacing the older plants, with per-plant variation and regional looks.

## Decisions taken with the owner
- Replace **all** wild plants, including the planet-wide lawn tufts (option A), but with **fewer** tufts than today.
- One new **vegetation layer** owns all wild plant placement (approach 2), from one table of region looks.
- Variation: slightly random size, flower count and leaf count; regional looks.
- The perf budget (`tests/perf/budget.json`) is the owner's; it may be revised if needed, but only with measured numbers.
- Seasons: wildflowers fold away in winter as today's flowers do (whole plant: petals, stem and leaves), and their ink
  outline folds away with them (no outline shells left on the snow); in autumn both shrink together.
- Phones keep the ink outline on plants close to her. If the mobile walk view goes over its draw cap, phones get fewer
  plant variants first.

## What exists today (replaced)
| Today | Where | Count (desktop) | Replaced by |
|---|---|---|---|
| Lawn dome tufts + flower clumps | `src/App.jsx` `Vegetation` (grass, flowers) | ~6,000 tufts, ~1,000 flowers | short + tall grass, bushes, wildflowers |
| Wildflowers (stem + ball head) | `src/App.jsx` `Wildflowers` | ~2,000 | wildflowers |
| Edge vegetation: ferns at tree feet, shrubs by houses and verges, tall grass on path/river banks | `src/edgeveg.jsx` | ~1,300 + | ferns, bushes, flowering bushes, tall grass |
| Meadow flowers | `src/zones.jsx` `MeadowFlowers` | ~1,500 | wildflowers (meadow preset) |
| Forest ferns | `src/zones.jsx` (forest block, `ferns`) | — | ferns (forest preset) |

Kept as they are: trees, firs, crowns, rocks and mossy stones (edgeveg's rocks move into the layer unchanged or stay
in edgeveg; builder's call), the terrace paddies' reeds, lake lilies and reeds, her yard (props, `src/home/Exterior.jsx`).

## Goals
- All wild plants come from the kit; no old plant meshes remain (except behind `?veg=old`, below).
- Lawn: start at **half** today's tuft count, as kit grass with some bushes and wildflowers mixed in; the amount is one number.
- Regional looks from one preset table, at minimum: default open grass, village (tidy, flowering bushes by houses),
  forest + giant (fern-heavy, few flowers), meadow + mills (flower-heavy), lake/shore and harbour (sparse grass, tall grass on
  banks), terraces, peak + cliff (sparse, short grass only), path and river verges (tall grass, shrubs).
- Variation per plant: random size, yaw, small lean, slight colour shift; leaf / flower counts via 2–3 pre-built variants per
  plant type (the kit's `opts`); wildflower petal colour per instance.
- Seasons and rain keep working on the new plants (autumn tints, winter snow/tint, wet grass).
- Phones (`TOUCH`) get one detail step coarser and lower counts, as today.

## Non-goals
- Gathering, foraging or interaction with plants; collisions with plants (none today).
- Changing trees, rocks, ground, water or her yard.
- New plant types.

## Anti-goals
- Frame rate regressions: no view may end above its current cap or override in `tests/perf/budget.json` without the owner
  agreeing to a revised number, shown with before/after measurements.
- Trees, houses, dig sites or anything else moving because the shared random sequence (`rnd` in `src/world.js`) changed.
- Plants on paths, bridges, in water, in her yard or under the garden beds.
- A busy, cluttered look: the ground should still show between plants.

## Constraints
- Rendering goes through the existing `Instanced` in `src/common.jsx` (42 direction clusters, `lo`/`lo2` detail swaps by
  `HorizonCull`, 12 coarse orbit clusters). It must learn two things: an outline mesh that is drawn only with the close
  (`geo`) tier, and the kit's tiers mapped as `geo` = tier 0, `lo` = tier 1, `lo2` = tier 2. On phones the close set is
  tier 1, and it keeps an outline (built from tier 1's shape); `lo`/`lo2` never carry an outline.
- Draw budget: each plant set costs one draw per visible cluster, plus one per visible close cluster for the outline. So
  plant types x variants is the main draw-call lever. Start with 2 variants for grass and wildflower, 1 for the rest, and
  measure.
- Placement filters reuse today's: `busy`, `vergeOK`, `zoneWet`, `onBridge`, `underWater`, `streamDist`, `distToCurve(pathDir)`,
  garden-bed clearing, her yard clearing.
- The layer uses its **own seeded random generator**. The old plant loops draw from the shared `rnd` at render time, so
  removing them would shift whatever draws from `rnd` after them (zones, edgeveg's rocks, other details). The builder must
  keep every other layout identical (for example by advancing `rnd` by the same amount, or by proving nothing later
  draws from it) and verify it: trees, firs, houses, zone props and dig sites unchanged.
- Seasons: `src/art/season/patch.js` classifies materials by `customProgramCacheKey`. The kit materials (`plant-…`,
  `plantOutline-…`) must be classified: grass and fern bodies as `grass` (wet), bushes as `leaf`, wildflower body as
  `flower` (the season scale folds the whole plant away in winter). The outline must follow its body's season scale:
  `plantOutline` is a ShaderMaterial, which the season patch does not touch, so it needs its own hook that applies the
  same `S_SCALE` for the plant's kind (shared uniforms, no recompiles on a season change).
- Kit fixes deferred from the kit review come first, because the layer depends on them: import cycle (kit imports
  `world.js` and `home/yard.js` at module top), geometry caching per `id|tier|opts`, and uniform instance scale (or a
  corrected outline normal).
- The layer is lazy-loaded in an idle slot after the first frame, as `EdgeVeg` is today, so startup size does not grow.

## Approaches
- **1. Swap the shapes where plants are placed today.** Smallest change, but region looks and variation repeated in four
  files.
- **2. One vegetation layer that owns all wild plants. (Chosen.)** One module, one region preset table, own seed; uses the
  existing clustered `Instanced` with outline and tiers added. Bigger first change; easiest to tune later.
- **3. GPU-generated placement.** Rejected: does not fit the section culling, LOD swaps or the CPU-side placement filters.

## Design
- **Module:** `src/world/vegLayer.js` (pure placement: region presets, scatter, variation; returns item lists per plant
  variant, no React) and `src/world/VegLayer.jsx` (renders each list with `Instanced` + kit materials). Mounted where
  `EdgeVeg` and the old plant components were.
- **Presets:** a table keyed by region id (`src/world/regions.js`) plus `default`, `verge`, `shore`; each preset gives
  per-plant density (per unit area) and variant mix, size range, and flower colour weights. A plant's preset is the region
  whose centre is nearest within its radius, else `default`; verge/shore bands apply by distance to path/river/water.
- **Scatter:** clustered patches like today's lawn (a patch centre, then several plants around it), so grass grows in clumps
  with bare ground between. Ferns cluster at tree feet; bushes hug house walls and verges (today's edgeveg logic).
- **Variation:** per instance, scale 0.8–1.25 (uniform), yaw 0–2π, colour multiplied by 0.92–1.08 brightness (wildflowers:
  petal colour from the preset's weighted flower palette). Variants: kit `opts` (e.g. grass `leaves` 3 vs 4; flowering bush
  `flowers` 2 vs 4; wildflower `leaves` 1 vs 2).
- **Dev switch:** `?veg=old` mounts the old plants instead of the layer, for side-by-side review and a quick fallback.
- **Review:** screenshots at home, village, forest, meadow, lake shore, peak and orbit, old vs new.
- **Perf:** run `tests/perf/budget.mjs` before (baseline) and after; tune counts and variants until every view is at or below
  its baseline cap/override. If a view cannot get there without looking sparse, stop and bring the numbers to the owner.

## Left to the builder
- Exact densities, patch sizes and variant counts per preset (tuned by eye and by the perf run).
- Whether edgeveg's rocks move into the layer or stay.
- How the outline mesh is hidden during `lo`/`lo2` swaps inside `HorizonCull`.
