# Heather rocks

The lawn down from the rice farm's hut, beside the forest. KT picked area B on 27 December 2026, then the "Full" layout, stones stacked
by hand that she can climb (over round boulders and a leaning slab), mostly lilac heather, and six recipes.

| What | Where |
| --- | --- |
| Layout: stones, the way up, gorse, trees, blockers | [heatherLayout.js](../src/world/heatherLayout.js). `x` east and `y` north of the middle, in world units. The app needs it at startup for the blockers, so keep it small |
| Heather and bluebell drifts, what she picks, ferns and grass | [heatherFlora.js](../src/world/heatherFlora.js). Never use the shared `rnd()` here |
| Turning x and y into places, boxes for blockers, spots on a piece | [site.js](../src/world/site.js), shared by the [birch grove](birch-grove.md), the [orchard](orchard.md), the [glade](toadstool-glade.md) and this. Use it for the next small site |
| Scene | [HeatherRocks.jsx](../src/world/HeatherRocks.jsx), a lazy chunk |
| Stones, heather, bluebells, gorse, cloudberries | [heather.js](../src/props/items/heather.js). Review with `/propstudio.html?id=heathTor` (`heathStack`, `heathPebbles`, `heathHeather`, `heathSprigs`, `heathWhite`, `heathBluebell`, `heathGorse`, `cloudberryLeaves`, `cloudberries`) |
| Daily picking, and where the white heather flowers | [heatherWork.js](../src/world/heatherWork.js), pure |
| What she does there | [HeatherPlay.jsx](../src/world/HeatherPlay.jsx) |
| Hopping up from stone to stone | [hop.js](../src/world/hop.js) (timing, pure) and [hopSeat.js](../src/world/hopSeat.js), shared with the [orchard](orchard.md) and the [glade](toadstool-glade.md) |
| Picking a clump, drawing those still there, and the ivory outline and glint on the nearest | `gather`, `Growing` and `findsAt` in [growing.jsx](../src/world/growing.jsx), shared with the glade |
| Finds and recipes | [fieldSet.js](../src/collections/fieldSet.js) (area "Heather rocks"), [islandPlan.json](../src/collections/islandPlan.json) |

Checks: `node --test tests/unit/heather-rocks.test.mjs tests/unit/toadstool-glade.test.mjs tests/unit/orchard.test.mjs tests/unit/field-plus.test.mjs`.

## Where it stands

On the open lawn between the rice farm's hut and the birch grove, beside the forest. KT placed it in three rounds on 27 December 2026:

1. Its first spot was 2.2 units further south. KT found that too close to the birch grove.
2. The farm lawn, 2.4 units further north, was too close to the farm hut.
3. From three steps down the lawn KT picked "B: Two steps down". It has 1.8 units of open grass to the hut and 3.2 to the birches.

Keep the middle of both lawns open. The [transition planting](../src/world/transitionBeds.js) follows the sides
of the walks to the birches and the rice hut. `App.jsx` leaves out the wild trees within 2.3 units of the middle, so four small ones
made way. Keep the east side clear of the camphor roots.

## The climb

Both tall stacks can be climbed. **Climb** shows beside the lowest stone. She hops up three stones standing, one at a time, then onto the
top slab, and sits down on its edge facing the rice paddies. The camera rises with her and opens out to the lookout shot. **Hop down**, or any step,
takes her down the same stones.

- `CLIMB` holds each stone's place and the height of its top in the stack's own frame. A test measures the model against it, so change
  the two together. Keep each rise under .3 room units.
- A spot with `steps` is a tall one. Anything else that is too high for one hop can use the same thing.
- No sparkles, as in the glade.

## What she picks

- **Heather**: six tall clumps that stand over the drifts, one sprig each a day.
- **Cloudberries**: six low plants. The berries go and the leaves stay.
- **Lucky white heather**: five spots, and one of them flowers each day, never the same spot two days running. It is the only white
  heather here. Keep it that way, so white always means lucky.

The save keeps `taken['heath-sprig-<i>']`, `taken['heath-berry-<i>']` and `taken['heath-white']`, the day of the picking. There is no
new save field. The order of `SPRIGS`, `CLOUDBERRIES` and `WHITES` is the clump's number, so add new ones at the end.

## Finds and recipes

Heather, lucky white heather and cloudberry. Bilberries were dropped, because they looked like the skyberry. Six recipes, KT's "Medium"
set: cloudberry jam, heather tea, heather broom, cloudberry shortcake, heather wool blanket and framed lucky heather. Amounts are in the
[recipe plan](recipe-plan.md).

## Budgets

The forest view beside it is close to its limits, so this place stays light. Heather, bluebells, gorse and cloudberry leaves are plant sets
with three detail tiers ([vegetation kit](../src/art/vegetation/kit.js)), and phones start one tier down. Tiers 0 and 1 both need an ink outline: a plant without one there stops phones drawing (a test checks it). The stones are one body and one
outline. Heather, gorse and cloudberries keep their colours all year. Bluebells fold away with the wildflowers.

## Next

Area D, the dunes and pines, became the [sandy coast](sandy-coast.md) on 28 December 2026, planned over the whole shore as KT asked.

## From the rice hut to the shade

Keep the open lawn between the hut and the two stacks. Start the short grass again by the upper
gorse and repeat it at the foot of the west stack. One long, broken sweep of lilac heather curves
around this stone. A shorter one sits below the southern stone. Leave a stretch of grass between
them and keep the face of the taller tor visible. The bluebells and ferns gather by the eastern
stone and the firs, where the heath meets the camphors.

Check the first step and the grass in front of it for both climbs. Allow room around every sprig,
cloudberry and possible daily white flower. Run
`node --test tests/unit/birch-planting.test.mjs tests/unit/heather-rocks.test.mjs tests/unit/transition-beds.test.mjs`.
