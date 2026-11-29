# World trees in the house style: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace every tree with a house-style tree family placed by region, keeping gathering spots, the shared `rnd` stream and the perf budget.

**Architecture:** Tree kinds are catalog props built with the prop builder (light spheres, three tiers, a per-vertex leaf mask); a tree kit turns them into cached instanced geometry with crown-only wind and season tint. A pure, synchronous tree layer places wild trees by region with its own seed at module load; App and zones draw them with the clustered `Instanced` (close-tier outline hull). Old tree code keeps running for the `rnd` stream and draws only with `?trees=old`.

**Tech Stack:** three 0.169, React Three Fiber, `node --test`, Vite, Playwright, `tests/perf/budget.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-30-world-trees-design.md`

## Global Constraints
- Same look as `puffTree` (`src/props/items/exterior.js:115`): bark `#cf8a54`/`#b87545`, puffs with `hi` sheen and ink outline.
- Light parts like `src/art/vegetation/recipes.js` (`SPHS` light spheres); trees may use one level finer for big crown puffs.
- Shared `rnd` stream identical: the old `TREES`/`FIRS` loop (App.jsx:278), the camphor crown `useMemo` (zones.jsx:389) and the giant tree crown `useMemo` (zones.jsx:411) keep calling `rnd` exactly as now; edgeveg keeps receiving the OLD tree lists.
- Gathering spots unchanged: `W.layout(...)`'s `blocked` keeps using the colliders it uses today (old trees).
- No view above its draw-call or triangle cap/override in `tests/perf/budget.json`, and tree draw calls not above today's. If over after tuning (coarser puffs, then folding sakura/chestnut into puffy variants): stop and report numbers.
- Startup chunk ≤ 140 KB gz target (fail 150). Trees on the first frame; if the chunk does not fit, stop and report.
- Wind on crowns only (leaf mask); seasons tint only leaves; persimmon fruit and bark never tinted; sakura blossom every spring.
- Phones: one tier coarser, outline on the close tier kept.
- Known flakes: `ground-geo` / `shore-kit` "build time".

## Review Focus
- `?trees=old` must look exactly like main (same trees, same places). Layout guard in Task 6.
- A tree must never stand on a gathering spot, path, bridge, water, paddy, the mill field, her yard or in a house. Tests in Task 4 (filters + spot clearance).
- Players must collide with the new trees and the camera must pull in front of their crowns (colliders + `isOcc`). Checked in Task 5.
- Winter: bark and fruit stay bark/fruit coloured, leaves take snow; spring: every sakura pink. Tests in Task 3.
- Orbit: trees at the coarsest tier, no outlines, within the orbit caps. Measured in Task 6.

---

### Task 1: Leaf mask in the prop builder
**Files:** Modify `src/props/kit.js` (`Builder.add`, `Builder.geos`); Test `tests/unit/props-builder-geos.test.mjs`
**Interfaces:** Produces: `add(..., { leaf: true })`; `geos()` body gains `leafMask` (1 on leaf parts, else 0). `bake()` unchanged.
- [ ] Failing test `geos writes a leaf mask`: builder with one `ball(..., { leaf: true })` and one plain ball → `leafMask` has 1s and 0s; `bake is unchanged` still passes.
- [ ] Run: FAIL. Implement. Run: PASS. Commit `Props builder: leaf mask`.

### Task 2: Tree recipes and tree kit
**Files:** Create `src/art/trees/recipes.js`, `src/art/trees/kit.js`; Modify `src/props/studio.jsx` (import recipes); Test `tests/unit/trees-kit.test.mjs`
**Interfaces:**
- Consumes: Task 1 leaf mask; `SPHS`-style light spheres (copy the helper or export it from `src/art/vegetation/recipes.js`).
- Produces: catalog ids `treePuffy, treeSakura, treeMaple, treeChestnut, treePersimmon, treeFir, treePine, treeCamphor, treeGiant` (tags `outdoor, plant, tree`), each `(k, o)` honouring `o.tier` 0/1/2 and `o.seed`; crowns `leaf: true`, persimmon fruit and bark not.
- Produces: `TREE_KIND` (season kind per id: puffy/maple/chestnut/persimmon `leaf`; sakura `sakura`; fir/pine/camphor/giant `ever`); `treeGeo(id, tier = 0, opts = {})` → cached `{ body, outline }` (world units, outline null at tier 2); `treeMaterial(id)` toon (props `RAMP`, emissive `#3a2418` 0.18) + crown wind scaled by `leafMask`, key `tree-${TREE_KIND[id]}-${sway}`; `treeOutline(id)` instanced hull with the same wind, key `treeOutline-${TREE_KIND[id]}-${sway}`, marker `// @season-scale`.
- Sizes (world units, before instance scale): puffy ≈ the yard tree (`puffTree` default ×1.25); fir/pine ≈ today's fir height (~1.4); camphor ≈ today's camphor; giant ≈ today's giant tree (trunk ~3, crown ~2.5 wide).
- [ ] Failing tests: each id × tier: finite, rooted (min y > -0.05), strictly cheaper per tier, `leafMask` has 1s (crown) and 0s (bark); persimmon has unmasked non-bark colour (fruit); triangles per tree at tier 0 (body + outline) ≤ puffy 4000, sakura 4000, maple 4000, chestnut 4000, persimmon 3500, fir 3000, pine 3000, camphor 6000, giant 20000; tier 2 ≤ 600 (giant 3000); `TREE_KIND` as above; materials have distinct keys.
- [ ] Run: FAIL. Implement (tune shapes in `/propstudio.html?id=treePuffy` against `?id=puffTree`). Run: PASS.
- [ ] Add a `trees` mode to `vegstudio.html` (lineup of all kinds, tiers). Commit `Trees: house-style tree kinds`.

### Task 3: Seasons for trees
**Files:** Modify `src/art/season/patch.js`, `src/art/season/glsl.js`; Test `tests/unit/season-trees.test.mjs`
**Interfaces:**
- Consumes: Task 2 keys `tree-<kind>-…`, `treeOutline-…`.
- Produces: `classify` → `{ kind: 'leaf', masked: true }` / `{ kind: 'ever', masked: true }` / `{ kind: 'sakura', masked: true }` for tree materials; when `masked`, the injected season colour (and snow) is mixed by a `vLeafMask` varying (`attribute float leafMask`) so mask 0 keeps the original colour; new `S_FRAG_COLOR.sakura`: spring pink blossom on all instances (like `sLeaf`'s sakura branch without the per-instance pick), summer/autumn/winter as `leaf`. Tree outlines are not patched.
- [ ] Failing tests: classify each tree kind; patched vertex shader declares `leafMask` and `vLeafMask`; fragment mixes by `vLeafMask`; `S_FRAG_COLOR.sakura` exists and has no per-instance `step(h, …)` pick; season change keeps the program key (uniform writes only).
- [ ] Run: FAIL. Implement. Run: PASS. Commit `Seasons: tree crowns only (leaf mask), sakura blossom`.

### Task 4: Tree layer (placement by region)
**Files:** Create `src/world/treeLayer.js`; Test `tests/unit/tree-layer.test.mjs`
**Interfaces:**
- Produces: `TREE_PLAN` (per region: `{ count, kinds: { id: weight }, groves?: [min, max], where?: 'rim' | 'shore' | 'hilltop' | 'edge' | 'lone' | 'row' }`), `buildTrees(env) → { wild: Array<{ n, id, s, spin, variant }>, byId: Record<id, items> }` with `env = { seed, R, K, regions, around, randDir?, ok(n) /* busy-like filters */, avoid: Vector3[] /* gathering spots */, avoidR, keepOut: [{ c, r }] /* yard, peak summit, giant clearing, open plots, mill field, square centre */, camphors: Vector3[], giant: Vector3, targetCount }`.
- Rules from the spec's regional table; in-between lawns as groves of 3–7; total wild trees ≈ `targetCount` (today's `TREES.length + FIRS.length`); camphors and the giant tree are NOT in `wild` (they keep their own positions).
- [ ] Failing tests (fake planet): deterministic per seed; no tree within `avoidR` of any `avoid` point, outside `ok`, or in a `keepOut`; peak/cliff only `treeFir`; harbour only `treePine`, few; village only persimmon/sakura/puffy with at most one sakura near the square centre; meadow centre empty except lone/row trees; groves: in-between trees have ≥ 2 neighbours within the grove radius on average; total within ±15% of `targetCount`.
- [ ] Run: FAIL. Implement. Run: PASS. Commit `Tree layer: regional placement`.

### Task 5: Wire trees into the world (`?trees=old` for the old ones)
**Files:** Create `src/world/treeFlag.js`; Modify `src/App.jsx`, `src/zones.jsx`, `src/world/VegLayer.jsx` (tree feet use the new list)
**Interfaces:**
- Produces: `TREES_OLD` flag; module-scope `WILD = buildTrees(...)` in App.jsx with `ok = !busy(n)`-style filters, `avoid` = gathering spots computed with `placeSpots(Zc, VILLAGE, oldBlocked, <same showcase point as layout>)` (import `src/game/spotLayout.js` at startup; if the startup chunk then exceeds 140 KB, stop and report), `targetCount = TREES.length + FIRS.length`.
- `COLLIDERS`: new wild trees (same radius rule `(0.03 + 0.02 * s) * K`) unless `TREES_OLD`; `W.layout` `blocked` gets `OLD_COLLIDERS` (today's list) so spots never move.
- Draw: per tree id an `Instanced` (`geo` tier 0 / phones 1, `lo`, `lo2`, `hull`, `isOcc`, `minCluster` per Task 6 tuning); camphors and giant crowns/trunks in zones.jsx drawn with `treeGeo('treeCamphor'|'treeGiant')` at their positions (old `useMemo`s keep running for `rnd`; old meshes only with `TREES_OLD`); giant tree's rope, streamers and torii kept.
- edgeveg keeps the OLD lists (its `rnd` use); VegLayer tree-foot ferns use the new wild trees + camphors.
- [ ] Implement. Verify in the dev server: `?enter&nosave&t=day&out&at=home|village|forest` and `&trees=old` load without errors; new trees visible; walk into a tree (collides); gathering spots in the same places (compare `GAME` spot list hash old vs new).
- [ ] `npm run test:unit`, `npm run lint`, `npm run build` (startup chunk size). Commit `World: house-style trees by region (?trees=old for the old ones)`.

### Task 6: Guard, measure, tune, document
**Files:** Modify `tools/veg-check.mjs` (exclude tree keys), `src/world/treeLayer.js` (tuned values), `ART_DIRECTION.md`, `tests/perf/budget.json` only with owner approval
- [ ] Layout guard: stable non-tree, non-plant meshes on main (two runs) all unchanged with `?trees=old` and with new trees.
- [ ] Perf: `node tests/perf/budget.mjs` on main baseline vs branch; record tree draw calls (main vs branch) and all views.
- [ ] Tune (puff level, kinds folded, `minCluster`/coarse clusters, counts) until within caps and tree draws ≤ main's; if not reachable, stop and report numbers.
- [ ] Screenshots old vs new: home, village, forest, meadow, harbour, peak, orbit. Update ART_DIRECTION (trees section). Commit and push.
