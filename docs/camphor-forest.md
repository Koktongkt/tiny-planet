# Camphor Forest · extended woodland and sacred clearing

The first Keepers planted the camphor. The uphill road looks directly onto the trunk. The lower loop passes remnants of an earlier settlement and branches to the far roots. The gate has been removed for this review to keep the roots visible. The Peak still uses KeeperGate. The approved crown is unchanged.

## Land allocation

The painted oval in `src/world/forestGround.js` measures 10.4 × 8.4 in tangent-plane units, centred 0.5 west of the forest centre. This increases its area by 45% over the 8.6 × 7 draft. The soft paint edge and some tree crowns extend beyond the oval. At its closest the nominal boundary leaves 4.19 units to the reserved plot and 4.72 to the railway latitude. The siblings live on the eastern fringe. Ume faces the lower loop above the Rain Basin.

Leave the forage region at 0.30 radians. The original house centres in `SCATTER_HOUSES` seed world placement, including the gathering exclusions. Moving these changes tree and navigation layouts as far away as the harbour. Use `HOUSES` for current doors, roofs, chimneys, colliders and woodland clearance.

The lower path joins the road at fractions 223/500 and 268/500. Its centreline measures about 13.6 units over the ground, with another 2.94 on the spur. Both reuse the original sand material. The shelf is 0.58 above the reference sphere, with curvature compensated to a radius of 1.48 and a smooth transition to the hill outside.

## Tree and foundations

The ten groups in `src/world/forestLayout.js` set candidate east, north and scale values. Trees adjust around forage spots, roads and houses, keeping trunks at least 2.18 units from the giant. Replace the old camphors only after seeded placement in `src/App.jsx`. The new trees use the shared instanced tree layer, and the ferns use an independent seed.

The giant trunk and seven roots form one continuous mesh in `src/art/trees/elder.js`. The tree kit scales room units by 1.25. The lowest ring sinks into the shelf. Only the raised shoulders extend the original trunk blocker. The opening faces local +z. The folded paper and engraved wave disc come from `src/KeeperAssets.jsx`. The braided rope and seal remain visible from both approaches.

The old foundation now survives as two broken arcs around the roots. Raised blocks and their collisions share the same coordinates in `src/world/forestLayout.js`. In `src/world/forestRuins.js`, the Keeper stone helpers build the broken column, its base and weathered blocks. The approach stones are low enough to walk across. Preserve that open strip if a gate returns. The rear approach ends on grass.

## Settlement along the lower loop

A roadside post leads into a western house foundation. Two column bases frame its threshold, broken courses turn the corners and scattered paving suggests a floor. The bend leads to a southern court with a fallen shaft, then an eastern threshold near the cottages. Keep the buildings incomplete and the old road visible between them. The shared wave carving links the settlement to the Keepers. The role of the buildings is a visual interpretation.

Use the four approved fragments from `lookoutRuins` in their original materials and outlines. The fragment positions and wall courses in `forestLayout.js` feed both the rendered geometry and the shared blocker list. Paving under 0.05 stays walkable. Keep the higher stones clear of both paths and picking spots.

Slot 1 is retired. Keep its coordinate in `DIG_SITES` for deterministic scatter and old save keys. Region metadata and live interaction prompts use `ACTIVE_DIG_SITES` with the original IDs 0, 2, 3, 4 and 5. Never compact the old slots. The legacy world keeps its independent layout.

## Planting Stones and Rain Basin

The main landmark is the western planting relief (B). Its three tablets tell the story of the first Keepers planting the sacred tree. The southern Rain Basin (A) retains its full study scale and suggests how the community might have gathered water. The shallow pool and leaves are static. The eastern threshold stays open.

The visible geometry in `forestLandmarks.js` and the shared blockers use the same anchors in `forestLayout.js`. A row of overlapping circles follows the tablet base. Both sites share one body, one outline and one carving pass. Leave the approach to the giant clear.

## Phase 4 · Forest floor

Keep the woodland boundary. The Phase 6 site leaves 35 freestanding grove trees and a camphor rooted into the apothecary. The final grove feeds the independent understory seed in `vegLayer.js`. Check the trail, stone and timber clearances in `VegLayer.jsx` before adding a shrub. This uses the existing seasonal plants and touch detail levels. Forest dressing loads with the outdoor scenery. The legacy tree and world modes skip it.

The western bank, southern edge and eastern slope each have a fallen log. Edit the endpoints and radii in `forestLayout.js` so the wood and shared collision circles move together. Short branches, leaves, earth stains and seven fragments of paving stay walkable. Three roots follow the western house wall, the court and the eastern corner. Recheck their contact points in `forestFloor.js` whenever the masonry moves.

## Phase 5 · Light under the trees

`ForestFloor.jsx` batches the ground colours, leaf litter and wood. The feathered sun patches under the canopy follow the shared daylight and weather shadow strength. They fade out at night. The base of the sacred tree reuses Keeper mist and motes at the height of the level shelf. Keep the approach and rope visible in all three clock presets. There are no additional scene lights.

## Verification

Run `node --test tests/unit/forest-layout.test.mjs`, the footprint audit and the desktop footprint smoke test. Inspect `?enter&nosave&t=day&out&at=forest` and `?enter&nosave&t=day&view=zone&z=forest-giant`. Check the road, the former gate positions, paving, root tips and rear clearing. Compare day, dusk and night at the roots. Check the broken paving and fallen wood from the lower loop. Character routines are a separate pass.

## Phase 6 · The herbalist and the children

House 10 belongs to Granny Ume. House 9 belongs to Natsu and Momo. Both are exterior sets. Derive the approaches with `onHouse` and leave the doorway clear of props. The nighttime state hides a resident only after reaching home. There is no enterable room.

`npc/forestDays.js` assigns the homes after seeded walker creation, supplies timed stops and reserves meetings on the world clock. Ume follows the lower trail to gather herbs, brushes the basin, traces the planting relief and visits the giant. Momo explores with Natsu. The siblings still visit the market on odd days and keep their museum outing. Shared gestures require a nearby, stationary partner. Hoshino compares the basin with his notes every sixth day. Sota follows his regular loop to and from insect visits. Wet weather cancels outdoor meetings. One clear evening in five, Ume stays out briefly after dark.

`animation/herbalist.js` uses the approved Ume rig. Her left hand stays on the cane. The right arm reaches first, then the sprig and cup follow the solved hand. Keep the closed-eye face, scarf and shared walk. Momo uses his own acorn, bug and discovery gestures. Natsu watches his actual approach and reactions.

Run the forest day tests alongside the layout tests. Check the registered forest stops and routes in the footprint audit, including both door approaches. A spot can stand outside the round house blocker but still be inside the router's clearance box.

### Woodland apothecary

The approved direction is a timber workshop with no logo. House 10 sits at (0.70, −0.70) in the forest tangent plane and faces (1.12, −1.92). This gives the workshop direct access to the lower walk and leaves the uphill route to the sacred camphor open. Keep house 9 at its eastern road location. The final approach uses the worn-ground pass in `App.jsx`.

The `woodlandApothecary` recipe in `src/world/apothecary.js` uses the grove's `buildCamphor` recipe. Extra branches run over the shingles and wrap around the right window. The projecting left workbench holds the copper still, receiver, mortar, remedies and drying herbs. The solid surfaces, ink and light meshes total 14,982 triangles in three draws in isolation. Keep the front edge of the foundation and the stair risers below the sloping ground. The moss banks and fern clumps sample the local ground height. Keep the central stair approach and the workbench stop clear when extending the planting. The exterior is static except for the existing chimney smoke.

The main wall, workshop, steps and camphor roots use the shared blocker list. The supplemental footprints are in `src/world/apothecarySite.js`. After world generation, move only gathering positions that overlap the cottage clearance. Preserve the original spot IDs, respawn records and seeded scatter. The measured layout moved five items. Recheck the kitchen stop, door and shared evening meeting after changing the footprint.

## Phase 7 · Medicinal garden and camphor canopy

KT approved House C and Garden D on 18 December 2026. Keep the pale plaster, timber frame, terracotta scalloped shingles, warm windows and rooted camphor. The front beds use rounded five-petal flowers, single lavender spikes and selective leaf outlines. Keep the rear planting simple to reserve detail for the entrance. Use one merged warm brown hull at .00425 for selected details. The close garden uses 14,732 triangles in two draws. At 4.2 units it drops the hull and switches to 5,210 triangles in one draw. At 6.5 it uses 402 triangles in one draw. Run `node --test tests/unit/apothecary-budget.test.mjs` when changing either recipe. The garden uses the shared vegBush asset in low groups with a woodland palette. Keep the door, herb sorting stop and gift stop open. Check the approach from the lower loop as well as from the kitchen side.

Only the woodland camphors use the wider crown option. Their trunks, root collars, positions and blocker radii stay fixed. The shrine tree and rooftop tree retain their original recipes. The new plants use a separate seed after the existing vegetation passes. Short vines and shallow roots use the existing forest ground meshes. Check sightlines from both trails and the Planting Stones after changes.

### Forest floor

The two trails and the final grove supply the planting positions in `src/world/forestPockets.js`. Keep this pass independent of the world seed. The same positions feed the mossy pebbles, exposed earth and smaller groups of the shared fern asset. The stones are low, walkable surface details like the old paving. They share the existing timber and ink meshes. The earth uses the ground colour batch. Phones keep two ferns per group and desktop can show three.

Run `node --test tests/unit/forest-layout.test.mjs tests/unit/forest-days.test.mjs` and the live footprint audit. Inspect both sides of the lower trail and the uphill turn for exposed stone undersides and fern overlap. Keep the Rain Basin, the engraved faces of the Planting Stones, gathering spots and both house entrances clear.

## Resident refinement · approved option B

KT selected B with woodland green tiles and a warm red-brown door. House 9 uses the approved teal-flowerbox catalog design at the eastern forest road. The acorn-cottage style inherits its door, timber, scalloped roof pattern, windows and chimney. The taller front wall fits a bracketed rain canopy with no posts in the walk line. The two acorns flank the steps. The lazy village renderer places the house at 1.08 scale. Use a doorway-aligned box with half-width .46 and half-depth .415 and preserve the random sequence when skipping the old procedural roof moss. The original village style remains unchanged.

- On dry mornings Natsu checks the planter independently until phase 5.05. She has a separate viewing spot on the paving during Ume's carving story. Otherwise she follows Momo as before.
- Ume waters the right herb bed on her morning round and mixes a vial at the workbench during her day round. The cane stays in her left hand. On day 5 of each six-day cycle Hoshino visits between .38 and 1.03 radians for a remedy. His inscription and tea visits keep their original days.
- On day 1 of each three-day cycle the children meet Ume for early evening tea until 1.67 radians, before the gift window. The children have separate hand-held rice cakes. These are visual gestures with no inventory change.
- Rain overrides the forest meetings and children's market trip. The children return to separate places under their roof. Ume stays at the workshop. At night the original household return rules take over.

Check the children's destinations in the footprint audit, the full schedule in forest-days.test.mjs, and the props as the characters arrive, talk and walk away. For a live schedule check use the current day as well as the sun angle. A fixed lighting preset alone does not advance the saved day.

## Phase 8A · Woodland wildlife

The forest shares its rabbit and bird models and gestures with Windmill Meadow. Each species has two original sites and a northern resident with changing foraging grounds. The birds use a low bough with a 17-second tree window in each 22-second cycle. Approaching their feeding spot calls them back up. Rabbits graze, turn and hop between clear points, and now and then sit up tall, scratch, wash or doze and stretch (`HABITS` in `forestWildlife.js`). See [Rabbits](animals.md#rabbits--24-december-2026). Keep the meadow grass slots exclusive to the meadow.

The approved squirrel is B with the plume tail. Measure its full silhouette against both meadow animals. The rendered model has a separate acorn, expressive head, torso, feet and plume. A single visitor comes down in stages, scans twice, sniffs, picks up the nut and leaves. A close approach during descent turns it around on the bark. On the ground it pivots, bounds back and climbs. Give it 34–52 seconds of cover between visits at a site. `forestWildlife.js` chooses sites from the final camphor positions and registers the endpoints for the footprint audit. The shared routes and blockers determine which short foraging runs are clear.

`BUTTERFLY_SPAN` in `src/butterflies.js` sets open wingspan across the outdoor world. Two light butterflies use the garden beds outside Ume’s house in dry daylight. Their wings share one instanced draw. The meadow net retains its existing interaction distances.

## Phase 8B · Leaves and passing breezes

`forestAir.js` times a maximum of one new falling leaf in view at once. The shared wind clock carries a seven-second breeze across the woodland each 26 seconds. `forestWind` drives matching displacement for tree and plant surfaces and ink. Leave the normal shared weather wind running between gusts.

Check `node --test tests/unit/forest-life.test.mjs tests/unit/forest-squirrel.test.mjs`, both forest performance views and the footprint audit. Review a full feeding visit, interrupt the descent and feeding, and check perches on both sides of the trail.

In follow view near the forest, `PlantVisibility` in `src/App.jsx` uses `src/world/forestVisibility.js` to skip off-screen vegetation within each static batch, and other low instanced scenery such as path pebbles and railway sleepers. Trees outside the plant sets keep full batches for the shadow pass, and only those in the frame go through the colour pass: they are moved to the front of the batch, so anything that moves one tree finds it by where it stands (`leanTree.js`), never by a kept index. Preserve the shared instance order for all detail levels, colours and ink. Restore every instance when leaving the area or changing views. The detail distance uses the batch's physical bounding sphere, keeping the larger horizon allowance for occlusion checks. Recheck camera turns with `node --test tests/unit/forest-visibility.test.mjs`.

## Phase 8D · A quiet forest at night

Phase 8C was skipped. The apothecary warms its own window material after dusk. Other buildings keep the shared material. Four small colonies of turquoise mushrooms grow near timber and masonry. The garden and two woodland pockets share a firefly batch. The Keeper mist and motes keep their existing day cycle. A gold pulse picks out the seals and a cooler light follows the reliefs.

`world/forestNight.js` uses two instanced meshes and a fixed point buffer. No per-firefly light or shadow map is needed. Try the forest at night, walk from the workbench to the old basin and follow the trail uphill. The pale blue wave is reserved for selected clear nights.

## Phase 8E · Stops and the workbench

- Sit on the front left root or any of the three mossy logs. The standard seat controller restores the approach on standing. The root adds a wider camera, canopy gaze, a slow blink and an extra drifting leaf. Pip can settle beside the root while following.
- Trace the Planting Stones, look into the Rain Basin or crouch by the glowing caps after dark. These are repeatable observations with no reward or timer.
- Gather Moonleaf from the silver leaves, Lavender from the purple bank and Sunpetal from the white flowers. Each bed regrows at the normal daily reset. The permanent foliage remains as ground cover.
- Ume leaves a note at her outdoor bench on alternating days. The requested herb rotates. Reading the note is optional. Leaving one matching item records the delivery in the saved daily pickup map. Ume mixes it in a free work interval. A pending delivery survives a reload or sunrise and prevents another handoff until she finishes. No recipe or quest slot is needed.

## Phase 8F · Small encounters and visitors

The shared timer in `world/forestRhythm.js` picks at most one eligible encounter. A change of conditions ends it. Quiet time varies from 90 to 160 seconds. Ordinary animal behaviour continues. A seated player may attract a rabbit or see a squirrel watching from a tree. Near the herbs, remain still for a butterfly. Listen for an answering bird, or watch for a second squirrel at the acorn. Pip can track the escape.

After dark, watch for fireflies clustering at a flower, a moving light between the western stones and tree, a sequence across the three carvings, golden trails along the roots or a wave on the water. No timed prompt announces them.

Use `npc/forestDays.js` for itinerary changes. Natsu brushes off Momo after his beetle discovery and Sota shows him his find. Hoshino follows the study at the basin with a kneeling notebook visit to the relief. Hana visits the flowers and Ishi rests near the tree on separate rotations. Ume's lens, drying sprig and remedy vial use her existing hand solver. Their shared stops yield to weather, conversation and the regular market and lake visits.

## Phase 8G · Final checks

Leaving the grove ends the active encounter and releases the animal's target. The quiet interval resumes on return. Keep the encounter choices in a reusable array and clear it before each eligibility pass.

For a phone check, approach the root from the open lawn, sit, then move to stand. Check the camera returns to follow mode. Try both sides of the workbench, gather a herb and revisit after sunrise. At night check the basin, seal and garden from walking height. On a rainy day check that animal visits stop and Ume has shelter. Phase 8C stays out of this release.

### Camera visibility

Camphor batches filter trees against the camera with extra room for cast shadows. Keep instance transforms, colours and outlines in the same order when the camera turns. The nearest visible plant selects the batch detail tier.

KT approved the revised distance thresholds after the [day, night and zoom review](https://github.com/Koktongkt/tiny-planet/pull/309) on 30 December 2026. In desktop follow view inside Camphor, a close plant can keep its own detail without forcing it onto distant neighbours. Group compatible distant plants from the same planting into one medium draw. Small plants use the ground threshold (0.78 × `LOD_D`). In close batches keep larger plants (padded radius above 0.25 world units) at full detail to `LOD_D` to protect the bush outlines and ivy while zooming in. Groups already at medium detail stay there.

Keep tree bodies and shadow casters in their original draw, with close trees first so only their colour pass gets an ink hull within `LOD_D`. Mobile, orbit and the farthest tier keep their batch selection. Compare a zoom, turn and walk through the grove, then leave it to check that no plants are lost or duplicated. Run `node --test tests/unit/forest-visibility.test.mjs` and both Forest render budgets.

The grove no longer pushes the follow camera up (19 December 2026). Before, every crown was a camera blocker, so inside the forest the camera rose to between 40° and 86° and looked almost straight down. Now trees, the apothecary with its rooted camphors and the giant with its rope, streamers and seals dither out between the camera and her (`src/world/cameraFade.js`, see [the follow camera](world-asset-framework.md#the-follow-camera)). The camera holds its normal angle of about 31–37°. The apothecary's invisible camera box was removed, and its walking blockers are unchanged. The children's acorn cottage is an ordinary house and still tips the camera over its roof.

## Denser forest · approved option C (19 December 2026)

KT reviewed a three-step ladder (A understory, B plus saplings, edge trees and canopy fillers, C plus vines and ivy) and chose C, with fewer vines and without losing the look. It is now the default forest. Each layer uses its own seed and runs after the approved passes.

- **Understory** (`denseUnderstory`, seed 20261219): about 600 eye-level clumps of existing plants (bushes, ferns, tall grass), drawn by the vegetation layer (`vegLayer.js`, `env.dense`), plus a deeper moss floor tint (`zones.jsx`).
- **Trees** (`denseTrees`, seed 20261220): 13 narrow-crown camphor saplings and 17 edge camphors just outside the painted oval (more than 4.2 units from the railway). The edge trees join the grove's own camphor set, and the saplings get their own culled set. Every new trunk is a `tree` blocker (`App.jsx`, `DENSE_TREES`).
- **Canopy fillers** (`canopyFillers`, seed 20261221): 22 crown-only camphor puffs above the walks.
- **Climbers** (`dressing`, seed 20261222; meshes in `src/art/trees/climbers.js`): trunk ivy and hanging vines on about 60% of the camphors each. Redrawn on 23 December 2026: see [Rooted ivy, vines and climbing trees](#rooted-ivy-vines-and-climbing-trees--23-december-2026).
- Placement lives in `src/world/forestDensity.js`. `src/world/ForestDensity.jsx` loads lazily once the forest is near (`Cull d=17`).

### Planting the forest edge and lower walk · 30 December 2026

[forestBeds.js](../src/world/forestBeds.js) bends the understory around the standing camphors. Two unequal groups extend beyond the west edge, with a patch of low grass between them. The fuller bushes stay against timber and in shaded hollows. Follow the lower walk past the Planting Stones to see the plants drop in height toward the light. Ume’s lavender stays at the door and low fern groups pick up again in the moss on either side of the Rain Basin.

The vegetation layer takes its plant types and order from `denseUnderstory` so shrub thinning still reaches the same plants in the north wood. Give larger plants the centre of each curve and let shorter leaves trail off at the tips. The curved beds share the original checks for paths, stops, ruins and gathering spots. They also check the north walk, saplings, registered blockers, log mushrooms and Ume’s herb beds. Trees, climbing routes and seats stay in place. The wildlife system reads the new cover and picks open grazing stops around the same homes.

The fourth plain shrub and ninth flowering shrub start the gaps in the approved beds. Repeat every tenth shrub within each group. Count the original slots for the surrounding wild layer too, so adding detail on one device cannot change which north wood shrubs survive. Both tiers consume the same variant draw before choosing a camphor plant’s size, turn and tint. On touch, start the north wood at its old offset of three draws per camphor stem. Check both transitions with `tests/unit/woodland-planting.test.mjs`.

Run `node --test tests/unit/woodland-planting.test.mjs tests/unit/forest-density.test.mjs` when adjusting the beds.

### How C was made lighter

- Three distance tiers, with fewer and bigger leaves further away. The 12-triangle lens (`LEAF`) now serves only the bee farm.
- Climber, filler and sapling batches use foliage culling inside the grove (`foliage`, `forestVisibility.js`), and only the filler crowns cast shadows.
- Leaves take the evergreen season patch through `leafMask`, sway with the shared wind (stronger lower on a vine, via `hang`) and dither out with the camera fade.

### Numbers

- Walking views at 2× DPR: 290–360 draw calls and 1.35–1.77M triangles (study C was 2.1–3.0M; the forest before this change was 1.10–1.43M). Two views are slightly over the 1.67M cap, but the budget view passes.
- `npm run perf:budget`: desktop.forest 356 calls / 1,457k triangles (cap 500 / 1,670k), mobile.forest 199 / 633k (cap 350 / 1,000k). The startup chunk is 156.5 KB gz.
- Footprint audit: no live hits and no pushes over 0.03. Only the known usable spots are used.
- Tests: `tests/unit/forest-density.test.mjs` checks seeds, clearances, the vine and ivy shares and the per-tier triangle budgets.

If it ever needs to be lighter, trim the understory ferns first, then the vines' share.

## The north wood · approved step 3 with both flanks (21 December 2026)

KT reviewed a three-step ladder for growing the forest up the north lawn (3, 6 or 9 units past the oval) and chose
step 3, to the foot of Keepers' Peak. KT also asked for the two flanks to be covered: the west side around the main
road, and the east side around the children's cottage. The expansion holds camphors only, has the forest's own
dressing, and has new paths. For the paths, KT chose option B (a shrine lane and a west loop) plus a matching east
loop behind the Hidden Court. Everything lives in `src/world/northWood.js`. `?northwood=0` turns it off for
before-and-after checks.

### Ground

- The ground is three shapes on the forest's tangent plane. The step 3 lobe is centred 1.2 units west of the forest
  centre, 7.25 units wide each side and 11.2 deep from north 2. The west flank is 1.8 × 2.8 around (−6.6, 2.2). The
  east flank is 1.5 × 2.3 around (5.4, 1.6). `northEdge` paints the deep moss floor (`zones.jsx`). `inNorthGround`
  is the part outside today's oval, where the new layers grow.
- The east flank wraps the children's cottage, front lawn included. KT was shown the cottage hidden from the
  road and said "fill it" (21 December 2026). Only the door-to-road walk (0.7 for trunks) and the usual 1.05 house
  clearance stay open.
- The wood reaches about 13 units from the forest centre, past where `forestPoint` is defined. `northWood.js` maps
  its coordinates by surface distance (`at`, `uvOf`).
- Camphor only. After the seeded world scatter, `App.jsx` drops every other wild tree on the new ground or within
  0.6 of a new path. No `rnd()` call changes. The ferns that `edgeveg.jsx` and `vegLayer.js` grow at old trunk feet
  stay, because filtering their input would shift their seeded sequences. They read as undergrowth.

### Paths

- **Shrine lane.** It leaves the road north of the sacred camphor and passes between the two old trunks at the
  forest's north edge (about 0.13 units each side of the sand). It climbs the glade on the sightline from the giant
  to the shrine gate and ends in a small clearing under the shrine court's back wall. It can't meet the Keeper
  steps, which climb from the cliff side.
- **West loop.** It leaves the lane at the knot (−2.05, 5.4), swings through the west half past a fallen log, and
  rejoins the road outside the west edge ring.
- **East loop.** It leaves the same knot and runs behind the Hidden Court, just outside the lookout's own grove. It
  passes a second log and comes out on the road across from the children's door.
- All three are drawn with the trail sand in the same merged ribbon (`riverProps.jsx`), with the ends tucked under
  the road and the lane. `nearNorthWalk` keeps everything off them. Trunks stay 0.62 away (saplings 0.5), plants
  0.24 to 0.33, and stones 0.53. The lawn tufts, edge plants and every vegetation set are filtered off the paths
  after generation.

### Trees and dressing (own seeds 20261230–20261240, after every approved pass)

- Camphors and saplings (`northTrees`): big trunks at least 0.88 apart and 0.75 from any older trunk. They keep 2.18
  from the giant and 1.05 from houses, leave the children's door-to-road walk open, and stay off the lookout grove,
  the Keeper steps, steep ground (slope over 0.33), the paths and the road. The open glade keeps trunks 1.35 from
  the giant-to-shrine line. The big trees join the grove's camphor set. Every trunk is a `tree` blocker.
- Ivy and vines follow `dressing`, appended after the forest's trees so the old picks are unchanged. Canopy fillers
  come in a second pass (`northFillers`) that never moves an existing filler.
- Undergrowth: eye-level clumps on a 0.43 grid (the forest's grid is 0.36). The open ground clears less, so this
  matches the forest's 8 clumps per square unit. Also fern fans at each stone, and low arcs of plants at each
  trunk's foot. All of it goes in through the dense list.
- Floor (`forestFloor.js`): litter, sun flecks, soil patches, root tips, mossy stones and two fallen logs, appended to
  the forest's own batches. `tests/unit/north-wood.test.mjs` checks that today's geometry is an unchanged prefix.
- The logs (west (−4.05, 7.75)–(−4.8, 7.9), east (2.2, 6.3)–(2.95, 6.08)) are solid and sittable, like the three
  forest logs. A glowing mushroom colony sits at the outer end of each log and joins "Admire the glowing mushrooms".
  Two firefly pockets light the shrine clearing and the knot.
- Wildlife adds a rabbit (west) and a bird (east) host, and two squirrel trees, after the forest's own. Near the new
  wood the falling leaves come from its trees and the breeze crosses it. The forest's floor, night and wildlife
  layers wake near either wood. `Cull` and the follow-view foliage culling now also count the north wood's centre.

### Checks and numbers (21 December 2026)

- `node --test tests/unit/north-wood.test.mjs` checks the seeds, the clearances and both flanks. It also checks that
  the approved floor geometry is an unchanged prefix of each batch and that today's canopy fillers stay put.
  `forest-evening.test.mjs` now expects six seats and six mushroom colonies.
- Footprint audit: no live hits and no pushes over 0.03. Only the known usable seats are used.
- `npm run perf:budget` against the same build with `?northwood=0`. desktop.forest went from 328 calls / 1,252k
  triangles to 362 / 1,670k, exactly the 1,670k cap. mobile.forest is unchanged at 205 / 655k. desktop.village and
  mobile.village fail with or without the wood (2,616k and 1,854k): an existing issue. Walking views inside the new
  wood, 24-frame medians at 1× DPR: lane gate 2.0M, knot 2.3M, loops 2.8–2.9M, shrine clearing 4.1M, flanks
  4.5–4.8M. With the wood off, the same spots measure 0.9–3.7M; from its edges you see across both woods.
- The startup chunk is 171.4 KB gz. The trees and logs must exist at startup because they are solid. Everything else
  computes in the lazy forest layers.
- Memory (`perf:memory --suite startup`, iPhone 13 emulation): scene geometry is 261.6 MiB. The baseline build is
  259.0, so the wood adds 2.6 MiB after the soil and sun decals were indexed (`indexPaintedBatch`, which saves
  0.66 MiB with the same pixels). Gameplay heap is 489 of 500 MiB. KT raised the scene limit from 260 to 265 MiB for
  the wood (21 December 2026, `tests/perf/memory-budget.json`). The desktop forest view sits exactly at its
  1,670k triangle cap with no headroom: trim before adding more here.
- Heap in the same suite varies a lot between runs on SwiftShader. `main` before the wood: gameplay 462–497 MiB and
  startup 340–381 MiB, all passing. With the wood (after merging `main`): gameplay 469–517 and startup 294–450, and
  3 of 8 runs went over a 400/500 limit. The north wood's startup placement allocates about 4 MiB of short-lived
  garbage in 17 ms. Its floor, plants and stones build in the lazy forest layers. Watch this check in CI. Its
  scratch allocations and the lazy layers' build timing are the first places to trim.
- Not tested yet: real iPhone (Safari and the Home Screen app), the `journey`, `regions` and `lifecycle` memory
  suites, villager routines that use the new paths at the time of that review, and a full rain day in the new wood.

## Rooted ivy, vines and climbing trees · 23 December 2026

KT chose each of these from side-by-side pictures. The design is in
[the spec](superpowers/specs/2026-12-23-forest-meadow-life-design.md).

- **Ivy** (`src/art/trees/ivy.js`, seed 5101): fullness B, joined to the tree with step 2. Woody stems climb from the
  roots, leaves lie on the bark in the crown's own greens, moss fades out into the bark's colour, and a few leaves creep
  over the ground. A thin ink leaf sits under each leaf.
- **Vines** (`src/art/trees/vines.js`, seed 5102): the light look, version 1. Each leaf is one thin blade. The climber
  shader inks it just inside its own edge from `rim`, the distance to that edge.
- Neither draws an outline hull. A close tree went from 5,484 triangles to about 4,930.
- `src/art/trees/bark.js` samples the real camphor. Ivy grows on it, and monkeys climb it through `trunkTable`.
- **Climbing trees** (`src/world/climbTrees.js`, `src/art/trees/boughs.js`; KT chose the whole-forest size with groups of
  two, three and four on 24 December 2026). `chooseClimbTrees` picks from the camphors after every approved pass, so no
  tree moves: 37 of 106 big ones, as two fours, two threes, seven pairs and nine single trees. About 94% of the paths in
  the wood have one within 2 units.
  - Neighbours in a group stand 1.36 to 1.95 apart with clear air between, no path under a bough and no other animal's
    tree. A tree in the middle has a bough for each neighbour, at least 72 degrees apart. Groups keep .6 clear of each
    other, and fill in spread out, fours first. `SIZES` holds the most of each.
  - Each link shares a swinging vine. Most trees also have a higher bough, where there is room for it.
  - A single tree has a lower and a higher bough and no vine. It gives way if a monkey needs it as its refuge trunk.
  - All boughs are instances of two shapes. The lower one stretches to its neighbour in the shader exactly as
    `boughCurve` stretches the monkeys' path. `see` leaves out those
    beyond the planet's edge or behind the camera.
- A bough's root never moves. Its tip gives .013 at most (`dip`, `give`).
- **Songbirds share the boughs** (`src/world/forestBirds.js`; KT, 24 December 2026). They have no branches of their own.
  Each keeps to its parts of the wood by day and takes any free bough there, one bird to a bough (`register.guests`).
  - The moment a monkey claims that bough, its vine or its trunk (`register.busy`), the bird calls and flies to another
    free bough, up to 6.5 units away. If there is none it sits on top of the leaves, wings folded, until one is free. A bird on its way turns off too. Monkeys never start on a bough
    with a bird, and may otherwise go anywhere.
  - Every so often a bird comes down to the verge of a footpath, clear of bushes, stones, flower beds and gardens, to hop about and peck for
    food. It goes up
    again after ten seconds or so, or at once if she, a monkey or a rabbit comes close. Rain and evening keep it in the tree.
  - In a duet the two sit side by side on the bough, and leave together if a monkey wants it.
  - The trees the birds had before stay out of the climbing layout, so the layout did not move.

## The monkeys · 23 December 2026

Six capuchins and Silver live in the wood on one agile body. KT approved the tree movement, the ground movement, the
walk and dash, a mix of calm and lively speeds, and the same body for Silver.

| File | What it owns |
| --- | --- |
| `forestMonkey.js` | The approved faces, coats and tails. World template, private pivots |
| `monkeyRig.js` | One pose in planet space: elbows and knees, planted hands and feet, sprung tail, expression |
| `monkeyMoves.js` | Gait, leap, crouch, underswing, vine, bark, tail-hang, roll. Poses only |
| `monkeyActs.js` | Every action, day list and tempo. The same action works on the ground and on a bough |
| `monkeyCanopy.js` | A monkey's plan in the trees: perch, wander, cross, chase, change level, come down |
| `climbTrees.js` | Lanes, vines and the register of who holds which stretch of bough, trunk or vine |
| `monkeyFamily.js` | Who is about, ground life, weather, greetings, Pip and the staged events |

- **Time.** About three quarters of a dry day is spent in the trees. Silver, on the usual days (4 modulo 7), climbs less.
- **Minds.** Each monkey has its own seed, tastes (`TASTE`), day list and spells. Ids 0 to 3 keep their temperaments.
  5 is the daredevil and 6 the dawdler. Silver stays 4, which the save ledger relies on.
- **Speeds** (`tempo`, `pace`): everyday actions at .55 of the first draft, play and travel in the trees at .75, Silver
  slower again, and a few per cent of difference between monkeys.
- **Nobody sinks into a tree.** Boughs start their perches clear of the trunk (`sit`, `stand`, `hang`), climbers keep
  `CLEAR` from the bark, passes between bough and bark bow outward, and heads on the ground are kept off trunks.
  `tests/unit/monkey-mind.test.mjs` measures heads and bodies against the real trunks over simulated days.
- **Nobody meets head on.** Claim a stretch before moving on to it, and one monkey at a time on a trunk or a vine.
- **Crossing between trees** is allowed only along a link, by the vine or in one leap beside it. This replaces the
  earlier rule against tree-to-tree movement.
- **Journeys.** In a three or a four, a monkey now and then travels to the far end (`tour`): over the vine, round the
  middle trunk to its other bough, and on. It waits for a neighbour in the way, then gives up.
- **Where they live.** Ground routines stay on the northern paths (`own`). One or two of the troop are also at home in
  each group of trees, different ones each period and day (`lives`), on both sides of the road. They forage round those
  trees (`grounds`) and take a new group next time when one is near.
- **Rain, night, leaving and a new day** hide the troop and free every claim, as before. Drizzle still leaves one
  capuchin asleep at the foot of its own refuge trunk, and an evening troop sleeps where it is.
- **Startled** monkeys run up the nearest climbing tree, or their own refuge trunk. Silver still climbs away among the
  leaves after watching her.
- **Greetings.** A wave works on the ground and from below a bough. Holding up a persimmon under a bough brings down a
  monkey that knows her, or a bold one. Only accepted fruit is spent.
- **Staged events** (`forestSocial.js`) choose from monkeys on the ground. All of them still run.

- **Cost.** A capuchin is 32k triangles close up and 10k beyond 1.5 units (`far()` swaps in the same parts with fewer
  segments). Counted
  at the same moment, all the boughs and the wider troop add about 30k to the forest view. In the container,
  `perf:budget` reads `desktop.forest` at one of two levels, about 1,550k to 1,580k or about 1,790k to 1,860k (cap
  1,670k), on builds before and after this change alike. Compare builds side by side and more than once.

Review `/monkeytrail.html` for the live planner on a chain of trees (`?trees=2` to `4`), and `/monkeystudio.html` for every action on both
coats (`?act=eat` holds one). Run `node --test tests/unit/monkey*.test.mjs tests/unit/climb-trees.test.mjs
tests/unit/forest*.test.mjs tests/unit/north-days.test.mjs`. In a no-save game check prompts, Pip, a change to rain and a
return visit.

## Northern paths and independent sightings · phases 1–3

The seeded layout stays unchanged. The three curves in `northWood.js` are the
source for travel and clearances. `northDays.js` samples a curve from its road
entrance to a visitor's stop. Local legs go through the ordinary villager router. Hana and Ishi follow the main road for long trips. A reply at the market gate cannot be extended by each new passerby.
Keep new outing destinations out of the tree generator's input. The plan audit
includes these points under Northern paths. With northwood=0 there are no outings.

- Each rabbit has its own open stops ([below](#where-the-rabbits-stop--24-december-2026)). The songbirds
  live on the climbing trees' boughs. Habitat changes use separate repeat lengths and
  wait until the visitor is out of sight. Three rabbits and three songbirds
  share the forest, including the old grove. The short seated encounter only
  invites a rabbit within 1.65 units.
- One squirrel model serves eight candidate trees. Each tree has an independent
  delay and cooldown. The optional guest is still reserved for brief encounters.
  The second butterfly rotates between five glades and the garden. The two
  northern firefly groups change location with the day. Both reuse existing
  batch capacity. Neither requires a new light or a save migration.
- The capuchins have separate starting points by period and day, on the ground or in their trees. See
  [The monkeys](#the-monkeys--23-december-2026).
- Dry afternoons use the six-day rotation below, with zero-based day indices.
  Existing forest events and workshop deliveries have priority. A booking
  gives the villager time to walk there, never a teleport or guaranteed sighting.

| Day modulo 6 | Possible visits |
| --- | --- |
| 0 | Momo and Natsu use separate stops on the east loop, then investigate the log. |
| 1 | Sota can leave the road to watch insects. Hoshino records the upper lane later. |
| 2 | Existing activities only. |
| 3 | Ume gathers on the west loop, then inspects the moss. |
| 4 | Hana visits the west approach. |
| 5 | Ishi sits quietly near the shrine clearing. |

Run `node --test tests/unit/north-days.test.mjs` for the calendar, alternate
habitats, flight, branch return and rain cleanup. The standard footprint sweep
samples daylight at 0.35 radians. Also check the new outings at 0.51 and 0.75
in a no-save game. Verify actual arrivals, including the siblings' separation,
because the ordinary sweep precedes their northern window.

### Where the rabbits stop · 24 December 2026

KT approved the before-and-after map. The rabbits' homes are at the feet of the big camphors, where the bushes grow, so
half their stops were inside a bush and they were in clear view from the paths about 27% of the time. Now it is about
72%, with no stop or walk inside a bush. The plants did not move.

- `VegLayer.jsx` reports the bushes, ferns and tall grass it has placed to [forestCover.js](../src/world/forestCover.js).
  They are not blockers, because people brush through them.
- `openPatch` picks up to six stops within about 2 units of a home: on open ground, off the paths, clear of bushes and
  blockers, and in sight of a path. It also finds which stops join by a clear straight leg. The rabbits only walk those
  legs, and they may cross a path but never stop on it.
- In rain they run along the same legs to `refuge`, the foot of a trunk.
- Each rabbit plans when she comes within 6 units, and again if the planting changes. A rabbit in sight walks to its new
  stops. It never jumps.

## Camphor Forest encounter review · milestones A–G

- [ForestFloor](../src/world/ForestFloor.jsx) owns one [timer](../src/world/forestRhythm.js)
  for the original grove and the northern paths. The first opportunity takes
  35–70 seconds of eligible time. A missed opportunity waits another 22–41
  seconds. Each roll leaves 75% empty, 15% local, 7% cross-species or social
  and 3% special. These are opportunities, not quotas. The same event cannot
  play twice in succession. Participants rest for four minutes from the start.
  Leaving cancels an encounter and pauses the quiet interval. Explicit waves,
  feeding, flight to safety and the calendar reunion are separate.
- [Encounter choices](../src/world/forestSocial.js) read the current actors.
  A capuchin may watch a rabbit, imitate foraging or carry a bird, while
  the others continue their walks. Rabbits dash within their own patches.
  The morning chorus uses the visiting reply bird. Social cues do not extend
  a villager's stay or take over Pip during a command. An observer can miss
  the whole encounter.
- Each capuchin remembers positive visits on separate days using the existing
  save ledger. The trickster recognises the player after two visits and the
  shy one after five. The others take three. Closer approaches still require
  a clear route. The silver visitor has no familiarity ladder. Only one
  scheduled Silver story or evening reunion can consume a day's visit.
- During drizzle birds stay up, rabbits make for cover and at most one
  capuchin rests by its trunk. Actual rain stops outings. When the weather
  clears a resting monkey can inspect a wet leaf and birds shake out their wings. The garden, root,
  pool and northern paths share the same night event budget. The golden
  leaf, drifting lights and butterfly trail use existing batches.
- [Timing and interruption tests](../tests/unit/forest-rhythm.test.mjs)
  include thirty simulated hours with actors continuously available.
  Run the forest render budgets on both devices, startup memory comparison,
  footprint audit and quick gameplay checks. Seasonal behaviour (5F) remains
  deferred. The encounter timer does not read the season.

### R1–R8 verification

Run `node --test tests/unit/forest*.test.mjs tests/unit/monkey*.test.mjs tests/unit/north-days.test.mjs`.
[Encounter tests](../tests/unit/forest-completion.test.mjs) stage individual opportunities
through the normal selector and interrupt them. Separate route tests use the
forest layout and the daily stops. A staged opportunity measures behaviour
and cleanup. Use the timing tests to check frequency.

| Area | What to check |
| --- | --- |
| R1 | The northern rabbit visits the eastern verge and shrine path on separate days. One capuchin occasionally explores a southern resting place. |
| R2 | Ume observes a squirrel, Momo imitates a capuchin under Natsu’s supervision, Sota studies insects or a rabbit, Hana attracts a butterfly, Hoshino sketches and Ishi watches a rabbit. Leaving clears the cue. |
| R3 | Four levels of familiarity affect approaches and replies. Pip follows two scent points with the usual movement controller. Commands take priority. |
| R4 | Dawn stretches, cloudy pauses, shelter, storm withdrawal, drying wings, evening returns and sleep depend on local conditions. |
| R5 | A chase uses clear ground. Bird replies, a rabbit visit, a falling acorn, butterfly contact and a gust use the same quiet interval. |
| R6 | One Silver can climb away, rest at the roots, receive grooming, sit with Pip, leave a pale leaf, meditate with Ishi or join the 35-day reunion. |
| R7 | Check the sequential carvings, mint light, root pulse, drifting lights and golden leaves with the event active and after cancellation. |
| R8 | Compare head holds, ear movement, paw contact and tail follow-through on both rigs. Run both forest budgets, the live footprint audit, mobile memory and quick browser tests. |
