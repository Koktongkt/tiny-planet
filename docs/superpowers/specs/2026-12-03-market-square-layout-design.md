# Market square rework: layout design

Status: layout plan only. Nothing in the game changes yet. The interactive plan, with the map, key and
build order, is at https://claude.ai/artifact/XJNN4WKARnsHXEbNytdLUU. The picture below is the same map.

![Market square plan](2026-12-03-market-square-plan.png)

## Problem

Today's square (`VILLAGE`, region `village` at lat 0.35, lon 0.35) is the strip between her yard fence and the
river. It is about 1 world unit wide, and the main path crosses it on the way to the first bridge. The bench,
Kiko's two tables, Daikichi's stove, the chat spots and the laundry line all sit within 0.65 units of the
centre. The tamped-earth disc in `App.jsx` has a radius of 0.75. The square does not read as a place.

## Decision

Move the square south of her front gate, across the main path. The new centre is lat -0.0545, lon 0.275, which
is local (-0.8, -4.2) world units east/north of today's centre.

- The ground is dry and flat: under 0.2 units of height change across the cobbles and the house ring.
- The main path runs along the north edge (about 0.5 units off the rim), so the square opens off the path
  instead of being cut by it. The entrance is a lantern gate on the path. Her gate's stepping stones meet the
  path about 1.8 units west of the entrance.
- The river bends past the east side, where the fish stall sits.
- Cobbled radius 2.2 (today 0.75): about 8.6 times the open ground, and 4.4 units across, roughly 9 of her
  heights. With the ring of houses the square is about 7.5 units across.

Layout, all facing the well:

- Centre: the well, with a flower ring.
- Inner ring (d about 1.6–1.75): Kiko's Bakery (NW, the first stall seen from her gate), Daikichi's Noodle Cart
  (NE, toward the bridge), Oharu's Fish Stall (E, river side), Fuku's Seed Stall (W, nearest her garden), and the
  General store (SE).
- South rim: Shizuka's Tea House (d 2.55) as a front with an outdoor seat (a parasol and low table) for now.
  Making it a building she can walk into can come later.
- Outer ring (d about 3.2–3.45): the built catalog cottages `teal-flowerbox`, `terracotta-lantern` and
  `dustyrose-laundry`, plus three A-frame houses side by side on the west (assets to come; all three different designs are used).
- Edge: 4 lamp posts, the errands board by the path, the bus stop on the path outside the entrance, 2 benches
  south of the well, a shipping crate, 3 flower barrels, bunting between stalls, and trees behind the houses.

## Placements

> Superseded by the filled-in layout below (and `src/world/square.js`, the source of truth). The real market
> props are much bigger than the first footprints, so the stalls moved out to the rim and the houses to a second ring.

Distances and bearings are from the new centre, in `around()` / `sqSpot()` form: bearing 0 is east and pi/2
is north. Local x, y are world units east/north of today's `VILLAGE`. Every row was checked with `waterAt`,
`onBridge`, `distToCurve(pathDir)` and `height`. None is wet, on a bridge or on the path, and none overlaps
another row.

| Item | d (world units) | bearing (rad) | radius | local x, y |
| --- | --- | --- | --- | --- |
| W Well | 0.00 | 1.57 | 0.35 | -0.8, -4.2 |
| S1 Kiko's Bakery | 1.60 | 2.14 | 0.5 | -1.66, -2.83 |
| S2 Daikichi's Noodle Cart | 1.75 | 1.06 | 0.5 | 0.08, -2.68 |
| S3 Oharu's Fish Stall | 1.70 | 6.28 | 0.45 | 0.95, -4.2 |
| S4 Fuku's Seed Stall | 1.70 | 3.18 | 0.45 | -2.55, -4.2 |
| S5 General store | 1.72 | 5.48 | 0.4 | 0.44, -5.44 |
| T Shizuka's Tea House | 2.55 | 4.71 | 0.6 | -0.8, -6.75 |
| T2 Tea parasol + table | 1.45 | 4.72 | 0.3 | -0.8, -5.65 |
| A1 A-frame house 1 | 3.40 | 2.99 | 0.75 | -4.16, -3.69 |
| A2 A-frame house 2 | 3.70 | 3.42 | 0.75 | -4.36, -5.22 |
| A3 A-frame house 3 | 3.75 | 3.88 | 0.75 | -3.57, -6.72 |
| Ha Teal flower-box house | 3.80 | 4.42 | 0.85 | -1.9, -7.84 |
| Hb Terracotta lantern house | 3.40 | 5.20 | 0.85 | 0.79, -7.2 |
| Hc Dusty-rose laundry house | 3.20 | 5.84 | 0.85 | 2.09, -5.57 |
| G1 Lantern post | 2.20 | 1.44 | 0.1 | -0.49, -2.02 |
| G2 Lantern post | 2.20 | 1.72 | 0.1 | -1.11, -2.02 |
| B Errands board | 2.25 | 2.58 | 0.2 | -2.71, -2.91 |
| X Shipping crate | 1.08 | 0.54 | 0.15 | 0.15, -3.65 |
| L1 Lamp | 2.11 | 0.53 | 0.08 | 1.06, -3.13 |
| L2 Lamp | 2.48 | 2.79 | 0.08 | -3.16, -3.24 |
| L3 Lamp | 2.13 | 3.97 | 0.08 | -2.32, -5.72 |
| L4 Lamp | 2.15 | 5.72 | 0.08 | 1.02, -5.35 |
| N1 Bench | 1.00 | 3.78 | 0.25 | -1.6, -4.8 |
| N2 Bench | 1.00 | 5.66 | 0.25 | 0.01, -4.78 |
| P1 Barrel | 1.99 | 2.79 | 0.12 | -2.7, -3.43 |
| P2 Barrel | 1.96 | 0.44 | 0.12 | 1.01, -3.35 |
| P3 Barrel | 1.96 | 3.53 | 0.12 | -2.68, -4.88 |
| Tr1 Tree | 4.49 | 3.43 | 0.5 | -5.3, -5.16 |
| Tr2 Tree | 4.62 | 4.04 | 0.5 | -3.91, -7.66 |
| Tr3 Tree | 4.32 | 4.98 | 0.5 | 0.47, -8.36 |
| Tr4 Tree | 4.35 | 5.57 | 0.5 | 2.71, -6.94 |
| Tr5 Tree | 2.84 | 0.34 | 0.45 | 1.93, -3.21 |
| Bus stop | 2.75 | 1.27 | 0.15 | 0.05, -1.58 |

The A-frame and cottage rows moved from the first draft (the plan image still shows that draft): the east side of the ring is river, so the three A-frames
sit together on the west and the cottages spread round the south. The source of truth is `src/world/square.js`.

## Knock-on changes

- `VILLAGE` moves, so everything built with `sqSpot` moves with it: Kiko's spots (`BAKER_SPOTS`), `COOK`, `BENCH`,
  `CHAT_A/B`, `SWEEP` and Hana's square spots. Each needs re-picking against the stalls. Kiko's tables and Daikichi's
  stove go inside their stalls.
- `HOUSES[3]` and `HOUSES[4]` move into the outer ring as the teal and terracotta cottages. A twelfth house is
  needed for the dusty-rose cottage. `HOUSES[1]` and `HOUSES[2]` stay. `tests/unit/world-village.test.mjs`
  checks that houses 1 to 4 sit "round the square", so it needs updating.
- The errands board (`layoutStageB`), the square's `LAMPS`, `SPOTS.bus`, the `square` zone camera, the audio zone and
  the village forage ring all key off `VILLAGE` or hand-placed points, and need moving.
- The old strip becomes a riverside green by the bridge. The cat, the laundry line and the view spots stay.

## Build order

1. Ground: move the centre, lay the cobble disc and a placeholder well, move the board, lamps and bus stop, and
   put Kiko's tables and Daikichi's stove in their slots as they are.
2. Stalls: Kiko's bakery and Daikichi's cart first, then Fuku's, Oharu's and the General store. Make them baked
   catalog props like the houses (3 draw calls each).
3. Buildings: the three A-frame houses (assets to come), then the tea-house front.
4. Dressing: bunting, the lantern gate, barrels, chalkboards and trees, plus the lit versions for dusk.

Budget: `desktop.village` is capped at 600 draw calls and drew about 360 here. The new buildings, stalls and well
add about 30 calls, with the small props instanced.

## Status

Step 1 is built (`src/world/square.js` for the data, `src/world/Square.jsx` as a lazy chunk):

- The square is centred on the well slot. Its floor is worn white tiles in rings round the well (about 250 tiles and
  a sparse mix of about 60 soft grass domes and the meadow's own grass clumps (vegGrass), with a third of the spots left bare). The tiles are uneven, twisted, sometimes cracked or missing, and
  weathered cream to grey. Toward the ragged rim they sink, go mossy and break up, and grass creeps into the joints,
  so the square settles into the meadow with no kerb. The line from the lantern gate to the well is worn smooth.
- The three catalog cottages stand in their slots, doors to the well, with chimney smoke. They are `HOUSES[3]`,
  `HOUSES[4]` and `HOUSES[11]`.
- The board, the square's four lamps, the bus stop, both benches, Kiko's tables, Daikichi's stove and the NPC spots
  have moved to the new centre.
- Every slot still waiting for an asset is kept clear of trees, scatter and forage. Open `?dev=square` to see their
  footprints and labels.

## Decisions

- The square first stood south of her gate. It has since moved west into the open meadow (see "Moved west" below) so the houses can stand all round it.
- The spare booth is the General store.
- For now the tea house is a front with an outdoor seat. Walk-in may come later.
- The floor is solid tiles in rings round the well, worn and grown into the grass at the rim. This was picked from
  four drafts (grid, running bond, rings and hexagons) and a worn version of the rings.
- Two A-frame slots were planned at first. There are now three, and all three A-frame assets are used.

## Filled in (assets/market-square-village)

The market props from `src/props/items/market.js` and the three A-frame house styles now fill every slot, at her house
scale (`HOME_S`). Every footprint is the prop's real baked body, checked in `tests/unit/market-square.test.mjs` for
level, dry ground off the path, and no overlaps (a separating-axis test on the square's tangent plane).

- **Level plaza:** the ground east of the well fell about 0.1 per unit toward the river, too much for a stall. A flat
  spot in `world.js` (`FLAT`) now levels the plaza out to 2.9 units and eases back into the land by about 3.3, short
  of the river bank.
- **Stalls round the rim (centres 2.4–2.55 out, counters to the well):** Oharu's fish stall (east), Daikichi's soup
  cart (north-east, his stove and cook spot out front), the lantern gate (north, over the entrance off the main path),
  Kiko's red bakery stall (west-north-west, her two tables out front), Fuku's seed stall (west-south-west), the General
  store (south) and the indigo kiosk (south-east).
- **Shizuka's tea house** stands south-west in the outer ring, 3.65 out, its parasol and tea table toward the well.
- **Houses (second ring, 4.1–4.65 out):** the three A-frames side by side on the west (woodpile, sage laundry,
  birdhouse; houses 12–14), then the teal, terracotta and dusty-rose cottages round the south.
- **Dressing:** the well with its flower ring in the middle, four market street lamps, three flower barrels, the coin
  box by Fuku's stall, and a notice board inside the gate. The errands board, the two benches and the bus stop stay
  the game's own; the bus stop moved onto the path outside the gate.
- **Lights:** the stalls, kiosk, tea house, gate and lamps swap to their lit builds from dusk until morning. The
  lamps and barrels are instanced.
- **Paving:** bigger tiles (0.3-unit rings, about 0.35 along each ring), starting just outside the well's flower ring, and
  bare under every prop. The well is drawn at 0.6 of house scale, so it stands lower than the stalls.

Not used yet: `market-teal-bakery-stall` (an alternative for Kiko's stall).

## Moved west, with the houses all round

The first site was hemmed in by the river on the east, so the houses could only stand on the west and south. The square
now sits in the open meadow west of her cottage, at lat -0.0986, lon -0.5951 (`SQUARE_C`, and the level plaza's `FLAT`
spot in `world.js`). That is about 9 units west of the first site and 8.5 from her door.

- **Around it:** the main path runs past the north-east, about 3.5 units out; the coast railway runs along the south,
  about 5 units out. There is no water within reach. The checker and `tests/unit/market-square.test.mjs` now keep every
  slot at least 0.9 off the railway as well as dry and off the path.
- **Entrance (north-east):** the bus stop is on the path, and the lantern gate is 2.1 out on the same bearing. Trees are
  kept off the walk between them.
- **Stalls round the rim:** Kiko's bakery (north, the first stall in from the gate; her spots and tables moved with it),
  Daikichi's soup cart (east), Oharu's fish stall (south-east), the General store (south), the indigo kiosk (south-west)
  and Fuku's seed stall (west).
- **Houses round the outside (4.0–4.45 out):** the dusty-rose cottage (east-north-east), the three A-frames and the teal
  cottage (north-west round to south-west), Shizuka's tea house (south-east) and the terracotta cottage (east-south-east).
  The only wide gap in the ring is the entrance side, where the path runs. A test checks that.
