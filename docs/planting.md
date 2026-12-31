# Planting the walks between places

Use this with the [world asset framework](world-asset-framework.md), [outdoor lighting](outdoor-lighting.md)
and [blocker rules](blocking-framework.md). Review a route at walking height from both ends.
For each boundary choose a plant that can continue across it, a change in height, and a clear view.
Place the tallest growth where it has shelter and let a patch end at a root, a stone, a fence or a damp hollow.
Reserve symmetry for tended places like the lantern gate. Let some stretches stay bare.

## A · Shared placement

1. Pick an anchor in the existing site's tangent coordinates. Use its own conversion to a unit normal.
   [drift](../src/world/planting.js) bends a group along a chord. The angle is in radians from local +x.
   Length and width are half extents in world units. Sample progress and crosswise offset in the range
   −1 to 1. The ends stay narrow. Vary the curves and gaps to fit the site.
2. Use [blendEdge](../src/world/planting.js) over an interval to shift height or species gradually.
   Give each bed its own stable seed or fixed positions. Choose coordinates before selecting detail.
   Keep the same anchors, scale and rotation across devices. Leave the world's shared random sequence alone.
3. Reuse the existing plant recipes, wind, season hooks and instanced batches. In
   [vegLayer.js](../src/world/vegLayer.js), the lane and orchard draw their variant choice on both devices,
   so a lower detail mesh never moves the next plant. Older layers keep their existing sequences.
   When a bed takes the place of wild lawn or verge scatter, mark the displaced items after generation.
   [VegLayer.jsx](../src/world/VegLayer.jsx) removes them after shrub thinning. Designed plants skip that
   count but still pass the final site clearances. This keeps distant gardens stable.
4. Measure what actually appears after the filters. Protect paths, entrances, action prompts,
   picking and standing positions, wildlife cover, fruit landings and day routes. A new solid needs
   a blocker. Preserve tree identities and never shift a save index to suit a planting.
5. Compare the same camera, daylight and approach in both directions. Include a touch pass, a winter
   view, an overhead check for repeating shapes, and a budget check before release. When an existing
   plant cannot give the needed silhouette, render a separate proposal for KT before introducing new art.

## B · Village, orchard, home and farm

- [Market](market-garden.md) to [orchard](orchard.md) to meadow. Keep the paired gate,
  break the repetition behind the cottages, then follow cream flowers past the fence to red and blue
  flowers at the bales. Leave the opening and the first view of the mill clear.
- [Cottage garden](../src/home/yard.js) to [village lane](../src/world/villageFlora.js).
  Wrap three flowering shrubs around the crop-side fence and repeat cream flowers twice beyond it.
  Keep short turf by Pip, the gate, the mailbox and the stepping stones.
- [Bee farm](bee-farm.md) to meadow. Let the two sweeps end at different distances.
  Keep real flower landings for each bee and room around the fruit and nectar.

## C · Meadow and the Keeper's paths

- On the [meadow](meadow.md), plant along hollows instead of covering the whole
  slope. Leave short grass by the Wind Compass, a gap on the way to the sails,
  and one uninterrupted skyline at Sunset Ridge. Use the existing grass samples
  to keep the field, mown paths, orchard and sheep's resting spots in place.
- Follow [the Keeper's approach](keeper-lookout.md) in both directions. Compare
  the stair plants with the tops of the drawn rocks. Let ferns cluster in shade
  at the Stone Window and spring. Use low pale flowers near the open lookout
  and keep the shrine silhouette clear.

## D · Water, rice terraces and the lake

- Each [paddy](../src/world/paddyVerge.js) has twelve edge plants. Seven follow the
  uphill curve, four hug a second bend and one sits beyond a gap. Keep the ends at
  different angles on successive levels. The 36 short tufts on the four crests use
  the same bank heights, with gaps for spillways, inspection stops and farm work.
- From the falls to the village bridge, [bank plants](../src/world/bankPlants.js)
  follow the two traced shores independently. Keep the wheel's working space
  clear in world coordinates. The mill and the bridge now share this planting.
  The upper banks and outlet use independent seeds for their turns, sizes and
  colours. Either reach can change without shifting the other.
- Keep the path side of the village bridge short. One group of cream flowers and
  grass sits behind the lantern. Keep authored pockets together when thinning
  stray plants and leave the sightline across the bridge open.
- Plant all nine [lake inlets](../src/world/lakePlanting.js) from the measured
  waterline. The four sheltered inlets have seed heads, three have low pale
  flowers and two stay stony. Land plants share the river's instances. Check the
  rendered ground height and the actual solid scenery inside the lake's general
  scatter exclusion. Keep the numbered pads, frog landings, two resting places,
  pier, fragments, museum and open channels clear. Retain the flowering shrubs
  between the reclining spot and the railway.

## E · Museum to woodland

- Let the museum lawn carry white flowers into the [birches](birch-grove.md).
  Gather blue flowers around the farther rocks. Keep the walk between them
  short and open, with small fans of fern beside the stones.
- At [Heather Rocks](heather-rocks.md) keep the lilac sweeps uneven, with a
  break between them and bluebells on the cooler side. Preserve every pick.
- At the [camphors](camphor-forest.md) soften the edge with two sweeps of
  shrubs around existing trunks and a low break between them. Keep the
  taller cover near logs. Use shorter fronds by Ume's garden and the Rain
  Basin. For thinning outside these beds, count the old shrub positions so a
  change here cannot bring back a bush elsewhere.
- Keep the southern opening at [Toadstool Glade](toadstool-glade.md) clear.
  Gather ground plants around the roots and leave the ring visible.

## F · Outlet, railway and coast

- On the lower [river](../src/world/bankPlants.js), follow the two banks
  separately. End the reeds first, then the tall grass and ferns. Keep the
  last stretch low and the trestle supports bare. Check both the authored
  groups and any wild shrubs still coming from the shared scatter.
- Vary the [rail verge](railway-phase2.md) with the adjacent lake, harbour,
  forest and meadow. Leave breaks at crossings, platforms and the fishing net.
- Put the first thrift on dry ground past the trestle. Group [harbour](harbour.md)
  shrubs at sheltered cottage corners and keep the working quay open. Echo
  the pink flowers at the lighthouse. Follow the [dune](sandy-coast.md)
  crests with broken patches of marram and keep the shell beaches bare.

## G · Whole walking loop

The approved planting through F is at `58211b4c`. Compare a change with this
baseline in both directions. Walk and jog from each approach to the main path
and back. Include the two bridges, village gate, the last apple tree, first
view of the windmill, the shaded approach to the Rain Basin and the opening
at the ring. Test the north trail and the railway crossings separately.

### Two bridges · lake to harbour

Carry the lake planting down to the footbridge. Reeds stop upstream. Ferns
gather around the wooden landing. Leave a break on the path side opposite
the flowering shrub and mossy stone on the far bend. At the railway the
last shrubs give way to short grass, exposed stone and the view under the
span. Pick up the dry verge again on the harbour side. Keep both crossings
and the sightline along the track clear.

Option B uses three shrubs on the path side and six across the bend, including
the original group of three. Append new plants after both existing banks to
preserve their scale and turn. Check from both landings and from the train.

### Whole-world checks

- Compare final plants after clearance and thinning. Match anchor, plant type,
  size, rotation and tint for the authored groups on desktop and touch. Wild
  turf, older trunk fronds and mesh detail retain their device-specific counts.
  The north wood keeps its existing transforms. Check the forest chapter in
  [Camphor Forest](camphor-forest.md) before changing the random draws.
- Compare near and far camera views. Repeat at noon, dusk, night and in rain.
  The game currently stays in summer. Use a private preview to exercise the
  other season weights, especially the view through winter flowers. Do not
  switch the live calendar just to inspect these materials.
- Keep plot A between forest and meadow open. Preserve the original low wild
  cover and clearance around the trees at the edge. Add no plant bed or ring
  around it. The bee farm occupies the other plot.
- Preserve pickup IDs, approaches, prompts, boat access, doors and wildlife
  shelter. Check standing positions against the actual solids and water even
  if a plant is decorative. Include the field calendar when checking forage.
- Run the full desktop and mobile render budgets against the served game.
  Report stability warnings separately from hard limits. Use the same build
  for the live footprint audit, quick smoke suite and startup memory check.

## Open ground between gathering sites

Option B uses the authored sizes (100%) across seven walks. The 31 groups add 209 plants on
both desktop and touch, compared with `5dd07d41`. On the walk from Birch Grove, the blue flowers
carry past the last trunks and thin out before the lilac. Keep the sunny opening wide enough to
see both heather beds and the route between them.

In [transitionBeds.js](../src/world/transitionBeds.js), each row
follows a bend on one side of the walk. Place the next bend at a different distance from the
path. Shorter tips and a clear middle keep the view through to the next landmark.

| Walk | What to look for |
| --- | --- |
| Birch Grove to Heather Rocks | Blue flowers fade to grass and lilac. The two shoulders frame the approach to the low rock. |
| Rocks to rice terraces and the north rise | Dry tufts and pale yellow flowers repeat the paddy banks. Ferns return under the trees above the hut. |
| Heather Rocks to the camphors | Let lilac and blue fade into fern around the firs. Leave the trail clear. |
| Birch Grove to the southern woods | Blue flowers reappear past the road. Keep the tallest leaves beside the trees and the middle of the lawn clear. |
| Orchard to bee farm | Cream and gold lead into taller grass beside the crossing. Leave breaks for Sota’s route and the sunflower approach. |
| Harbour to Toadstool Glade | Let grass turn to fern on the inland side. Keep the sand, driftwood, west approach and opening into the ring clear. |
| Woodland railway to meadow | Follow the two groups of trees inland of the railway. Keep plot A and the view to the sea open. |

These plants share the existing vegetation batches. The layout runs only when the layer is built.
The appearance seed comes after earlier beds, so older plants keep their transformations. Flowers
are decorative. Keep the sprigs, berries, daily white heather and both climbing approaches distinct.

## Verification

Run `node --test tests/unit/{planting,market-planting,orchard-planting,bee-farm-planting,meadow-planting,keeper-planting,river-planting,lake-planting,birch-planting,woodland-planting,outlet-planting,coast-planting,transition-beds,veg-layer}.test.mjs`
in Bash. Check the [shared CI steps](ci-architecture.md) and run `npm run audit:footprints` against the
served game for layout changes. Record the exact review revision and any areas still awaiting device checks.
