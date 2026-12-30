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

Compare E and F against approved A through D at `f82ca925` using the same
daylight and framing. All groups reuse existing art. Keep the review separate
from the approved branch until the walks are signed off.

## G · Whole walking loop

Check both directions, time of day, seasonal cover, visibility, action reach,
device parity, memory and render limits. Keep the reserved plot open.

## Verification

Run `node --test tests/unit/{planting,market-planting,orchard-planting,bee-farm-planting,meadow-planting,keeper-planting,river-planting,lake-planting,birch-planting,woodland-planting,outlet-planting,coast-planting,veg-layer}.test.mjs`
in Bash. Check the [shared CI steps](ci-architecture.md) and run `npm run audit:footprints` against the
served game for layout changes. Record the exact review revision and any areas still awaiting device checks.
