# Sandy coast

One thin edge of sand runs round the whole shore outside the harbour, and it widens into dunes with bent pines at three places: the
meadow station, the village shore and the forest shore. KT asked for one design for the long coast that is "not too much", and on
28 December 2026 picked "B: Three, far apart" (over one place and five), six recipes, and only bent pines round the village sand.

| What | Where |
| --- | --- |
| The dunes' shape, which the walking height reads at startup | [dunes.js](../src/world/dunes.js), plain numbers without imports |
| Where the sand lies, how wide, its colour | [sandyCoast.js](../src/world/sandyCoast.js), pure. `PLACES` holds the three wide stretches |
| Painting the sand and its bank | [groundGeo.js](../src/world/groundGeo.js) (finer mesh where the sand is wide) and the lip in [shoreKit.js](../src/world/shoreKit.js) |
| Pines, fences, heaps for castles, pails, shells, driftwood, what she picks | [coastFinds.js](../src/world/coastFinds.js). The app needs it at startup for the blockers |
| Beach grass, sea holly and thrift | [duneFlora.js](../src/world/duneFlora.js), own seed. Never use the shared `rnd()` here |
| Scene | [DuneCoast.jsx](../src/world/DuneCoast.jsx), a lazy chunk. Fences, toys and driftwood are part of the coast's own stretches ([coastLife.js](../src/world/coastLife.js)) |
| Daily picking and the sandcastle | [beachWork.js](../src/world/beachWork.js) (rules and timing, pure) and [BeachPlay.jsx](../src/world/BeachPlay.jsx) |
| Pieces | [dunes.js](../src/props/items/dunes.js) and the [bent pine](../src/art/trees/dunePine.js). Review with `/propstudio.html?id=treeDunePine` (`marram`, `marramTall`, `seaHolly`, `seaHollyTall`, `duneFence`, `sandHeap`, `sandcastle`, `beachPail`, `beachShell`, `sandDollar`) |
| Finds and recipes | [fieldSet.js](../src/collections/fieldSet.js) (area "Sandy coast"), [islandPlan.json](../src/collections/islandPlan.json) |

Checks: `node --test tests/unit/sandy-coast.test.mjs tests/unit/beach-play.test.mjs tests/unit/coast-life.test.mjs tests/unit/coast-planting.test.mjs`. After a change to
the layout also run `npm run audit:footprints`.

## The sand

- Between the three places the edge stays thin, about a third to half a unit. Two thirds of the coast is like that. Keep it so: the wide
  places only feel special because they are far apart.
- It fades out where the harbour begins, at both ends. The harbour keeps its own look.
- The dunes are low hills (.18 to .34 units) that she can walk over. A test checks the slopes and a way from the lawn to the water at
  each place. The sea itself is as it was: she still can't wade in there.
- Steps on the sand sound like sand ([ground.js](../src/audio/ground.js)).
- Lawn plants keep off the sand. The coast's own grass pockets sit on its inner edge and skip the three places.

## From the glade to the sand

Short turf under the bent pines carries the glade edge into the forest beach. At all three beaches, small groups of sea holly and pink thrift mark the inland side of the dunes. Each of the five ridges has a long sweep of marram and a shorter one, with shorter stems at their tips. Leave the broad sand below clear for play and collecting.

Edit the sweeps in [duneFlora.js](../src/world/duneFlora.js) and the short turf in [harbourFlora.js](../src/world/harbourFlora.js). Keep the harvestable tall plants in their existing order in [coastFinds.js](../src/world/coastFinds.js) so a saved pick still refers to the same plant.

## Trees along the sand

KT, 28 December 2026: only bent pines stand between the sea and the rails, from the forest shore past the meadow station to the village
sand. First the round trees by the village sand went, then the other 19 round trees and firs of that stretch, two of them by the green harbour house. `App.jsx` leaves out every
wild tree where `pineCoast` says so, after the seeded placing. The pines are in `dunePines` ([coastFinds.js](../src/world/coastFinds.js)),
fewer than the trees they replaced because their crowns spread wider. The trees behind the rails, in the glade and at the harbour stay.

## What she does there

- **Sandcastle**, at the station and village beaches. A heap of damp sand lies there every morning. **Build**: she kneels and pats it up
  in three goes, then the flag goes in. The night's tide takes it, so the next day she can build again. The pats, the castle's rise and
  her pose share `CASTLE` in `beachWork.js`.
- **Sea holly** and **beach grass**: six tall clumps each, two at each place, one sprig or sheaf each a day.
- **Sand dollar**: one washes up each day, never at the same spot two days running. Eight spots, two of them on the thin edge.
- Shells, clams, sea glass, driftwood and pinecones turn up on the sand too (`coast` in [fieldPlus.js](../src/collections/fieldPlus.js)).
  They follow the usual find rules.

The save keeps `taken['coast-holly-<i>']`, `taken['coast-grass-<i>']`, `taken['coast-dollar']` and `taken['coast-castle-<i>']`, the day it
happened. There is no new save field. The order of the lists in `BEACH_PICKS` is the clump's number, so add new ones at the end.

## Finds and recipes

Sea holly, beach grass and sand dollar. Six recipes, KT's "Medium" set: clam chowder, salted pine nuts, woven beach mat, sand dollar
mobile, sea holly wreath and sea glass lantern. All use things she already has too. Amounts are in the [recipe plan](recipe-plan.md).

## Budgets

The sand is painted on the ground, so it costs no draw call. Beach grass and sea holly are plant sets with three detail tiers and their own
cheap leaves: the shared kit leaf made one sea holly cost 22,000 triangles. Beach grass has no ink, because an outline round blades this
thin turns the tuft dark. The clumps she picks carry a `rim` for the outline that shows while she could pick them.
They lie all round the planet, so each stretch of beach is one group that draws only while she is near it.
