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
  (NE, toward the bridge), Oharu's Fish Stall (E, river side), Fuku's Seed Stall (W, nearest her garden), and a
  spare booth (SE).
- South rim: Shizuka's Tea House (d 2.55) with a parasol and low table in front.
- Outer ring (d about 3.2–3.45): the built catalog cottages `teal-flowerbox`, `terracotta-lantern` and
  `dustyrose-laundry`, plus two future slots kept clear for the `roundThatch` and `tower` archetypes.
- Edge: 4 lamp posts, the errands board by the path, the bus stop on the path outside the entrance, 2 benches
  south of the well, a shipping crate, 3 flower barrels, bunting between stalls, and trees behind the houses.

## Placements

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
| S5 Spare booth | 1.72 | 5.48 | 0.4 | 0.44, -5.44 |
| T Shizuka's Tea House | 2.55 | 4.71 | 0.6 | -0.8, -6.75 |
| T2 Tea parasol + table | 1.45 | 4.72 | 0.3 | -0.8, -5.65 |
| F1 Future round-thatch | 3.21 | 3.11 | 0.8 | -4.09, -3.91 |
| Ha Teal flower-box house | 3.30 | 3.73 | 0.9 | -3.7, -5.88 |
| F2 Future tower | 3.44 | 4.32 | 0.75 | -2.2, -7.35 |
| Hb Terracotta lantern house | 3.25 | 5.29 | 0.9 | 1.09, -6.9 |
| Hc Dusty-rose laundry house | 3.21 | 5.90 | 0.9 | 2.3, -5.33 |
| G1 Lantern post | 2.20 | 1.44 | 0.1 | -0.49, -2.02 |
| G2 Lantern post | 2.20 | 1.72 | 0.1 | -1.11, -2.02 |
| B Errands board | 2.25 | 2.58 | 0.2 | -2.71, -2.91 |
| X Shipping crate | 1.08 | 0.54 | 0.15 | 0.15, -3.65 |
| L1 Lamp | 2.11 | 0.53 | 0.08 | 1.06, -3.13 |
| L2 Lamp | 2.48 | 2.79 | 0.08 | -3.16, -3.24 |
| L3 Lamp | 2.13 | 3.97 | 0.08 | -2.32, -5.72 |
| L4 Lamp | 2.10 | 5.77 | 0.08 | 1.1, -5.21 |
| N1 Bench | 0.99 | 3.78 | 0.2 | -1.62, -4.77 |
| N2 Bench | 0.98 | 5.66 | 0.2 | 0.02, -4.77 |
| P1 Barrel | 1.99 | 2.79 | 0.12 | -2.7, -3.43 |
| P2 Barrel | 1.96 | 0.44 | 0.12 | 1.01, -3.35 |
| P3 Barrel | 1.96 | 3.53 | 0.12 | -2.68, -4.88 |
| Tr1 Tree | 4.49 | 3.43 | 0.5 | -5.3, -5.16 |
| Tr2 Tree | 4.62 | 4.04 | 0.5 | -3.91, -7.66 |
| Tr3 Tree | 4.32 | 4.98 | 0.5 | 0.47, -8.36 |
| Tr4 Tree | 4.35 | 5.57 | 0.5 | 2.71, -6.94 |
| Tr5 Tree | 2.84 | 0.34 | 0.45 | 1.93, -3.21 |
| Bus stop | 2.75 | 1.27 | 0.15 | 0.05, -1.58 |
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
2. Stalls: Kiko's bakery and Daikichi's cart first, then Fuku's, Oharu's and the spare booth. Make them baked
   catalog props like the houses (3 draw calls each).
3. Buildings: the three cottages, then the tea house.
4. Dressing: bunting, the lantern gate, barrels, chalkboards and trees, plus the lit versions for dusk.

Budget: `desktop.village` is capped at 600 draw calls and drew about 360 here. The new buildings, stalls and well
add about 30 calls, with the small props instanced.

## Open questions

- Should the square sit tighter to her gate? A centre at about (-1.0, -3.5) is 0.7 units closer, but the path would
  cut the north-west corner and need a small bend.
- What goes in the spare booth?
- Is the tea house a building she can walk into, or a facade with an outdoor seat?
- Should the square have a stone kerb, or fade into the grass?
