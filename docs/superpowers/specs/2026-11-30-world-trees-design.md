# World trees in the house style (design)

## Intent
The world's trees look less detailed than the two puffy trees behind her cottage (`puffTree`,
`src/props/items/exterior.js`). The owner wants every tree in that style, and placed so it fits the world design:
each region gets the trees that belong there, instead of today's region-blind scatter.

## Decisions taken with the owner
- A family of house-style trees, one look per part of the world (owner: "proceed", then "implement your tree plan").
- Trees are re-placed by region, following the plan below.
- The village draw-call fix (small plant sets over-split into clusters, `desktop.village` 527 calls > 500) is **not** part
  of this work; it stays for later. This work must not add draw calls beyond the budget in Constraints.
- **Over budget:** tune first (coarser puffs; then fold sakura and chestnut into puffy-tree variants to cut kinds); if a view
  is still over, stop and bring measured numbers to the owner, who may revise `tests/perf/budget.json`.
- **Gathering spots stay where they are:** `placeSpots` (`game/spotLayout.js`, via `game/World.jsx layout()`) keeps receiving
  the colliders it gets today (old tree colliders), and new trees keep off the resulting spots. Saved respawn state, keyed by
  spot id, stays valid.
- **Trees appear on the first frame** if the startup chunk stays within `budget.json startup` (target 140 KB, fail 150 KB gz;
  main ~115 KB). If it does not fit, stop and bring the numbers to the owner.

## Today (replaced)
| Today | Where | Count | Becomes |
|---|---|---|---|
| Round trees: 6 faceted icosahedron lumps, painted light, no outline | `App.jsx` `TREES`, `scenery.js crownGeos` | ~60% of ~400 | house-style trees per region |
| Firs: three open cones | `App.jsx` `FIRS`, `firGeos` | ~40% of ~400 | rounded firs / pines where they belong |
| Camphors: 7 lumps each | `zones.jsx` `CAMPHORS`, `Camphors` | 34 | house-style camphors, **same positions** |
| Giant tree: lathe trunk + 18 lumps | `zones.jsx` `GiantTree` | 1 | house-style giant tree, **same position**, rope, streamers, torii kept |

Today's `TREES`/`FIRS` come from a noise field over the whole planet, 40% firs anywhere (by the sea too), filtered by
`busy` (houses, mills, zone props, path, river, the lake, harbour, cliff, terraces, the meadow centre, the mills, the
ruins, round the giant tree) and cleared from her yard.

## The tree family (house style)
Same language as `puffTree`: soft round puffs with a creamy top sheen, the warm toon ramp, the brown ink outline,
bark in the yard tree's warm browns, a trunk with root flares and branch arms. Built with the prop builder
(`src/props/kit.js`) as catalog props (tag `tree`), so each one can be reviewed beside her in the prop studio.

| Kind | Look | Season behaviour |
|---|---|---|
| Puffy tree | the yard tree (broccoli crown of ~14 puffs) | like today's round trees (`leaf`: spring sakura on some, autumn colours, bare-ish winter) |
| Sakura | puffy tree with a rounder, lighter crown | pink blossom every spring (all of them), green summer, autumn colours, bare-ish winter |
| Maple | a little taller, layered puffs | autumn red / orange |
| Chestnut | broad, dense puffs, deeper green | autumn gold-brown |
| Persimmon | small, open crown, orange fruit dotted on it | leaves turn in autumn; **fruit stays orange** (also in winter) |
| Rounded fir | three soft stacked tiers, deeper blue-green | evergreen (`ever`) |
| Pine (salt-bent) | a leaning trunk, two or three flat cloud puffs | evergreen (`ever`) |
| Camphor | broad, spreading puff crown on a thick rooted trunk, darker greens | evergreen (`ever`) |
| Giant tree | the camphor language at giant scale | evergreen (`ever`) |

## Where trees go (regional plan)
| Region | Trees |
|---|---|
| Peak, cliff | a few small, wind-bent rounded firs; the summit circle stays open |
| Forest + giant | camphors (today's 34 positions); maples and chestnuts mixed in; rounded firs on the edges; the clearing round the giant tree stays open |
| Village | a handful of garden trees: persimmons by houses, one sakura in the square; paths, doors and the square's open centre clear |
| Meadow + mills | open: lone puffy trees on hilltops and a short windbreak row on the windward side; mill field clear |
| Lake, ruins, museum | a few shore trees on dry ground |
| Terraces | trees on the upper rim only, never on the paddies |
| Harbour, coast | very sparse salt-bent pines; none on the beach or quays |
| Open plots | empty (reserved for later regions) |
| In-between lawns | small groves of 3–7 instead of an even scatter, leaving open views and landmarks |
| Her yard | unchanged (its own two puffy trees); wild trees stay out of it, as today |

Total wild trees about today's count (`TREES` + `FIRS`), so frame rate stays in check.

## Goals
- Every tree in the world is a house-style tree; none of today's tree meshes remain (except behind `?trees=old`).
- Trees follow the regional plan, with groves and open views.
- Seasons as in the table: sakura always blossom in spring; persimmon fruit never takes the season tint; bark never does.
- Colliders, camera occlusion and tree-foot ferns follow the new trees.

## Non-goals
- Harvesting fruit, chopping, climbing, or any new interaction with trees.
- Changing forage items or where they spawn: gathering spots stay exactly where they are (see Decisions).
- Moving houses, paths, the river, zone props, the camphors or the giant tree.

## Anti-goals
- Trees on paths, bridges, in water, in her yard, in houses, on the paddies, in the mill field or blocking doors.
- Any other layout moving because the shared `rnd` stream changed (same rule as the vegetation layer).
- A frame-rate regression past the budget below.
- Bark or fruit turning sakura pink or snowy-tinted like leaves.

## Constraints
- **Synchronous placement.** `COLLIDERS` (App.jsx module scope) and `zoneBusy` use tree positions at load, so the new
  wild-tree list must be built synchronously at module load (cheap: a few thousand tests), from its **own seeded RNG**.
  The old `TREES`/`FIRS` loop keeps running to keep the shared `rnd` stream identical, and its result is used only with
  `?trees=old`.
- **Draw calls.** `desktop.village` is already at 527 (cap 500) on main; trees must not add draw calls beyond today's tree
  draws in any view, measured with `tests/perf/budget.mjs` (record today's tree draws first). Levers: one mesh per tree kind
  (trunk, crown and fruit merged) with a per-vertex **leaf mask** so the season patch tints only leaves; the outline hull only
  on the close tier; small kinds clustered on the coarse 12-direction grid.
- **Triangles.** No view may exceed its current cap/override in `tests/perf/budget.json`. Light parts as the vegetation kit
  (`recipes.js` light spheres) with three tiers; a tree is far bigger than a plant, so the close tier may use finer puffs.
- **Seasons.** `src/art/season/patch.js` classifies by material key; tree materials need kinds (`leaf`, `ever`, and a sakura
  behaviour) and the leaf mask honoured by the season fragment (mask 0 = no season colour, no snow).
- Wind: crowns sway with the shared wind (as `foliage()` today); trunks barely move.
- Phones: one detail step coarser, outline on the close tier kept (as the plants).
- `?trees=old` shows today's trees for side-by-side review and as a fallback.

## Approaches
- **A. Restyle trees in place.** Keeps positions, colliders and camera; no regional fit. Rejected by the owner's ask to fit
  trees to the world design first.
- **B. Trees re-placed by region, house-style kit (chosen).** A tree layer like the vegetation layer, but synchronous and
  feeding colliders; camphors and the giant tree keep their positions.
- C. Fold trees into the vegetation layer. Rejected: that layer is lazy (after first frame), but colliders need trees at load.

## Design
- `src/art/trees/recipes.js`: the tree kinds as catalog props (builder parts; leaf parts flagged so `geos()` writes a leaf
  mask attribute; fruit and bark unmasked). `src/art/trees/kit.js`: `treeGeo(kind, tier, opts)` cached `{ body, outline }` in
  world units; `treeMaterial(kind)` (toon + crown wind + season kind); `treeOutline(kind)`.
- `src/world/treeLayer.js`: pure, synchronous placement (own seed; region table; groves; the plan's rules; filters passed in).
  Returns `{ wild: [{ n, kind, s, spin, ... }], byKind }`.
- `App.jsx`: builds the wild list at module scope; colliders, `isOcc` and the tree-foot ferns use it; draws each kind with
  `Instanced` (`geo`/`lo`/`lo2`, `hull`). `zones.jsx`: camphors and the giant tree drawn with the tree kit at their positions.
- `?trees=old` flag (like `?veg=old`).
- Review: prop studio per tree beside her; a tree lineup in `vegstudio.html` (or a sibling page); old vs new screenshots of
  home, village, forest, meadow, harbour, peak, orbit; layout guard (non-tree meshes unchanged).

## Left to the builder
- Exact counts per region, grove sizes, tree sizes and puff layouts (tuned by eye against `puffTree` and by the perf run).
- How sakura's all-pink spring is done (a new season kind, or the mask with a fixed hash).
- Whether the giant tree is one mesh or a few, as long as its rope, streamers and torii stay.
