# Village house framework

Village houses are **data**, not geometry code. A house is one entry in `styles.js`. `buildHouse(id)` in
`buildHouse.js` turns that entry into one baked prop: one toon mesh, one outline hull and one contact shadow,
so **3 draw calls**. The budget is about 10–12k triangles per house today, and the cap is 15k, enforced by
`tests/unit/village-houses.test.mjs`.

| Style id | Look |
| --- | --- |
| `teal-flowerbox` | KT's approved first house. Gable roof over a long side, flower box, moss, urn. |
| `terracotta-lantern` | Tall and narrow. The gable sits over the door, there are three steps, a wall lantern, a chest and round side windows. |
| `dustyrose-laundry` | Long and low with a hipped roof, a front dormer, a chimney at the far end, a laundry line and a barrel planter. |
| `aframe-terracotta-woodpile` | Peach walls, terracotta shingles, a weathervane, sage shutters and a stack of firewood. |
| `aframe-sage-laundry` | Low sage eaves, a square chimney, roof-mounted laundry, a coral door and a wall planter. |
| `aframe-grey-birdhouse` | Warm grey shingles, golden walls, a blue door and a hanging birdhouse. |

The village places them: `CATALOG_HOUSES` in `src/world/village.js` picks a style for each house spot, and the market
square's house slots name theirs (`style` in `SLOTS`, `src/world/square.js`). `src/world/Square.jsx` builds them
(`buildHouse(style, { scale: HOME_S })`) and their chimney smoke (`houseChimneyTop`); the rice farm builds the mill
house. Each placed house is a blocker (`docs/blocking-framework.md`). Review a style alone in the dev studio before
placing it.

## Add a house style (no new geometry code)

1. Copy an entry in `HOUSE_STYLES` in `styles.js` and give it a new `id`.
2. Change the data:
   - `archetype: 'aframe'` adds broad rake trim, rounded-corner shingles and squared ridge caps.
   - `body` sets the size and proportions. `ridge: 'x'` puts the door on the long side. `ridge: 'z'` puts the
     gable over the door.
   - `roof` sets the type (`'gable'` or `'hip'`), the number of tile `rows`, the `tile` width and the `moss` patches.
   - `colors` takes any palette name from `DEFAULT_COLORS` in `buildHouse.js`.
   - `door`, `windows`, `timber` and `chimney` (or `null`) set those parts.
   - `extras` takes any of `urn`, `bushes`, `flowers`, `lantern`, `chest`, `laundry`, `barrel`, `dormer` and
     `weathervane`. Window flower boxes are `box: true` on a window.
3. Review it alone at `/propstudio.html?id=house-<id>&her=0&spin=0&yaw=-0.6`. Add `&view=door` for a door close-up.
   `houseRadius(id)` and `houseChimneyTop(id)` in `styles.js` are its footprint and chimney data.

You can also skip the registry for a one-off: `buildHouse({ ...HOUSE_STYLES['teal-flowerbox'], id: 'my-house', colors: { roof: '#4b4f8a' } }, { position, rotation, scale })`.

## Chibi look (cute, almost free)

Every style gets the chibi finish from `CHIBI` in `buildHouse.js`. A style can override it with
`chibi: { ... }`. Everything here is a handful of triangles or free vertex colour, so the draw calls stay at 3.

| Option | What it does | Default |
| --- | --- | --- |
| `overhang` | How far the roof reaches past the walls. A big overhang is the main cute lever. | 0.17 |
| `thick` | Roof slab thickness. | 0.05 |
| `kick` | The eave sweeps up gently. The slab is split in 3 and the tiles follow the curve. `0` gives a flat roof. | 0.045 |
| `scallop` | Shingles with rounded lower ends (24 triangles, instead of 12 for a box). | true |
| `caps` | Ball finials on the ridge ends and the hip corners. | true |
| `ao` | A warm, baked shadow under the eaves and at the base, as vertex colour. | 0.4 |
| `warm` | A warm highlight on roof tops, stronger toward the ridge, as vertex colour. | 0.07 |
| `wallR` | Wall corner rounding. | 0.035 |

Other chunky details are plain config:
- `windows[].shutters: true` adds shutters in the style's `shutter` colour.
- Door `w` and `h` set a big round-top door. The knob is already oversized.
- `roof.tufts` adds little flower tufts on the roof.
- The `nameplate` extra adds a hanging sign.
- Window `box` adds a flower box.

## Add a new kind of part

- **A new extra.** Add a function to `EXTRAS` in `buildHouse.js` with the signature `(ctx, entry)`. `ctx` gives
  you the body measures (`W D B H top GH A S`), `face(f, u, y, out)` for a wall frame, `canon` for the roof frame
  and `roofY(x, z)`. Use plain boxes, `cyl`, `pyr` and the coarse `dot` for small parts. Pass `out: true` only
  for parts big enough to need an outline.
- **A new archetype.** Add `ARCHETYPES.aframe`, `roundThatch` or `tower` as `(k, style)`. Reuse `walls`, `roof`,
  `door`, `windowAt`, `chimney` and `EXTRAS` where they fit, then set `archetype: '<name>'` in a style.

## Performance rules

- Everything bakes into the kit's shared materials (`MAT` and `OUTLINE`). There are no textures.
- Tiles, panes, planks and small trim skip the outline hull. The slab under the tiles carries the outline.
- Copies of one style and colour set share their geometry.
- `lantern` with `glow: true` adds a 4th draw call (the glow mesh), so it is off by default.

The windmill family's `mill-cottage` uses the cottage frame with a blue
gable roof. Its anchor and collision footprint live in `world/meadowLayout.js`.
