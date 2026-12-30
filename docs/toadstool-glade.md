# Toadstool glade

The lawn just below the forest station (area C). KT picked it on 27 December 2026, then the "Full" layout, the mint glow, six recipes
and the lilac bonnet as the toadstool she forages. The [heather rocks](heather-rocks.md) are area B.

| What | Where |
| --- | --- |
| Layout: ring, clumps, logs, stumps, trees, blockers | [gladeLayout.js](../src/world/gladeLayout.js). `x` east and `y` north of the ring's middle, in world units. The app needs it at startup for the blockers, so keep it small |
| What she picks, flower drifts, ferns and grass | [gladeFlora.js](../src/world/gladeFlora.js), on its own seed. Never use the shared `rnd()` here |
| Scene and the glow at night | [ToadstoolGlade.jsx](../src/world/ToadstoolGlade.jsx), a lazy chunk |
| Toadstools, log, stump, shelf mushrooms, bonnets | [glade.js](../src/props/items/glade.js). Review with `/propstudio.html?id=toadRound` (`toadParasol`, `toadButton`, `toadBig`, `gladeLog`, `gladeStump`, `gladeShelf`, `gladeBonnet`) |
| Daily picking and the ring's brightness | [gladeWork.js](../src/world/gladeWork.js), pure |
| What she does there | [GladePlay.jsx](../src/world/GladePlay.jsx) |
| Hopping onto a seat, bouncing | [hop.js](../src/world/hop.js) (timing, pure) and [hopSeat.js](../src/world/hopSeat.js), shared with the [orchard's hay](orchard.md#the-hay) |
| Picking a clump, drawing those still there, and the ivory outline and glint on the nearest | `gather`, `Growing` and `findsAt` in [growing.jsx](../src/world/growing.jsx), shared with the heather rocks |
| Finds and recipes | [fieldSet.js](../src/collections/fieldSet.js) (area "Toadstool glade"), [islandPlan.json](../src/collections/islandPlan.json) |

Checks: `node --test tests/unit/toadstool-glade.test.mjs tests/unit/woodland-planting.test.mjs tests/unit/orchard.test.mjs tests/unit/field-plus.test.mjs`.

## The toadstools

The red, orange and cream ones are scenery. What she can pick is always **lilac**. KT asked on 27 December 2026 whether the new
toadstool looked different from the Woodland mushroom. A red cap with cream spots did not, so the find became a tall pointed bonnet.
Keep it that way: don't add lilac scenery, and don't make the red ones pickable.

- `KINDS` holds the four shapes. `tier` 1 is the one the glade uses: no gill folds and no skirt, which nobody sees from above.
- The ring has 13 and a gap to the south-southwest. The lawn inside stays empty so she can stand in it.
- The railway passes along the north side. Keep everything south of `y = 2.1`, and lower toward the east.

## Ground planting · 30 December 2026

The largest fern group curves behind the west log, with a smaller one at the east stump. Short grass frames the walk through the south-southwest opening. Leave the seats, bounce caps and lilac mushrooms visible from that walk. Daisies and cornflowers grow in uneven patches, with just a few buttercups toward the railway. Keep the long flower beds on the south side and let the north side open into grass.

The [planting](../src/world/gladeFlora.js) uses the existing 16 foliage plants and 45 flowers. Each flower bed has a separate seed. All 16 plants, including the flower bush at the edge, use the same size, turn and tint on both tiers. They stay outside the ordinary shrub thinning pass.

## What she does

- **Sit** on either mossy log. She hops up, sits facing the side she came from and kicks her heels.
- **Bounce** on either big toadstool: three bounces, each higher, while the cap sinks and springs back with a soft rustle. No sparkles or
  spores fly up (KT, 27 December 2026). Then she sits on top, and can bounce again or hop down. Any step during a bounce takes her down
  at the next landing.
- **Pick** six clumps of lilac bonnets and five clusters of shelf mushrooms, on the logs and stumps. Each gives one a day and disappears
  until the next morning.
- **Gather** fairy ring dust from inside the ring, once a night.

The save keeps `taken['glade-bonnet-<i>']`, `taken['glade-shelf-<i>']` and `taken['glade-dust']`, the day of the picking. There is no new
save field. The order of `BONNETS` and `SHELVES` is the clump's number, so add new ones at the end.

## The ring at night

Mint `#55dbbb`, beside the lilac bonnets (KT, 27 December 2026, who first picked honey and then changed it; rose was the third). The ring
dust, the toadstool lamp's sparks and the jar of fairy lights are the same mint. No lights: `ringShell` is one additive shell over the thirteen caps, gills and spots, with
a pool on the grass, a soft halo and 26 drifting specks. That is four draw calls, and none by day. It follows the same dusk curve as the
path lanterns (`eveningGlow`), and brightens when she steps inside.

## Finds and recipes

Lilac bonnet, shelf mushroom and fairy ring dust. Six recipes, KT's "Medium" set: grilled shelf mushrooms, forest mushroom pie, toadstool
stool, toadstool lamp, toadstool garland and a jar of fairy lights. Amounts are in the [recipe plan](recipe-plan.md).

## Budgets

The toadstools, logs and stumps are one body and one outline, culled with the flowers, the two big toadstools and the clumps as a group.
The clumps are two sets of instances. The seven small trees use the shared tree tiers and shadows.
