# Map and planet view

The round map in the corner (M, its button, or Map in the phone menu) and planet view (V, the planet button, or the phone menu).

## The map

| File | What it holds |
| --- | --- |
| [places.js](../src/minimap/places.js) | Every named place and railway halt. Positions are imported from the modules that build the world |
| [icons.js](../src/minimap/icons.js) | The ink-and-wash place marks, drawn in code |
| [Minimap.jsx](../src/minimap/Minimap.jsx) | The painted ground, the globe projection, names and the player, Pip and Home markers |

- Never type a latitude or longitude for a place. Import it, so the map follows when the place moves. The old map kept the village and the
  mill where they stood before the planet was rearranged.
- A new area gets one line in `PLACES`. `p` decides which name wins when two would touch: lower first.
- Marks and names are drawn over the globe in screen space. Only ground belongs in the texture, which is stretched near the poles.
- Names appear from 150 px across, so the 96 px phone map shows marks alone.
- The map is a plain 2D canvas in a lazy chunk. It adds nothing to WebGL draw calls or the startup chunk.

## Planet view

- `orbitGeometry` ([orbitDetail.js](../src/world/orbitDetail.js)) merges nearby vertices of large meshes. It must skip vertices with a zero
  normal: a triangle shaded with one is NaN, and the bloom blur spreads one NaN pixel across the whole screen. That left desktop planet
  view white until 23 December 2026. `guardBloom` ([renderWorld.js](../src/memory/renderWorld.js)) also drops such pixels before the blur.
- World prompts and the E key are off in planet view. Indoors, V says to step outside.

## Checks

`node --test tests/unit/minimap.test.mjs tests/unit/orbit-detail.test.mjs tests/unit/render-memory.test.mjs`, and
`npm run test:smoke -- --project=desktop hud.spec.js`, which opens the map behind a panel and checks that planet view draws the planet.
