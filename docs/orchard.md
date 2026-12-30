# Apple orchard

The lawn between the village houses and the meadow's wheat (area E). KT picked it on 27 December 2026, and the "Full" layout: seven
big and two young trees, six bales, the fence, baskets, crates, ladder and flower drifts. The big trees are KT's "Mix of
both" shapes, round and forked. Area B became the [heather rocks](heather-rocks.md). Area D stays bare until KT asks.

| What | Where |
| --- | --- |
| Layout: trees, bales, fence, baskets, blockers | [orchardLayout.js](../src/world/orchardLayout.js). `x` east and `y` north of `ORCHARD`, in world units. The app needs it at startup for the blockers, so keep it small |
| Flower drifts and grass | [orchardFlora.js](../src/world/orchardFlora.js), on its own seed. Never use the shared `rnd()` here |
| Scene | [AppleOrchard.jsx](../src/world/AppleOrchard.jsx), a lazy chunk |
| The three trees | [apple.js](../src/art/trees/apple.js): round, forked and young. Review with `/propstudio.html?id=treeApple` (`treeAppleFork`, `treeAppleYoung`) |
| Hay | [hay.js](../src/props/items/hay.js): `rolledBale` and the prop `hayBale`, shared by the whole planet |
| Fence, baskets, ladder | [orchard.js](../src/props/items/orchard.js): `railBay`, `appleBasket`, `appleCrate`, `pickLadder` |
| Rules and timing | [orchardWork.js](../src/world/orchardWork.js), pure |
| What she does there | [OrchardPlay.jsx](../src/world/OrchardPlay.jsx) and [shakeTrees.jsx](../src/world/shakeTrees.jsx), shared with the [bee farm](bee-farm.md) |
| Finds and recipes | [fieldSet.js](../src/collections/fieldSet.js) (area "Apple orchard"), [islandPlan.json](../src/collections/islandPlan.json) |

Checks: `node --test tests/unit/orchard.test.mjs tests/unit/orchard-planting.test.mjs tests/unit/trees-kit.test.mjs tests/unit/field-plus.test.mjs`.

## From the village fence to the meadow

The planting study keeps the existing trees, props, blockers and harvest positions. On the way in from the village, a
flowering shrub and short daisies and buttercups sit along the fence. The gap stays open and the flowers curve away
from the walk beneath the apples. Taller poppies and blue cornflowers pick up the line beyond the bales. Each of the
seven groups has its own seed and uses the shared [curved bed and colour transition](../src/world/planting.js).

The market clearance and the meadow's tall grass used to remove four of the eight hand-placed accents. Keep the
shrub and seven tufts on the short lawn between those boundaries. The bales already sit inside the field, so let the
meadow grass and the folded leaves under the flowers cover that side. Walk through the fence gap and along the
inside of the fence on desktop and touch, checking that the ladder, apple drops and hay prompts remain visible.

## Shaking the trees

Walk up to one of the seven big trees and press **Shake**. Each tree has two tries a day. Half of them drop an apple, and a golden
one falls every third or fourth day if she shakes everything. The apple lands beside her and hops into the satchel. The young,
staked trees are too small to shake.

- The save keeps `taken['apple-tree-<i>-<try>']`, the day of the shake. There is no new save field. The order of `APPLE_TREES` is the
  tree's number, so add new trees at the end.
- What a try gives is fixed for its day, tree and try. Coming back never rerolls it.
- No loose apples lie in the grass as decoration: they would read as fruit she can pick up.

## The hay

The whole planet has one hay bale: the rolled one the meadow already had, always at its own size (.33 across, .3 long). KT picked it over
the orchard's first design on 27 December 2026. Use `hayBale` in a scene that places props, or `rolledBale` to build a pile as
[countryside.js](../src/world/countryside.js) does, and don't model another. The hay bale seat uses it too. The rice farm's straw rice
bags (tawara) are a different thing and keep their own model.

Every bale in the orchard has two actions. **Climb** hops her up in a small arc. She turns in the air, sits facing the side she came from and
kicks her heels. **Hop down** or any step brings her back to where she stood. **Pull some hay** gives one bundle from each bale a day
(`taken['hay-<i>']`).

- Sitting uses the shared bench seat ([marketSeat.js](../src/world/marketSeat.js)). A seat with a `leave` function decides how
  she gets off, so she hops down instead of appearing on the ground.
- [hop.js](../src/world/hop.js) holds the timing and the height of the arc. [hopSeat.js](../src/world/hopSeat.js) moves her and holds her pose. The [toadstool glade](toadstool-glade.md) uses both.

## Finds and recipes

Apple, golden apple and meadow hay. Six recipes, KT's "Medium" set: apple juice, baked honey apple, apple pie, apple jam, golden apple
tart and a hay bale seat. Amounts are in the [recipe plan](recipe-plan.md).

## Budgets

The orchard is in the follow camera only near the west houses and the meadow's edge. Its trees use the shared tiers and shadows. The
bales, fence, baskets, crates and ladder are one body and one outline, culled with the flowers as a group. A fruit or bundle on its way
to the satchel builds its model when it falls and frees it when it is put away.
