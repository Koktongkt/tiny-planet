# Birch grove

The lawn between the museum and the camphor forest (lawn A). KT chose the "Full" version on 26 December 2026: nine
birches, six boulder groups and flower drifts. Lawn B became the [heather rocks](heather-rocks.md). Lawn D stays bare until KT asks.

| What | Where |
| --- | --- |
| Layout: trees, boulders, blockers | [birchGrove.js](../src/world/birchGrove.js). `x` east and `y` north of `GROVE`, in world units. The app needs it at startup for the blockers, so keep it small |
| Flower drifts, ferns and grass | [groveFlora.js](../src/world/groveFlora.js), on their own seeds. Never use the shared `rnd()` here |
| Scene | [BirchGrove.jsx](../src/world/BirchGrove.jsx), a lazy chunk |
| The three trees | [birch.js](../src/art/trees/birch.js): slim, cloudy and twin, mixed by KT's choice. Review with `/propstudio.html?id=treeBirch` (`treeBirchCloud`, `treeBirchTwin`) |
| Chopping: rules and timing | [birchWork.js](../src/world/birchWork.js), pure |
| Chopping: what you see and hear | [BirchChop.jsx](../src/world/BirchChop.jsx), her swing in [hatchet.js](../src/art/chibi/hatchet.js), the `chop` sound in [sfx.js](../src/audio/sfx.js) |
| Finds and recipes | [fieldSet.js](../src/collections/fieldSet.js) (area "Birch grove"), [fieldPlus.js](../src/collections/fieldPlus.js) (`grove`), [islandPlan.json](../src/collections/islandPlan.json) |

Checks: `node --test tests/unit/birch-grove.test.mjs tests/unit/trees-kit.test.mjs tests/unit/field-plus.test.mjs`.

## Chopping

Birch bark, logs and sap come only from chopping (KT). Walk up to a birch and press **Chop**. She steps in, swings
three times and lowers the axe. No tool has to be made first. A chop gives one log, two rolls of bark and one jar of sap,
and the tree then rests two days (`REST`). It stays standing with a pale notch where she cut.

- The save keeps `taken['birch-<i>']`, the day of the last chop. There is no new save field. The order of `BIRCHES` is
  the tree's number, so add new trees at the end.
- Everything is hers at the last stroke (`give()`); the pieces that drop and hop into the satchel are only the picture. Each piece plays its own
  collection sound as it goes in (KT, 28 December 2026).
- `CHOP.hits` drives her swing, the tree's shiver, the chips, the notch and the sound. Change the timing only there.
- Both hands stay on the handle (KT: "use two hands, and create a few angle swings"). Each stroke in `STROKES` is a
  drawn-back and a cutting pose of the axe in her root frame. `hatchetPost` pulls the handle within reach of both short
  arms, then reaches each hand onto it. Her body turns with the stroke. KT picked "A, mixed angles" on
  26 December 2026 (`SWINGS`: down from one shoulder, back from the other side, then a tall one from above) over side to
  side, flat, and all from above. `flat` stays in `STROKES` for reuse.
- `STAND` in BirchChop.jsx is her distance from the bark. After changing a cutting pose, film it from the side and check
  that the blade meets the notch in all strokes.
- The tree leans through its own instances ([leanTree.js](../src/world/leanTree.js)), shared with the bee farm's persimmons.

## Finds and recipes

In the grass: mushroom, moss, fallen branch, clover, feather, golden chanterelle after rain, birch catkins (spring) and a
blue eggshell (spring, every fifth day). The eggshell is for the museum's Seasons case and has no recipe.

Seven recipes, KT's "Medium" set: birch planks (the same wooden plank, from one log), birch paper, birch paper lantern,
birch syrup, syrup pancakes, catkin tea and a birch log stool. Birch syrup can replace honey syrup in berry cordial and
apricot cooler. Amounts are in the [recipe plan](recipe-plan.md).

## Budgets

The grove is in the follow camera only near the museum and the forest. Its trees use the shared tiers and shadows; the
boulders are one body and one outline; boulders and flowers are culled as a group. The chop allocates its pieces when it
starts and frees them when it ends.

## Museum to forest walk

Follow the main bank of daisies and the smaller patch opposite it from the edge of the museum lawn.
The corner by the fossil trench and the road stay clear. White fades into cornflower blue across the
grove, with the strongest blue under the eastern birches. Leave the sunny gap beyond the last white
trunk open. On the [walk to Heather Rocks](planting.md#open-ground-between-gathering-sites),
the blue flowers continue on the shoulders and thin out before the first lilac. On the south walk
ferns pick up again at the foot of the first camphors.

Each curved group in [groveFlora.js](../src/world/groveFlora.js) has its own seed. The flowers use
the meadow meshes and the low grass and ferns use the existing world batches. Check both pickup and
standing positions, and leave space for the chopping pose around all nine trunks. The wild grass
filter runs after generation so this clearing leaves the rest of the world in place.

Run `node --test tests/unit/birch-planting.test.mjs tests/unit/birch-grove.test.mjs`.
