# World vegetation layer: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace every wild plant on the planet with the house-style kit, placed by one vegetation layer with regional presets and per-plant variation, within the perf budget.

**Architecture:** A pure placement module (`src/world/vegLayer.js`, own seeded RNG, injected world filters) returns instance lists per plant variant; a lazy React layer (`src/world/VegLayer.jsx`) draws them with the existing clustered `Instanced`, which gains a close-tier outline hull. The old plant components keep computing their layouts (so the shared `rnd` stream is unchanged) but render nothing unless `?veg=old`.

**Tech Stack:** three 0.169, React Three Fiber, `node --test`, Vite, Playwright, `tests/perf/budget.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-29-world-vegetation-layer-design.md`

## Global Constraints
- All wild plants come from the kit (`src/art/vegetation/kit.js`); trees, rocks, ground, water, reeds, lilies and her yard are unchanged.
- Lawn starts at **half** today's tuft count (`LAWN = 0.5`, one constant).
- No view may end above its current cap or override in `tests/perf/budget.json`; a revision only with before/after numbers brought to the owner.
- Every non-vegetation layout (trees, firs, houses, zone props, dig sites, edgeveg rocks) stays identical: the old components keep calling `rnd` exactly as now.
- Wildflowers fold away in winter (whole plant) and their outline folds with them; autumn shrinks both (`S_SCALE.flower`).
- Phones (`TOUCH`): close set = kit tier 1 **with** outline; counts scaled as today (`TOUCH ? 0.52 : 0.62` style factors). If mobile walk exceeds 350 calls, cut phone variants first.
- Close tier only carries an outline; `lo`/`lo2`/orbit sets never do.
- Instance scale stays uniform (scalar `s`), because the outline normal assumes it.
- The layer mounts in an idle slot after the first frame (as `EdgeVeg`); startup bundle must stay within `budget.json` `startup` (target 140 KB, fail 150 KB).
- `tests/unit/ground-geo.test.mjs` "build time" fails on main and `shore-kit` "build time" flakes under load: known, not ours.

## Review Focus
- `?veg=old` must look exactly like main today (same plants, same places). Covered by the layout guard in Task 6 (old mode hash equals main's).
- Plants must never stand on paths, bridges, water, her yard or garden beds. Test in Task 4 (filters rejected → no items there).
- Orbit view: kit plants must use only tier 2, no outlines, and stay under the orbit caps. Measured in Task 6.
- Season change at runtime must be uniform writes only (no recompile stutter) for the new materials. Test in Task 3 (program key stable across seasons; patch reuses SU).
- A plant set smaller than `CLUSTER_MIN` (160) renders unclustered and its hull must still draw. Test in Task 2.

---

### Task 1: Kit fixes for world use

**Files:**
- Create: `src/world/wind.js`
- Modify: `src/world.js` (re-export `wind` from `./world/wind.js`), `src/art/vegetation/kit.js`, `src/art/vegetation/studio.js`, `src/art/vegetation/README.md`
- Test: `tests/unit/world-vegetation.test.mjs`

**Interfaces:**
- Produces: `src/world/wind.js` exports `wind = { time: { value: 0 } }` (the same object `world.js` exports).
- Produces: kit has no import of `world.js` or `home/yard.js`; `HOME_S` is a local `1.25`.
- Produces: `plantGeo(id, tier = 0, opts = {})` → shared, memoised `{ body, outline }` keyed by `id|tier|JSON(opts)`; the six named factories delegate to it. Callers must not dispose the result.
- Produces: `plantMaterial(sway = 1, petals = false, kind = 'grass')`, cache key `plant-${kind}-${sway}-${petals}`; `plantOutline(sway = 1, kind = 'grass')`, key `plantOutline-${kind}-${sway}`; its vertex shader contains the line `// @season-scale` right after the wind displacement. `kind` ∈ `'grass' | 'leaf' | 'flower'`.
- Produces: `PLANT_KIND = { vegGrass: 'grass', vegTallGrass: 'grass', vegFern: 'grass', vegBush: 'leaf', vegFlowerBush: 'leaf', vegFlower: 'flower' }`.

- [ ] **Step 1: Write failing tests:** `kit: geometry is cached` (`bushGeo(1) === bushGeo(1)` by reference for body; different opts → different object); `kit: no world import` (read `kit.js` text, assert no `world.js` / `home/yard.js` import); `kit: material keys carry kind` (`plantMaterial(1,false,'leaf').customProgramCacheKey() === 'plant-leaf-1-false'`; `plantOutline(1,'flower')` key `'plantOutline-flower-1'` and its `vertexShader` includes `// @season-scale`); `wind is shared` (`(await import world/wind.js).wind === (await import world.js).wind`).
- [ ] **Step 2: Run** `node --test tests/unit/world-vegetation.test.mjs`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Update the existing kit tests that dispose or compare tiers to use the cached API; update `studio.js` to the new signatures.
- [ ] **Step 4: Run** the file and `npm run test:unit`. Expected: PASS except the known flakes. Open `/vegstudio.html?mode=meadow`: unchanged.
- [ ] **Step 5: Commit** `Vegetation kit: cached geometry, kind-tagged materials, no world import`.

### Task 2: Outline hulls in the clustered `Instanced`

**Files:**
- Modify: `src/common.jsx` (`InstancedBatch`, `Instanced`), `src/App.jsx` (`HorizonCull`)
- Test: `tests/unit/instanced-hull.test.mjs`

**Interfaces:**
- Consumes: Task 1 `plantOutline`.
- Produces: `<Instanced items geo lo lo2 mat hull={{ geo, mat }} />`. `hull` is drawn only with the close (`geo`) mesh: it shares the close mesh's `instanceMatrix` and bounding sphere, is a child-free sibling `instancedMesh`, and its visibility mirrors the close mesh (`HCL` entry gets `hull`; `HorizonCull` copies `h.mesh.layers.mask` to `h.hull.layers.mask` after deciding the close mesh). Unclustered sets (< 160 items) draw the hull whenever the mesh draws. Orbit coarse clusters never get a hull.
- Produces: export `hullMirror(h)` from `src/common.jsx` (sets `h.hull.layers.mask = h.mesh.layers.mask` when `h.hull`), called by `HorizonCull`.

- [ ] **Step 1: Write failing tests** (pure, no React): `hullMirror copies layer mask` (fake `{ mesh: { layers }, hull: { layers } }` with mesh layer 0 disabled → hull disabled; enabled → enabled); `hullMirror ignores entries without hull`.
- [ ] **Step 2: Run** `node --test tests/unit/instanced-hull.test.mjs`. Expected: FAIL (no export).
- [ ] **Step 3: Implement** `hullMirror`, the `hull` prop in `InstancedBatch` (only on the non-orbit batches) and the call in `HorizonCull`.
- [ ] **Step 4: Run** the test. Expected: PASS. Run `npm run dev`, open the game: no visual change (nothing passes `hull` yet), no console errors.
- [ ] **Step 5: Commit** `Instanced: close-tier outline hull`.

### Task 3: Seasons and rain on kit plants

**Files:**
- Modify: `src/art/season/patch.js` (`KEY_KIND`, `classify`, `seasonizeScene`)
- Test: `tests/unit/season-plants.test.mjs` (import `_dom-stub.mjs` first)

**Interfaces:**
- Consumes: Task 1 keys `plant-<kind>-…`, `plantOutline-<kind>-…`, marker `// @season-scale`.
- Produces: `classify` returns `{ kind: 'grass', wet: true }` for `plant-grass-*`, `{ kind: 'leaf' }` for `plant-leaf-*`, `{ kind: 'flower' }` for `plant-flower-*`; for a mesh whose material key starts `plantOutline-flower-` returns `{ kind: 'flower', outline: true }` (`plantOutline-grass|leaf-*` → null).
- Produces: `patchOutlineScale(mat, kind)`: chains `onBeforeCompile`, adds `uniform vec4 uSeason;` (bound to `SU.uSeason`) and replaces `// @season-scale` with `S_SCALE[kind]`; appends `|s:<kind>` to the cache key; `unpatch` restores it. `seasonizeScene` applies it to `outline: true` matches.

- [ ] **Step 1: Write failing tests:** `classify kit plants` (InstancedMesh with each kit material → expected kinds above; outline flower → `{kind:'flower', outline:true}`); `outline patch folds with season` (after `patchOutlineScale(m,'flower')`, run `m.onBeforeCompile(sh)` on a fake `{ uniforms:{}, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader }`: vertex contains `S_SCALE.flower`, `sh.uniforms.uSeason === SU.uSeason`, no `// @season-scale` left); `season change needs no recompile` (cache key identical before and after writing `SU.uSeason.value`).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the test file. Expected: PASS.
- [ ] **Step 5: Commit** `Seasons: kit plants classified; wildflower outlines fold with their flowers`.

### Task 4: Placement module with presets and variation

**Files:**
- Create: `src/world/vegLayer.js`
- Test: `tests/unit/veg-layer.test.mjs`

**Interfaces:**
- Consumes: nothing from React; `THREE`; kit ids and `PLANT_KIND` (Task 1).
- Produces: `PRESETS` (object keyed `default, village, forest, giant, meadow, mills, lake, ruins, museum, harbour, terraces, peak, cliff, verge`), each `{ dens, mix: { vegGrass, vegTallGrass, vegFern, vegBush, vegFlowerBush, vegFlower }, flowers: [[hex, weight], …] }`, mix weights summing to 1. Starting values:

  | preset | dens | grass | tall | fern | bush | flBush | flower |
  |---|---|---|---|---|---|---|---|
  | default | 1 | .55 | .10 | .05 | .05 | .03 | .22 |
  | village | .8 | .50 | .05 | 0 | .10 | .10 | .25 |
  | forest, giant | 1.2 | .25 | .10 | .50 | .10 | 0 | .05 |
  | meadow, mills | 1.3 | .35 | .10 | 0 | .03 | .02 | .50 |
  | lake, ruins, museum, harbour | .6 | .55 | .35 | 0 | .05 | 0 | .05 |
  | terraces | .7 | .60 | .20 | .05 | .05 | 0 | .10 |
  | peak, cliff | .4 | .90 | 0 | 0 | .05 | 0 | .05 |
  | verge | 1 | .20 | .55 | .05 | .15 | .05 | 0 |

  Flower colours: `PLANT_PALETTE.flower` equally weighted by default; meadow weights pink/yellow/lilac double.
- Produces: `VARIANTS = { vegGrass: [{ leaves: 3 }, { leaves: 4 }], vegFlower: [{ leaves: 1 }, { leaves: 2 }], others: [{}] }` (phones: first variant only).
- Produces: `mulberry32(seed) → () => number` and `regionOf(n, regions) → id` (`regions`: `[{ id, c: Vector3, r }]`; smallest-radius containing region wins; none → `'default'`).
- Produces: `buildVeg(env) → Array<{ id, variant, opts, kind, petals, sway, items: Array<{ pos, q, s, c }> }>` where `env = { seed, touch, dens, LAWN, regions, place, randDirFrom(rng), around, busy(n), clear(n) /* path, bridge, water, wet, yard, beds */, verge: { count, pick(rng) → n | null }, trees: Vector3[], houses: [{ n, wall(x, z) → Vector3 }] }`. Lawn: `round(750 * dens * (touch ? .52 : .62) * LAWN)` patches of 6–19 plants (spread 0.03–0.08·K), each plant's type drawn from its region's preset mix and scaled by `preset.dens`; verge band: `round(1300 * dens * (touch ? .42 : 1) * LAWN)` from `verge.pick` with the `verge` preset; ferns at 65% of tree feet (1–3 each); bushes / flowering bushes at house walls (the 7 spots of edgeveg). Per item: `s` 0.8–1.25 uniform, yaw 0–2π, colour brightness 0.92–1.08 (wildflowers: weighted petal colour). Sway: grass 1.4, tall 1.4, fern 1, bushes .35, wildflower 1.6.

- [ ] **Step 1: Write failing tests** with a fake flat `env` (unit sphere, two fake regions, `busy`/`clear` rejecting a marked cap):
  - `deterministic`: same seed → identical item positions; different seed → different.
  - `filters respected`: no item within the rejected cap; no item where `clear` is false.
  - `region mix`: in a fake "forest" region ferns are ≥ 35% of items; in "peak" no tall grass and no ferns.
  - `lawn knob`: `LAWN: 0.5` gives about half the lawn items of `LAWN: 1` (ratio 0.4–0.6).
  - `variation`: every `s` in [0.8, 1.25]; at least 2 grass variants used on desktop; only 1 with `touch: true`.
  - `regionOf`: nested regions pick the smaller one; outside → `'default'`.
  - `sets are typed`: every set has `kind === PLANT_KIND[id]` and `petals === (id === 'vegFlower')`.
- [ ] **Step 2: Run** `node --test tests/unit/veg-layer.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `Vegetation layer: placement, region presets and variation`.

### Task 5: Mount the layer; old plants behind `?veg=old`

**Files:**
- Create: `src/world/VegLayer.jsx`, `src/world/vegFlag.js`
- Modify: `src/App.jsx` (`Vegetation`, `Wildflowers`, `EdgeVeg` mount), `src/edgeveg.jsx`, `src/zones.jsx` (`MeadowFlowers`, forest ferns)

**Interfaces:**
- Consumes: Task 2 `Instanced hull`, Task 4 `buildVeg`, Task 1 kit.
- Produces: `VEG_OLD` (boolean, `?veg=old`) from `vegFlag.js`.
- Produces: `<VegLayer W={...} />` (lazy, idle slot, `BootMark name="veg"`): builds `env` from App's `busy`, `vergeOK`, `zoneWet`, `onBridge`, `underWater`, `streamDist`, `distToCurve(pathDir)`, garden-bed and yard clearing, `TREES`/`FIRS`, `HOUSES`/`onHouse`, `DENS`, `TOUCH`, regions from `src/world/regions.js` + `VILLAGE`; draws each set with `Instanced` `geo` = tier 0 (`TOUCH`: tier 1), `lo` = tier 1 (`TOUCH`: tier 2), `lo2` = tier 2, `mat = plantMaterial(sway, petals, kind)`, `hull = { geo: outline of the close tier, mat: plantOutline(sway, kind) }`.
- Old components (lawn tufts + flowers, `Wildflowers`, edgeveg ferns / shrubs / tall grass, `MeadowFlowers`, forest ferns) keep their `useMemo` layouts unchanged and return their meshes only when `VEG_OLD`; edgeveg rocks always render.

- [ ] **Step 1: Implement** the flag, the layer and the old-plant gating.
- [ ] **Step 2: Verify** with the dev server: `?enter&nosave&t=day&out&at=home`, `at=forest`, `at=village` and `?veg=old` load with no console errors; screenshots show kit plants (new) and the old ones (old).
- [ ] **Step 3: Run** `npm run test:unit` and `npm run lint`. Expected: no new failures.
- [ ] **Step 4: Commit** `World: vegetation layer replaces the old wild plants (?veg=old for the old ones)`.

### Task 6: Guard layouts, measure, tune, document

**Files:**
- Create: `tools/veg-check.mjs` (Playwright: layout guard + screenshots)
- Modify: `src/world/vegLayer.js` (tuned values only), `ART_DIRECTION.md` (vegetation lines), `src/art/vegetation/README.md`

- [ ] **Step 1: Write** `tools/veg-check.mjs`: loads a view in a given mode, waits for `__boot` marks including `veg`/`edgeveg`, hashes the `instanceMatrix` arrays of every InstancedMesh whose material key does not start `plant` (and is not an old-plant mesh in old mode), plus `TREES`/`FIRS` positions; prints the hash; `--shots DIR` saves home, village, forest, meadow, lake shore, peak and orbit screenshots.
- [ ] **Step 2: Verify the guard:** hash on `main` (checkout to a temp worktree) equals hash on this branch with `?veg=old` and equals the non-plant hash in new mode. Expected: all three identical.
- [ ] **Step 3: Measure:** `npm run build && npm run preview` then `node tests/perf/budget.mjs` on main (baseline) and on the branch. Record calls/tris per view in the ledger.
- [ ] **Step 4: Tune** `LAWN`, preset `dens` and variants until every view is ≤ its cap/override (phones: variants first). If a view cannot get there without looking sparse, stop and report numbers to the owner.
- [ ] **Step 5:** Screenshots old vs new for each view; update ART_DIRECTION (soft lawn → kit plants, counts, presets) and the README. **Commit** `Vegetation layer: tuned to the perf budget; docs` and push.
