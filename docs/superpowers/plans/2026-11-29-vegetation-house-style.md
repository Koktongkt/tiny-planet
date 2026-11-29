# Vegetation kit in the house-area style: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the six plants in `src/art/vegetation/kit.js` with the house prop builder so they match her cottage's yard, as instanced body + outline geometry with three detail tiers.

**Architecture:** Plant recipes are catalog props (`defineProp`, tag `vegetation`) written against the builder in `src/props/kit.js`. A new builder method returns the merged body and outline geometries instead of meshes; the vegetation kit calls it per tier, scales room units to world units, and supplies instanced toon + outline materials that share one wind formula.

**Tech Stack:** three 0.169, plain JS modules, `node --test`, Vite dev pages, Playwright for screenshots.

**Spec:** `docs/superpowers/specs/2026-11-29-vegetation-house-style-design.md`

## Global Constraints
- Look must match `src/props/kit.js`: same `RAMP` gradient map, emissive `#3a2418` at 0.18, `OUTLINE` thickness 0.0075 and colour `PAL.ink` (`#5a3626`).
- Recipes are in room units; the kit scales by `HOME_S` (1.25, `src/home/yard.js`) so a plant is the same size as the yard prop.
- Reference recipes: `bush` (`src/props/items/house.js:233`), `flowerBush`, `sprout`, `flower()` (`src/props/items/exterior.js`).
- Colours: bush and flowering bush greens `#86b545` / `#9cc952` / `#76a33b`; sprout `#8dc04a` / `#a6d35e`; flower eye `#f2b33c`; flower colours `['#fffaf0', '#ffe07a', '#f7b5c8', '#c9b3e8', '#f5b89e', '#a8d8e8']`.
- No spiky blades. Not wired into the world. Existing props must render exactly as before.
- Wind: same formula and `wind.time` uniform as `windify` in `src/world.js:192`.
- `tests/unit/ground-geo.test.mjs` "build time" already fails on main; ignore it, do not fix it here.

## Review Focus
- Existing props (cottage, yard bush) after the builder change: identical vertex counts and colours. Test in Task 1.
- Instance colour on non-flower plants: white instance colour must leave baked colours unchanged (the material multiplies). Test in Task 3 checks body colours are not all white and petal mask is 0 outside the wildflower.
- Wildflower petal tint must reach petals only, never the stem, leaves or eye. Test in Task 3.
- Outline must sway with the body (same wind displacement). Not unit-testable; checked by eye on the meadow page in Task 4 by toggling `?wind=3`.
- Importing `src/props/kit.js` in node needs `document` (canvas textures). Tests stub it (Task 1); the app is unaffected.

---

### Task 1: Builder returns geometry for instancing

**Files:**
- Modify: `src/props/kit.js` (class `Builder`)
- Create: `tests/unit/props-builder-geos.test.mjs`
- Create: `tests/unit/_dom-stub.mjs`

**Interfaces:**
- Produces: `new Builder(pal, { lo })`: when `lo` is true every `ball()` uses the low-res sphere. `add(g, pos, name, o)` accepts `o.tint` (boolean). `builder.geos()` → `{ body: BufferGeometry, outline: BufferGeometry | null }`. `body` has `position`, `normal`, `color`, `petalTint` (1 for parts added with `tint: true`, else 0). `outline` has `position`, `normal` only, merged from parts with `out` true; null if none.
- Produces: `tests/unit/_dom-stub.mjs`: sets `globalThis.document` with `createElement('canvas')` returning `{ width, height, getContext: () => <proxy that accepts any call> }` when `document` is undefined. Import it first in any test that imports `src/props/*`.

- [ ] **Step 1: Write the failing tests** (`props-builder-geos.test.mjs`)
  - `geos merges body and outline`: build `bush` via `CATALOG.bush.build(new Builder(CATALOG.bush.pal), {})`; `body.attributes.position.count > 0`; `outline` not null; `body.attributes.petalTint` all 0.
  - `lo uses fewer vertices`: same with `{ lo: true }` has fewer body vertices.
  - `tint marks only tinted parts`: a builder with one `ball(..., { tint: true })` and one plain ball → petalTint has both 1s and 0s.
  - `bake is unchanged`: `makeProp('bush')` body mesh vertex count equals `geos().body` vertex count from a fresh builder.
- [ ] **Step 2: Run** `node --test tests/unit/props-builder-geos.test.mjs`. Expected: FAIL (`geos` is not a function).
- [ ] **Step 3: Implement** `lo` in the constructor (`ball` uses `sph(o.lo || this.lo)`), `tint` stored on the part item, and `geos()`. Body merge must not add `petalTint` to `bake()`'s mesh.
- [ ] **Step 4: Run** the new test and `npm run test:unit`. Expected: new tests PASS; only the known "build time" failure remains.
- [ ] **Step 5: Commit** `Props builder: geos() for instanced use, lo and tint options`.

### Task 2: Plant recipes in the catalog

**Files:**
- Create: `src/art/vegetation/recipes.js`
- Modify: `src/props/studio.jsx` (import the recipes so they appear)
- Test: `tests/unit/world-vegetation.test.mjs` (rewrite)

**Interfaces:**
- Consumes: `defineProp`, `CATALOG` from `src/props/kit.js`; `Builder` options from Task 1.
- Produces: catalog ids, all tagged `['outdoor', 'plant', 'vegetation']`, each recipe `(k, o)` honouring `o.tier` (0, 1, 2):
  - `vegGrass` (opts `{ leaves: 3 }`): the `sprout` recipe, plump almond leaves, no spikes.
  - `vegTallGrass` (opts `{ leaves: 5 }`): sprout shape about 1.5x taller.
  - `vegFern` (opts `{ leaves: 6 }`): almond leaves arching out and drooping at the tips, `#6fa84a` / `#86b84e`.
  - `vegBush` (opts `{ lumps: 5 }`): the `bush` recipe in `#86b545` / `#9cc952` / `#76a33b`, `hi: 0.22`.
  - `vegFlowerBush` (opts `{ lumps: 5, flowers: 4 }`): the `flowerBush` recipe.
  - `vegFlower` (opts `{ leaves: 2 }`): stem (`k.stick`, `#71963e`), two small leaves, the 5-petal `flower()` head with petals in white and `tint: true`, eye `#f2b33c` untinted.
  - Tier 2: lumps capped at 3, flowers at 2, leaves at 3 (fern 4); petals and eyes `out: false` at every tier (as in `flower()`).

- [ ] **Step 1: Write failing tests:** for each id and tier 0..2: build with `new Builder(pal, { lo: tier > 0 })`; positions finite; min y > -0.03 (room units); max y < 0.3; vertex count strictly drops tier 0 → 1 → 2. `vegFlower` petalTint has 1s and 0s; every other id has only 0s. Leaf/flower opts change the vertex count (`vegFlowerBush` flowers 2 < flowers 4).
- [ ] **Step 2: Run** the test. Expected: FAIL (unknown ids).
- [ ] **Step 3: Implement** the recipes. Tune proportions by eye in the prop studio against `screenshots/home-exterior-yard.jpg` (bush and flowering bush silhouettes equal to the yard ones).
- [ ] **Step 4: Run** the test. Expected: PASS. Open `/propstudio.html?id=vegFlowerBush` and `?id=flowerBush`: they should look the same.
- [ ] **Step 5: Commit** `Vegetation recipes built with the house prop builder`.

### Task 3: Instanced kit API with wind and outline

**Files:**
- Rewrite: `src/art/vegetation/kit.js`
- Modify: `src/art/vegetation/README.md`
- Test: `tests/unit/world-vegetation.test.mjs` (add)

**Interfaces:**
- Consumes: Task 1 `Builder`/`geos()`, Task 2 ids, `RAMP`, `PAL` from `src/props/kit.js`, `wind` from `src/world.js`, `HOME_S` from `src/home/yard.js`.
- Produces (world units, y up, rooted at 0):
  - `grassGeo(tier = 0, opts)`, `tallGrassGeo(tier, opts)`, `fernGeo(tier, opts)`, `bushGeo(tier, opts)`, `floweringBushGeo(tier, opts)`, `flowerGeo(tier, opts)` → `{ body, outline }` (`outline` null at tier 2). Opts are merged over the recipe defaults.
  - `PLANT_PALETTE` (keep the draft's keys; `flower` = the six colours).
  - `plantMaterial(sway = 1, petals = false)`: MeshToonMaterial `{ vertexColors, gradientMap: RAMP, emissive '#3a2418', emissiveIntensity 0.18 }` + wind; with `petals`, instance colour multiplies only where `petalTint` is 1 (keep the draft's shader patch).
  - `plantOutline(sway = 1)`: instanced inverted hull with the props' outline shader (thickness 0.0075, `PAL.ink`) plus the same wind displacement.
  - `windGLSL(sway)`: the one wind snippet both materials use, identical maths to `windify`.

- [ ] **Step 1: Write failing tests:** each factory, tiers 0..2: body and outline attribute counts match positions; tier 2 outline is null; world max y is 1.25x the room-unit max y within 1e-6; `flowerGeo().body` min y within 0.001 of 0. `plantMaterial` and `plantOutline` return materials whose `customProgramCacheKey()` differs by sway and petals.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Use one `Builder` per factory call; dispose of nothing shared (builder primitives are cached).
- [ ] **Step 4: Run** `npm run test:unit`. Expected: all new tests PASS, only the known failure.
- [ ] **Step 5:** Update README (API, two draws per type, tier 2 single draw, opts for later variation). **Commit** `Vegetation kit: instanced body + outline, house-style materials`.

### Task 4: Review page and screenshots

**Files:**
- Create: `vegstudio.html`, `src/art/vegetation/studio.js`

**Interfaces:**
- Consumes: Task 3 API; `makeProp` for the yard props.

- [ ] **Step 1: Implement** a dev page (vanilla three, same background and lights as `propstudio`) with `?mode=`:
  `lineup` (six plants, labels), `flowers` (six colours), `meadow` (a few hundred mixed instances, wind running, `&wind=` multiplies sway), `tiers` (each plant at tiers 0/1/2), `yard` (`makeProp('bush'|'flowerBush'|'sprout')` beside `vegBush`/`vegFlowerBush`/`vegGrass`). Sets `window.__ready` after the first frame and `window.__calls` (draw calls).
- [ ] **Step 2: Verify:** Playwright screenshots of each mode at 1100x620; meadow draw calls ≤ 2 per plant type + ground. Compare `yard` mode by eye: same colours, outline and shading.
- [ ] **Step 3:** Run `npm run lint` (no new errors) and `npm run build` (succeeds).
- [ ] **Step 4: Commit** `Vegetation studio page` and push.
