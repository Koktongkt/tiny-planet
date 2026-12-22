# Bee farm on open plot B: design

Status: approved by KT on 22 Dec 2026. Built in the order below; the living guide is `docs/bee-farm.md`.

## Intent
A small, busy place between her house and the Windy Meadow that gives her a reason to stop by every day, and that turns
the hard edge between lawn and tall grass into a walk: house, rose arch, flower sea, nest trees, open meadow.

## The look (KT's picks, 22 Dec 2026)
- Honey cottage with a jar shelf. Three classic painted hives: teal, gold, rose. Wild honey nests in eight trees:
  five persimmons (three with ladders), the blossom tree, and two trees of the grove that already stands there, so the
  farm is busier with only one more trunk (KT picked eight). Three persimmons stand in an even row
  along the main path, and none stands beside the arch.
  The bench faces the hives.
- Flower sea: the meadow's own six flowers growing from the short lawn, thickest at the hives, low in front of the hive
  doors and round the bench. No tall meadow grass on the farm, and no farm flowers out in the meadow.
- The lone bell tree stands alone: the six trees round it move behind the cottage.
- Rose arch with the bee sign and two lanterns. No entrance fences.
- At dusk: warm windows, lantern glass, soft pools on the grass, fireflies. Bees go in.

## What she does there
| Each day | How it works |
|---|---|
| Shake a tree | Each of the five persimmon trees gives three tries a day. Each try has a 1 in 4 chance of dropping one persimmon, which she picks up from the grass. (KT changed this from a sure two per tree, so fruit does not pile up.) |
| Collect honey | One hive fills each day, in turn. She takes 1 jar. Honey keeps: a hive she missed is still full later. While it rains the bees stay in and the hives wait. |
| Leave a jar | A jar left on the honey table becomes 3 coins the next morning. One jar at a time. |

- One new item, **honey**: a gift most villagers like and Kiko loves, and used in errands.
- One new recipe, **honey persimmon** (2 persimmons, 1 honey), cooked at her stove, with the Cozy effect.
- Picking up fruit and collecting honey cost the same energy as gathering. A shake is free. *Lucky* can add one extra persimmon.
- Nothing is lost by skipping a day.

## Living details
- Bees fly between hive doors, nests and flowers; they go in at dusk and in rain. They never sting or chase.
- A shaken tree sways and drops a few leaves. The crown keeps its fruit, so the tree always looks full.
- A soft hum near the hives by day, fading with distance and silent when the bees are in.
- She can sit on the bench.

## Not in this version
Climbing the ladders, taking honey from the wild nests, going inside the cottage, a beekeeper character, seasons (paused
in the game). The nests and ladders are scenery for now, placed so climbing can be added later.

## Would make it a failure
Flowers that hide the prompts or trap her; a farm that slows the walk from her house; anything else on the planet moving
when the farm is added; old saves breaking.

## Approaches
1. **Promote the draft into its own lazy module (recommended).** `src/beefarm/` owns its layout, props, flowers, life and
   daily work, with its own distance culling. Clean, and only loads near the farm. More files to move.
2. Fold it into the meadow. Fewer files, but the farm would draw whenever the meadow does and vanish when it does not,
   which already caused flowers to disappear at her gate.
3. Make it a full region. Adding to `REGIONS` changes the seeded tree layer, so trees would move across the planet.

## Build notes
- **Layout data** in `src/beefarm/layout.js`, centred on plot B. Keep the plot in `OPEN_PLOTS` so every seeded placement
  stays the same; give it a name and update the comment. Move the grove after generation, as the draft does. Nests in the grove follow those trees' real positions.
- **Props** in `src/props/items/beefarm.js`; the cottage style goes in `src/props/houses/styles.js`. Remove `src/draft/`,
  the `?orchard` switch and the unused hives and houses.
- **Flowers** reuse the meadow's plant shapes and shader from a shared factory, in their own mesh with simple crowns far away.
- **Solid things:** cottage, hives, trees, table, bench (`usable`) and arch posts go in the blocker list in the same
  change. Ladders share their tree's blocker. The trail and the arch opening stay clear.
- **Daily state** needs no new save fields. It uses the existing `taken` record (spot id to day):
  `farm-tree-<tree>-<try>`, `farm-fruit-<tree>-<try>`, `farm-hive-0..2`, and `farm-table`, which is removed when the coins are collected.
  A hive is ready when its latest fill day is after the day it was last taken.
- **Light:** no new lights. Glow follows the market lanterns' dusk curve.
- **Speed:** measured in the draft, about 0.4 million extra triangles near the cottage. Target: under 0.25 million and 35
  draw calls, through lighter far versions and culling, not by removing flowers up close. (Stage 1 measured 0.27 to 0.30 million and
  about 39 at the farm, and 0.07 million at her home.) The `home` view stays within
  its present cap. The startup chunk stays under 180 KB.

## Order of work
1. The place: layout, props, flowers, blockers, culling, glow. Check in play, on a phone size, and with the footprint audit.
2. Life: bees, hum, bench, tree sway.
3. Work: shaking, honey, table, item, recipe, gifts, errands, with unit tests for ready days, rain and old saves.

## Checks
Lint, unit tests, build, startup budget, quick smoke tests, footprint audit, `perf:budget` for home and village, the memory
`startup` and `regions` suites, and a real iPhone check by KT.

## Calls made here, for KT to change
The 1 in 4 chance and three tries; one jar a day; 3 coins a jar; the honey persimmon recipe; Kiko loves honey; nests and ladders as
scenery first; nobody lives in the cottage yet.
