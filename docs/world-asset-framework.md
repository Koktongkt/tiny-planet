# World asset framework: adding something to the planet

Follow this checklist every time you add or move a world asset: a prop, house, tree, plant, rock, fence, stall,
vehicle, zone piece or anything else that sits on the planet. Each step links to the doc or code that has the detail.
`AGENTS.md` holds the short version (Claude Code loads it through `CLAUDE.md`).

## 1. Make it in the house style

- **Made in code, first-party.** No third-party models, textures, icons or sounds (`ASSETS.md`). If you add a
  font or a supplied file, record it and its licence in `ASSETS.md`.
- **Use the prop kit.** Build props with `src/props/kit.js` (`defineProp`, `Builder`, the shared `MAT` toon
  material and `RAMP`, `mkOutline` / `OUTLINE` for the ink hull, `SHADOW` for a contact shadow) so they share the
  3-step toon ramp, the creamy top sheen and the warm brown ink (`#4a3a35`, never black). Don't make new materials
  per prop; copies share geometry and materials.
- **Give each baked mesh a nearby origin.** Ink thins out and stops by the distance from the camera to its mesh's
  origin (`src/hull.js`). A merged set drawn in planet coordinates has its origin at the planet's core, so its outline
  goes missing up close. Draw it around its own centre and position it there (`coastStretches` in `src/world/coastLife.js`).
- **Palette.** Colours come from `ART_DIRECTION.md` (and `PAL` in the kit). Warm, pastel, soft and round.
- **Use the existing families.** Houses are data in `src/props/houses/styles.js` (`buildHouse`). Plants come from
  the vegetation kit (`src/art/vegetation/`), trees from the tree family (`src/art/trees/`). Add a style or a recipe
  before you write new geometry.
- **Review it alone first.** Use `/propstudio.html?id=<prop>` next to her, `/vegstudio.html` for plants, and the
  other studios at the repo root.

## 2. Place it on the planet

For plants, use the [planting and transition guide](planting.md) to design and check the walk between areas.

- **World units.** The planet radius is `R = 10.4`. Sizes, offsets and clearances are in world units; convert to
  an angle with `/ R`. Old sizes tuned at R=5 use `K = 5 / R`. Props built in room units are placed at `HOME_S`
  (1.25).
- **Use the placement helpers:** `dir(lat, lon)`, `around(centre, angle, bearing)`, `place(n, lift, spin)` /
  `<Surface>` (`src/world.js`, `src/common.jsx`); in the market, `studioSpot` / `slotPoint` (`src/world/square.js`).
- **Don't reshuffle the seed.** Much of the world draws from one shared `rnd()` in module order (`src/world.js`;
  see the note in `src/npc/routines.js`). Adding, removing or moving a `rnd()` call shifts every later placement.
  Give a new scatter its own seed, as the tree and vegetation layers do.
- **Moving something solid in her yard** also feeds the scatter. `scatterYard()` in `src/home/yard.js` keeps the layout the
  scatter was seeded with; leave it alone when `YARD` changes.
- **Keep the clear places clear.** Keep it off the path loop, bridges, rivers and the sea, gathering spots,
  villager spots and walk lines, her yard, the market's open ring and the open plots. Use the same tests the other
  layers use (`busy`, `spotBlocked`, `underWater`, `onBridge`, `outsideMarket` in `src/App.jsx`). Region data is
  in `src/world/regions.js`.

## 3. Make it solid

- **Register its blocker in the same change** (`docs/blocking-framework.md`): `addBlockers(kind, list)` with a
  circle or a box sized to its footprint at foot height. If people are meant to stand in it (a seat, a deck, a
  dock), mark it `usable` and list the reason in `ALLOWED_USES`.
- Then run `tests/smoke/footprints.spec.js`. If any villager spot, walk or pace line now crosses it, fix the
  layout, not the blocker.

### The follow camera

- **Houses and walls block the camera:** register the shell (or an invisible stand-in shape) with `ref={occ}`
  (`src/common.jsx` `OCC`). The camera pulls in front of it, or tips up to look over a roof.
- **Trees and tree-like props don't block it: they dither out.** If crowns counted as walls, the camera would tip
  straight down whenever she walked under them, which in the forest is nearly always. `src/world/cameraFade.js`
  dithers any fragment near the line from the camera to her chest, plus anything right at the lens, so the camera
  keeps its normal angle. Tree bodies and ink hulls get it in `src/art/trees/kit.js`. For a big prop that stands among
  trees (the apothecary and its rooted camphors, the giant's rope and seals), swap in `withCamFade(material)`. That
  makes cached copies, so never patch the shared kit materials. The fade is on in the follow and hero views and off
  indoors, in orbit and in zone shots. Shadows don't change.
- Tune the radii in `FADE` (world units) and check with `node --test tests/unit/camera-fade.test.mjs`. Then walk
  under the canopy at `?enter&nosave&t=day&out&at=forest` and turn the camera all the way round.

## 4. Light, shadows, wind and seasons

- **Shadows** (`docs/outdoor-lighting.md`): put outdoor pieces under `<OutdoorScenery>`. It sets solid meshes to
  receive shadows, and pieces bigger than about 0.12 units to cast them (`src/world/outdoorLight.js`). Instanced
  sets opt in with the `shadows` prop on `<Instanced>`, for trees and other important silhouettes only. Keep grass
  blades, outline hulls, particles and glows out of the shadow pass. Painted unlit surfaces (paving) use a shadow
  receiver. Big faceted rock that crawls with light can use `userData.castOnly` or `pinSunlight`.
- **No extra lights.** Night glow, window spill and lamp pools are decals or emissive materials, not new lights.
- **Wind:** anything that sways uses the shared wind (`wind.time`, `windify`), and its outline sways with it.
  Crowns and leaves move; trunks and bark don't.
- **Seasons and weather:** plants and trees follow the season hooks (`src/systems/weather.js`, the vegetation and
  tree READMEs): wildflowers fold in winter, grass tints, sakura blooms in spring and maple reddens in autumn. Check
  rain too.

## 5. Stay inside the budget

- **Follow the [A–D memory checklist](memory-framework.md#memory-checklist).** Borrow shared templates from the
  [prop kit](../src/props/kit.js). Give each placement its own transform and clone before changing vertices.
  Keep each cache key specific to the geometry and finish. Release private buffers on teardown and leave borrowed
  ones to their owner.
- **Plan for revisits.** Only register finished geometry with independent static attributes for
  [buffer release](../src/memory/visual.js). Keep the full CPU data for the first visible frame.
  A hidden asset must retain its blocker, interaction points and any running simulation.
- **Startup:** the entry chunk stays at or under 180 KB gz (CI fails over 200). Load new systems and art lazily
  (`React.lazy` / `import()`, idle slots in `src/boot.js`). Check with `npm run perf:budget -- --startup-only`.
- **Per asset:** a house is 3 draw calls and at most 15k triangles (tested). A plant type is 2 draws (1 far). A
  character is about 22 draws. Bake static props into one mesh, one outline and one shadow.
- **Per view:** draw-call and triangle caps are in `tests/perf/budget.json`. Some views are over their caps on
  purpose (the `overrides`), with notes saying why. Don't let them grow; raising a cap needs the owner's OK and a
  dated note there.
- **Repeat, cull, don't allocate.** Repeated things are instanced (`<Instanced>`, with LOD tiers and horizon
  clusters). Zone pieces are distance-culled (`<Cull>`). No allocations in per-frame code: reuse scratch vectors and
  cached colours.

## 6. Check it and get sign-off

- Look at it in the game: `?out&at=<place>` (village, home, forest, lake...), `?t=day|dusk|night` or
  `?phase=<rad>`, `?view=orbit`, and on touch (`?touch=1`, a phone viewport).
- Run `npm run lint`, `npm run test:unit`, `npm run build`, `npm run perf:budget -- --startup-only` and the smoke
  test `npm run test:smoke -- --grep @quick`.
- For memory changes, follow the [repository checks](../AGENTS.md#checks-before-you-finish). Use `regions`
  for repeat visits and `journey` for camera, lighting and travel changes. Compare the same viewpoint on return.
  Check first-frame detail, outlines, shadows and interaction prompts.
- **Taste calls go to KT.** For anything about the look, colour, shape or motion, show KT side-by-side images
  (reference or previous, then new). Where it's a matter of taste, offer a small ladder of options. Commit only what
  KT picks.
- Update the docs it touches (`ART_DIRECTION.md`, the area's README) in the same change.
